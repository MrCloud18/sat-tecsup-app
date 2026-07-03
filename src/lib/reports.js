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

  try {
    await supabase.functions.invoke('notify-report-submitted', {
      body: { reportId },
    });
  } catch (_) {}
}
