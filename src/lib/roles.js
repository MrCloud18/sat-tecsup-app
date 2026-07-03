import { supabase } from './supabase';

export async function fetchUserRoles(userId) {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('user_roles')
    .select('role, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  const roles = (data ?? [])
    .map((r) => r?.role)
    .filter((v) => typeof v === 'string');
  return Array.from(new Set(roles));
}
