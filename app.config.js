import 'dotenv/config';

export default ({ config }) => {
  const fallbackExtra = {
    supabaseUrl: '',
    supabaseAnonKey: '',
    ...(config?.extra ?? {}),
  };

  return {
    ...config,
    name: 'SAT Tecsup',
    slug: 'sat-tecsup',
    scheme: 'sattecsup',
    plugins: Array.from(new Set([...(config.plugins ?? []), 'expo-notifications', '@react-native-community/datetimepicker'])),
    ios: {
      ...config.ios,
      bundleIdentifier: 'com.sattecsup.app',
    },
    android: {
      ...config.android,
      package: 'com.sattecsup.app',
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
    },
    extra: {
      ...fallbackExtra,
      supabaseUrl: process.env.SUPABASE_URL ?? fallbackExtra.supabaseUrl ?? '',
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? fallbackExtra.supabaseAnonKey ?? '',
      eas: {
        projectId: 'b507e80a-2ebe-44c7-9740-8e89a617179b',
      },
    },
  };
};
