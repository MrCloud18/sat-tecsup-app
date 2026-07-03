import { supabase } from './supabase';

export async function validateMedicalCenterPin(pin) {
  const p = String(pin ?? '').trim();
  const { data, error } = await supabase.functions.invoke('validate-medical-center-pin', {
    body: { pin: p },
  });
  if (error) throw error;
  return Boolean(data?.ok);
}

export async function getMedicalCenterPin() {
  const { data, error } = await supabase
    .from('role_access_pins')
    .select('access_pin, updated_at')
    .eq('role', 'medical_center')
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

export async function updateMedicalCenterPin(newPin) {
  const p = String(newPin ?? '').trim();
  const { data, error } = await supabase.functions.invoke('update-medical-center-pin', {
    body: { newPin: p },
  });
  if (error) throw error;
  return data ?? null;
}
