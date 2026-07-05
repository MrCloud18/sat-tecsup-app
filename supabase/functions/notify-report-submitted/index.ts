import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

type Json = Record<string, unknown>;

function jsonResponse(status: number, body: Json) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
    },
  });
}

function reportTypeLabel(t: string) {
  const map: Record<string, string> = {
    accident_mortal: 'Accidente Grave o Mortal',
    incident_peligroso: 'Incidente Peligroso',
    accident_no_mortal: 'Accidente No Mortal',
    enfermedad_ocupacional: 'Afectacion o Enfermedad Asociada',
  };
  return map[t] ?? t;
}

function buildNotificationCopy(reportType: string, eventType: string, adminState?: string, adminAction?: string) {
  if (eventType === 'admin_review_updated') {
    const label = adminState ? ` (${String(adminState).toUpperCase()})` : '';
    if (adminAction === 'signed') {
      return {
        title: 'SAT Tecsup',
        body: `Tu formulario fue firmado por el profesor/admin${label}: ${reportTypeLabel(reportType)}`,
        dataType: 'report_signed',
      };
    }
    if (adminAction === 'status_changed') {
      return {
        title: 'SAT Tecsup',
        body: `El estado de tu formulario cambio${label}: ${reportTypeLabel(reportType)}`,
        dataType: 'report_status_changed',
      };
    }
    return {
      title: 'SAT Tecsup',
      body: `Tu formulario recibio una respuesta del profesor/admin${label}: ${reportTypeLabel(reportType)}`,
      dataType: 'admin_review_updated',
    };
  }

  return {
    title: 'SAT Tecsup',
    body: `Nuevo formulario enviado: ${reportTypeLabel(reportType)}`,
    dataType: 'report_submitted',
  };
}

async function sendExpoPush(messages: Array<Record<string, unknown>>) {
  if (!messages.length) return { ok: false, sent: 0, error: 'No hay ExpoPushToken para enviar' };

  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'accept-encoding': 'gzip, deflate',
      'content-type': 'application/json',
    },
    body: JSON.stringify(messages),
  });

  const json = await res.json().catch(() => null);
  const tickets = Array.isArray(json?.data) ? json.data : [];
  const accepted = tickets.filter((ticket: Record<string, unknown>) => ticket?.status === 'ok').length;
  const ticketErrors = tickets
    .filter((ticket: Record<string, unknown>) => ticket?.status !== 'ok')
    .map((ticket: Record<string, unknown>) => ({
      status: String(ticket?.status ?? ''),
      message: String(ticket?.message ?? 'Expo rechazo la notificacion'),
      details: ticket?.details ?? null,
    }));

  return {
    ok: res.ok && tickets.length === messages.length && ticketErrors.length === 0,
    status: res.status,
    json,
    sent: messages.length,
    accepted,
    rejected: ticketErrors.length,
    ticketErrors,
  };
}

Deno.serve(async (req) => {
  try {
    if (req.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });

    const supabaseUrl = Deno.env.get('SB_URL') ?? Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SB_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const anonKey = Deno.env.get('SB_ANON_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    if (!supabaseUrl || !serviceKey || !anonKey) {
      return jsonResponse(500, { error: 'Missing env: SB_URL / SB_SERVICE_ROLE_KEY / SB_ANON_KEY' });
    }

    const authHeader = req.headers.get('authorization') ?? '';
    const jwt = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7) : null;
    if (!jwt) return jsonResponse(401, { error: 'Missing bearer token' });

    const body = (await req.json().catch(() => null)) as null | {
      reportId?: string;
      eventType?: string;
      adminState?: string;
      adminAction?: string;
    };
    const reportId = body?.reportId;
    const eventType = body?.eventType ?? 'report_submitted';
    if (!reportId) return jsonResponse(400, { error: 'Missing reportId' });

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${jwt}` } },
      auth: { persistSession: false },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user?.id) return jsonResponse(401, { error: 'Invalid session' });
    const callerUserId = userData.user.id;

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    const reportRes = await admin
      .from('reports')
      .select('id, report_type, role_used, created_by, status')
      .eq('id', reportId)
      .maybeSingle();
    if (reportRes.error) return jsonResponse(500, { error: String(reportRes.error.message ?? reportRes.error) });

    const report = reportRes.data as null | {
      id: string;
      report_type: string;
      role_used: string;
      created_by: string;
      status: string;
    };
    if (!report) return jsonResponse(404, { error: 'Report not found' });

    const callerRoleRes = await admin.from('user_roles').select('role').eq('user_id', callerUserId);
    if (callerRoleRes.error) return jsonResponse(500, { error: String(callerRoleRes.error.message ?? callerRoleRes.error) });
    const callerRoles = new Set((callerRoleRes.data ?? []).map((row: { role: string }) => row.role));

    if (eventType === 'report_submitted') {
      if (report.created_by !== callerUserId) return jsonResponse(403, { error: 'Not allowed to notify submission' });
      if (report.status !== 'submitted') return jsonResponse(409, { error: 'Report is not submitted' });
    } else if (eventType === 'admin_review_updated') {
      if (!callerRoles.has('admin')) return jsonResponse(403, { error: 'Only admin can notify review updates' });
    } else {
      return jsonResponse(400, { error: 'Invalid eventType' });
    }

    const recipientIds =
      eventType === 'admin_review_updated'
        ? [report.created_by]
        : Array.from(
            new Set(((await admin.from('user_roles').select('user_id').eq('role', 'admin')).data ?? []).map((row: { user_id: string }) => row.user_id)),
          );

    if (!recipientIds.length) {
      return jsonResponse(409, { ok: false, error: 'No hay destinatarios configurados para esta notificacion' });
    }

    const tokensRes = await admin.from('push_tokens').select('user_id, token, platform').in('user_id', recipientIds);
    if (tokensRes.error) return jsonResponse(500, { error: String(tokensRes.error.message ?? tokensRes.error) });

    const expoTokens = (tokensRes.data ?? [])
      .map((row: { token: string; platform?: string }) => ({ token: row.token, platform: String(row.platform ?? '') }))
      .filter((row) => row.platform.includes(':expo'))
      .map((row) => row.token)
      .filter((token) => token.startsWith('ExponentPushToken') || token.startsWith('ExpoPushToken'));

    if (!expoTokens.length) {
      return jsonResponse(409, { ok: false, error: 'No hay ExpoPushToken registrados para los destinatarios', recipients: recipientIds.length });
    }

    const copy = buildNotificationCopy(report.report_type, eventType, body?.adminState, body?.adminAction);
    const data = {
      reportId: report.id,
      reportType: report.report_type,
      type: copy.dataType,
      adminState: body?.adminState ?? '',
      adminAction: body?.adminAction ?? '',
    };

    const messages = expoTokens.map((to) => ({
      to,
      title: copy.title,
      body: copy.body,
      sound: 'default',
      data,
    }));

    const send = await sendExpoPush(messages);
    return jsonResponse(send.ok ? 200 : 502, {
      ok: send.ok,
      recipients: expoTokens.length,
      expo: send,
      error: send.ok ? undefined : send.ticketErrors?.[0]?.message ?? 'El envio por Expo Push fallo',
    });
  } catch (error) {
    return jsonResponse(500, {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack ?? null : null,
    });
  }
});
