import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getEnv } from './env';

const { supabaseUrl, supabaseAnonKey } = getEnv();
const isConfigured = Boolean(supabaseUrl && supabaseAnonKey);
let supabaseClient = null;

function createSupabaseClient() {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: true,
      storage: AsyncStorage,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
}

export function isSupabaseConfigured() {
  return isConfigured;
}

export function getSupabaseClient() {
  if (!isConfigured) return null;
  if (!supabaseClient) supabaseClient = createSupabaseClient();
  return supabaseClient;
}

export const supabase = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getSupabaseClient();
      if (!client) {
        throw new Error('Supabase no configurado. Define SUPABASE_URL y SUPABASE_ANON_KEY antes de usar el cliente.');
      }
      const value = client[prop];
      return typeof value === 'function' ? value.bind(client) : value;
    },
  },
);
