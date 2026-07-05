import { supabase } from './supabase';

export async function listReports({ status, reportType, roleUsed, limit } = {}) {
  let q = supabase
    .from('reports')
    .select('id, report_type, status, role_used, last_step, data, created_at, updated_at, submitted_at')
    .order('updated_at', { ascending: false });

  if (status) q = q.eq('status', status);
  if (reportType) q = q.eq('report_type', reportType);
  if (roleUsed) q = q.eq('role_used', roleUsed);
  if (Number.isFinite(limit) && limit > 0) q = q.limit(limit);

  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export function subscribeToReports(callback) {
  const channel = supabase
    .channel(`reports-realtime-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, (payload) => {
      callback?.(payload);
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel).catch(() => {});
  };
}

export async function listReportsForAdmin({ status, reportType, roleUsed, limit } = {}) {
  const { data, error } = await supabase.rpc('admin_list_reports', {
    p_status: status ?? null,
    p_report_type: reportType ?? null,
    p_role_used: roleUsed ?? null,
    p_limit: Number.isFinite(limit) && limit > 0 ? limit : 1000,
  });

  if (error) {
    return listReports({ status, reportType, roleUsed, limit });
  }
  return Array.isArray(data) ? data : [];
}

export async function listMyReports() {
  return listReports();
}

export async function getReportById(id) {
  const { data, error } = await supabase
    .from('reports')
    .select('id, report_type, status, role_used, last_step, data, created_at, updated_at, submitted_at')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('No existe el reporte');
  return data;
}

export async function getReportByIdForAdmin(id) {
  const { data, error } = await supabase.rpc('admin_get_report', {
    p_report_id: id,
  });
  if (error) {
    return getReportById(id);
  }
  if (!data) throw new Error('No existe el reporte');
  return data;
}

async function invokeReportNotification(payload) {
  const { data, error } = await supabase.functions.invoke('notify-report-submitted', {
    body: payload,
  });

  if (error) {
    return { ok: false, error: String(error.message ?? error), data: null };
  }

  if (data?.ok === false) {
    return { ok: false, error: String(data?.error ?? 'La notificacion fallo'), data };
  }

  return { ok: true, data };
}

export async function createDraftReport({ reportType, roleUsed }) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  const userId = userData?.user?.id;
  if (!userId) throw new Error('Sesión inválida. Vuelve a iniciar sesión.');

  const payload = {
    report_type: reportType,
    role_used: roleUsed,
    status: 'draft',
    created_by: userId,
    last_step: 1,
    data: {},
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from('reports')
    .insert(payload)
    .select('id')
    .single();
  if (error) throw error;
  return data.id;
}

export async function updateDraftReport({ reportId, data, lastStep }) {
  const payload = {
    data: data ?? {},
    last_step: Number.isFinite(lastStep) ? lastStep : 1,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from('reports').update(payload).eq('id', reportId);
  if (error) throw error;
}

export async function submitReport({ reportId, data, lastStep }) {
  const payload = {
    data: data ?? {},
    last_step: Number.isFinite(lastStep) ? lastStep : 1,
    status: 'submitted',
    submitted_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from('reports').update(payload).eq('id', reportId);
  if (error) throw error;

  return invokeReportNotification({ reportId, eventType: 'report_submitted' });
}

export async function updateAdminReview({ reportId, response, state, signatureName, signReport = false }) {
  const report = await getReportById(reportId);
  const currentReview = report?.data?.admin_review ?? {};
  const previousState = String(currentReview.state ?? 'received');
  const normalizedResponse = typeof response === 'string' ? response : currentReview.response ?? '';
  const nextState = typeof state === 'string' && state.trim() ? state.trim() : previousState;
  const nextReview = {
    ...currentReview,
    response: normalizedResponse,
    state: nextState,
    updated_at: new Date().toISOString(),
  };

  if (signReport) {
    nextReview.signature_name = String(signatureName ?? '').trim();
    nextReview.signed_at = new Date().toISOString();
  }

  const payload = {
    data: {
      ...(report?.data ?? {}),
      admin_review: nextReview,
    },
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('reports').update(payload).eq('id', reportId);
  if (error) throw error;

  let adminAction = 'responded';
  if (signReport) adminAction = 'signed';
  else if (nextState !== previousState) adminAction = 'status_changed';

  const notification = await invokeReportNotification({
    reportId,
    eventType: 'admin_review_updated',
    adminState: nextReview.state,
    adminAction,
  });

  return { review: nextReview, notification };
}
