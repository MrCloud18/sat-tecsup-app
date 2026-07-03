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
    accident_mortal: 'Accidente Mortal',
    incident_peligroso: 'Incidente Peligroso',
    accident_no_mortal: 'Accidente No Mortal',
    enfermedad_ocupacional: 'Enfermedad Ocupacional',
  };
  return map[t] ?? t;
}

function otherRole(roleUsed: string) {
  if (roleUsed === 'employer') return 'medical_center';
  if (roleUsed === 'medical_center') return 'employer';
  return null;
}

async function sendExpoPush(messages: Array<Record<string, unknown>>) {
  if (!messages.length) return { ok: true, sent: 0 };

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
  return { ok: res.ok, status: res.status, json };
}

function b64url(bytes: Uint8Array) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '');
}

function pemToBytes(pem: string) {
  const body = pem
    .replaceAll('-----BEGIN PRIVATE KEY-----', '')
    .replaceAll('-----END PRIVATE KEY-----', '')
    .replaceAll('\n', '')
    .replaceAll('\r', '')
    .trim();
  const bin = atob(body);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function getFcmAccessToken(params: { clientEmail: string; privateKeyPem: string }) {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 3600;
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: params.clientEmail,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat,
    exp,
  };

  const enc = new TextEncoder();
  const headerB64 = b64url(enc.encode(JSON.stringify(header)));
  const payloadB64 = b64url(enc.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;

  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToBytes(params.privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(signingInput)));
  const assertion = `${signingInput}.${b64url(sig)}`;

  const body = new URLSearchParams();
  body.set('grant_type', 'urn:ietf:params:oauth:grant-type:jwt-bearer');
  body.set('assertion', assertion);

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  const json = await res.json().catch(() => null);
  const token = json?.access_token;
  if (!res.ok || typeof token !== 'string' || !token) {
    return { ok: false, status: res.status, json };
  }
  return { ok: true, status: res.status, accessToken: token };
}

function stringifyData(data: Record<string, unknown> | undefined) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(data ?? {})) out[k] = v == null ? '' : String(v);
  return out;
}

