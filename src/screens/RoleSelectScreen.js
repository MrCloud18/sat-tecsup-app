import { useEffect, useMemo, useState } from 'react';

import { ScrollView, View } from 'react-native';
import { Button, Card, Snackbar, Text } from 'react-native-paper';

import { fetchUserRoles } from '../lib/roles';
import { useAuth } from '../state/AuthContext';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';

function roleLabel(role) {
  if (role === 'employer') return 'EMPLEADOR';
  if (role === 'medical_center') return 'CENTRO MÉDICO ASISTENCIAL';
  return String(role ?? '').toUpperCase();
}

export default function RoleSelectScreen({ navigation }) {
  const { userId, setRole, signOut } = useAuth();
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  const title = useMemo(() => 'Sistema de Accidentes de Trabajo S.A.T', []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const rs = await fetchUserRoles(userId);
        if (cancelled) return;
        setRoles(rs);
        if (rs.length === 1) {
          await setRole(rs[0]);
          navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
        }
      } catch (e) {
        if (!cancelled) setSnack({ visible: true, message: `Error: ${e?.message ?? e}` });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigation, setRole, userId]);

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={title}
        actions={[{ icon: 'logout', onPress: signOut, accessibilityLabel: 'Cerrar sesión' }]}
      />

      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <FadeIn style={{ gap: 12 }}>
        <Text variant="titleMedium" style={{ fontWeight: '800' }}>
          Selecciona tu rol
        </Text>
        <Text variant="bodyMedium" style={{ opacity: 0.75 }}>
          El rol define qué tipo de reportes puedes gestionar.
        </Text>

        {loading ? (
          <Card>
            <Card.Content>
              <Text>Cargando roles...</Text>
            </Card.Content>
          </Card>
        ) : roles.length === 0 ? (
          <Card>
            <Card.Content style={{ gap: 10 }}>
              <Text variant="titleSmall" style={{ fontWeight: '800' }}>
                Sin roles asignados
              </Text>
              <Text style={{ opacity: 0.75 }}>
                Tu usuario no tiene roles en la tabla user_roles. Contacta a un administrador para asignación.
              </Text>
              <Button mode="outlined" onPress={signOut}>
                Cerrar sesión
              </Button>
            </Card.Content>
          </Card>
        ) : (
          roles.map((r) => (
            <Card key={r}>
              <Card.Content style={{ gap: 10 }}>
                <Text variant="titleMedium" style={{ fontWeight: '900' }}>
                  {roleLabel(r)}
                </Text>
                <Button
                  mode="contained"
                  onPress={async () => {
                    await setRole(r);
                    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
                  }}
                >
                  Continuar
                </Button>
              </Card.Content>
            </Card>
          ))
        )}
      </FadeIn>
      </ScrollView>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={3800}>
        {snack.message}
      </Snackbar>
    </View>
  );
}
