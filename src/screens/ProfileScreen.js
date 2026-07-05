import { useEffect, useState } from 'react';

import { ScrollView, View } from 'react-native';
import { Button, Card, Snackbar, Text } from 'react-native-paper';

import { roleLabel } from '../lib/appRoles';
import { supabase } from '../lib/supabase';
import { useAuth } from '../state/AuthContext';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';

export default function ProfileScreen({ navigation }) {
  const { userId, role, signOut } = useAuth();
  const [userEmail, setUserEmail] = useState('');
  const [snack, setSnack] = useState({ visible: false, message: '' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!cancelled) setUserEmail(data?.user?.email ?? '');
      } catch (e) {
        if (!cancelled) setSnack({ visible: true, message: `No se pudo cargar tu cuenta: ${e?.message ?? e}` });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <Header title="Perfil" />

      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <FadeIn style={{ gap: 12 }}>
        <Card>
          <Card.Content style={{ gap: 8 }}>
            <Text variant="titleMedium" style={{ fontWeight: '900' }}>
              Tu cuenta
            </Text>
            <Text style={{ opacity: 0.75 }}>{userEmail ? `Correo: ${userEmail}` : 'Correo: —'}</Text>
            <Text style={{ opacity: 0.75 }}>{userId ? `ID: ${userId}` : '—'}</Text>
            <Text style={{ opacity: 0.75 }}>Rol activo: {roleLabel(role ?? '—')}</Text>
          </Card.Content>
        </Card>

        <Card>
          <Card.Content style={{ gap: 8 }}>
            <Text variant="titleMedium" style={{ fontWeight: '900' }}>
              Acciones rapidas
            </Text>
            <Text style={{ opacity: 0.75 }}>
              Desde aqui puedes revisar tus reportes, cambiar de rol si tu cuenta tiene mas de uno y cerrar sesion.
            </Text>
            <Button mode="outlined" onPress={() => navigation.navigate(role === 'admin' ? 'AdminReportsTab' : 'Reports')}>
              Ver reportes
            </Button>
            <Button mode="outlined" onPress={() => navigation.navigate('Role')}>
              Cambiar rol
            </Button>
            <Button mode="contained" onPress={signOut}>
              Cerrar sesion
            </Button>
          </Card.Content>
        </Card>
      </FadeIn>
      </ScrollView>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={4500}>
        {snack.message}
      </Snackbar>
    </View>
  );
}