async function sendFcmV1Push(params: {
  projectId: string;
  accessToken: string;
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, unknown>;
}) {
  const { projectId, accessToken, tokens, title, body, data } = params;
  if (!tokens.length) return { ok: true, sent: 0, results: [] as Array<unknown> };

  const url = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`;
  const results: Array<unknown> = [];
  let okCount = 0;

  for (const token of tokens) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token,
          notification: { title, body },
          data: stringifyData(data),
        },
      }),
    });
    const json = await res.json().catch(() => null);
    results.push({ ok: res.ok, status: res.status, json });
    if (res.ok) okCount += 1;
  }

  return { ok: okCount === tokens.length, sent: tokens.length, okCount, results };
}

async function sendFcmLegacyPush(params: {
  serverKey: string;
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, unknown>;
}) {
  const { serverKey, tokens, title, body, data } = params;
  if (!tokens.length) return { ok: true, sent: 0 };

  const res = await fetch('https://fcm.googleapis.com/fcm/send', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `key=${serverKey}`,
    },
    body: JSON.stringify({
      registration_ids: tokens,
      notification: { title, body },
      data: data ?? {},
      priority: 'high',
    }),
  });

  const json = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, json };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });

  const supabaseUrl = Deno.env.get('SB_URL') ?? Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SB_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const anonKey = Deno.env.get('SB_ANON_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const fcmServerKey = Deno.env.get('FCM_SERVER_KEY') ?? '';
  const fcmProjectId = Deno.env.get('FCM_PROJECT_ID') ?? '';
  const fcmClientEmail = Deno.env.get('FCM_CLIENT_EMAIL') ?? '';
  const fcmPrivateKey = Deno.env.get('FCM_PRIVATE_KEY') ?? '';
  if (!supabaseUrl || !serviceKey || !anonKey) {
    return jsonResponse(500, { error: 'Missing env: SB_URL / SB_SERVICE_ROLE_KEY / SB_ANON_KEY' });
  }

  const authHeader = req.headers.get('authorization') ?? '';
  const jwt = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7) : null;
  if (!jwt) return jsonResponse(401, { error: 'Missing bearer token' });

  const body = (await req.json().catch(() => null)) as null | { reportId?: string };
  const reportId = body?.reportId;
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
  const report = reportRes.data as null | { id: string; report_type: string; role_used: string; created_by: string; status: string };
  if (!report) return jsonResponse(404, { error: 'Report not found' });
  if (report.created_by !== callerUserId) return jsonResponse(403, { error: 'Not allowed' });
  if (report.status !== 'submitted') return jsonResponse(409, { error: 'Report is not submitted' });

  const targetRole = otherRole(report.role_used);
  if (!targetRole) return jsonResponse(400, { error: 'Invalid role_used' });

  const rolesRes = await admin.from('user_roles').select('user_id, role').in('role', [targetRole, 'admin']);
  if (rolesRes.error) return jsonResponse(500, { error: String(rolesRes.error.message ?? rolesRes.error) });

  const recipientIds = Array.from(
    new Set([...(rolesRes.data ?? []).map((r: { user_id: string }) => r.user_id), report.created_by]),
  );

  const tokensRes = await admin.from('push_tokens').select('user_id, token, platform').in('user_id', recipientIds);
  if (tokensRes.error) return jsonResponse(500, { error: String(tokensRes.error.message ?? tokensRes.error) });

  const rows = tokensRes.data as Array<{ token: string; platform?: string }> | null;
  const rawTokens = (rows ?? []).map((r) => r.token);
  const expoTokens = rawTokens.filter(
    (t: unknown) => typeof t === 'string' && (t.startsWith('ExponentPushToken') || t.startsWith('ExpoPushToken')),
  );
  const fcmTokens = (rows ?? [])
    .filter((r) => typeof r.token === 'string' && !r.token.startsWith('ExponentPushToken') && !r.token.startsWith('ExpoPushToken'))
    .filter((r) => String(r.platform ?? '').includes(':fcm'))
    .map((r) => r.token);

  const title = 'SAT Tecsup';
  const bodyText = `Nuevo reporte enviado: ${reportTypeLabel(report.report_type)}`;

  const messages = expoTokens.map((to) => ({
    to,
    title,
    body: bodyText,
    data: { reportId: report.id, reportType: report.report_type },
  }));

  const expoSendRes = await sendExpoPush(messages);
  let fcmSendRes: unknown = { ok: true, sent: 0 };
  if (fcmTokens.length) {
    if (fcmProjectId && fcmClientEmail && fcmPrivateKey) {
      const tok = await getFcmAccessToken({ clientEmail: fcmClientEmail, privateKeyPem: fcmPrivateKey });
      if (tok.ok) {
        fcmSendRes = await sendFcmV1Push({
          projectId: fcmProjectId,
          accessToken: tok.accessToken,
          tokens: fcmTokens,
          title,
          body: bodyText,
          data: { reportId: report.id, reportType: report.report_type },
        });
      } else {
        fcmSendRes = tok;
      }
    } else if (fcmServerKey) {
      fcmSendRes = await sendFcmLegacyPush({
        serverKey: fcmServerKey,
        tokens: fcmTokens,
        title,
        body: bodyText,
        data: { reportId: report.id, reportType: report.report_type },
      });
    } else {
      fcmSendRes = { ok: false, error: 'Missing env: FCM_PROJECT_ID/FCM_CLIENT_EMAIL/FCM_PRIVATE_KEY or FCM_SERVER_KEY', sent: 0 };
    }
  }

  return jsonResponse(200, {
    ok: true,
    recipients: rawTokens.length,
    expo: { recipients: expoTokens.length, send: expoSendRes },
    fcm: { recipients: fcmTokens.length, send: fcmSendRes },
  });
});
