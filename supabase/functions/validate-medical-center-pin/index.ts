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

Deno.serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse(405, { error: 'Method not allowed' });

  const supabaseUrl = Deno.env.get('SB_URL') ?? Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SB_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceKey) return jsonResponse(500, { error: 'Missing env: SB_URL / SB_SERVICE_ROLE_KEY' });

  const body = (await req.json().catch(() => null)) as null | { pin?: string };
  const pin = String(body?.pin ?? '').trim();
  if (!/^\d{6}$/.test(pin)) return jsonResponse(200, { ok: false });

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const res = await admin.from('role_access_pins').select('access_pin').eq('role', 'medical_center').maybeSingle();
  if (res.error) return jsonResponse(500, { error: String(res.error.message ?? res.error) });
  const currentPin = String(res.data?.access_pin ?? '');

  return jsonResponse(200, { ok: currentPin === pin });
});
