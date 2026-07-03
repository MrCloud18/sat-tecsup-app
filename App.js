import { useEffect, useRef } from 'react';

import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { Provider as PaperProvider, Card, Text } from 'react-native-paper';

import * as Notifications from 'expo-notifications';
import { createNavigationContainerRef } from '@react-navigation/native';

import RootNavigator from './src/navigation/RootNavigator';
import { getEnv } from './src/lib/env';
import { AuthProvider } from './src/state/AuthContext';
import { theme } from './src/theme';

function MissingConfigScreen() {
  const env = getEnv();
  return (
    <View style={styles.missingConfigContainer}>
      <Card>
        <Card.Content style={{ gap: 10 }}>
          <Text variant="titleMedium" style={{ fontWeight: '900' }}>
            Falta configuración
          </Text>
          <Text style={{ opacity: 0.75 }}>
            Configura SUPABASE_URL y SUPABASE_ANON_KEY en el archivo .env del proyecto.
          </Text>
          <Text selectable style={{ opacity: 0.9 }}>
            {`SUPABASE_URL=${env.supabaseUrl ? '[OK]' : ''}\nSUPABASE_ANON_KEY=${env.supabaseAnonKey ? '[OK]' : ''}`}
          </Text>
        </Card.Content>
      </Card>
    </View>
  );
}

export default function App() {
  const { supabaseUrl, supabaseAnonKey } = getEnv();
  const configured = Boolean(supabaseUrl && supabaseAnonKey);
  const navigationRef = useRef(null);
  if (navigationRef.current == null) navigationRef.current = createNavigationContainerRef();

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data ?? {};
      const nav = navigationRef.current;
      if (!nav?.isReady?.()) return;

      const type = data?.type;
      if (type === 'medical_center_pin_changed') {
        nav.navigate('Profile');
        return;
      }

      const reportId = data?.reportId;
      if (reportId) nav.navigate('ReportDetail', { reportId });
    });
    return () => {
      sub.remove();
    };
  }, []);

  return (
    <PaperProvider theme={theme}>
      <StatusBar style="dark" />
      {configured ? (
        <AuthProvider>
          <RootNavigator navigationRef={navigationRef.current} />
        </AuthProvider>
      ) : (
        <MissingConfigScreen />
      )}
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  missingConfigContainer: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },
});
