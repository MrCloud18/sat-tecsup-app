import Constants from 'expo-constants';

export function getEnv() {
  const extra = Constants?.expoConfig?.extra ?? Constants?.manifest?.extra ?? {};
  return {
    supabaseUrl: String(extra.supabaseUrl ?? ''),
    supabaseAnonKey: String(extra.supabaseAnonKey ?? ''),
  };
}
