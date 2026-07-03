import { useCallback, useEffect, useMemo, useState } from 'react';

import { ScrollView, View } from 'react-native';
import { Button, Card, Snackbar, Text, TextInput } from 'react-native-paper';

import { getMedicalCenterPin, updateMedicalCenterPin } from '../lib/accessPin';
import { useAuth } from '../state/AuthContext';
import Header from '../components/Header';
import FadeIn from '../components/FadeIn';

export default function ProfileScreen({ navigation }) {
  const { userId, role, signOut } = useAuth();
  const [pinRow, setPinRow] = useState(null);
  const [pinVisible, setPinVisible] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  const canManagePin = role === 'medical_center';

  const loadPin = useCallback(async () => {
    if (!canManagePin) return;
    try {
      const row = await getMedicalCenterPin();
      setPinRow(row);
    } catch (e) {
      setSnack({ visible: true, message: `No se pudo cargar el PIN: ${e?.message ?? e}` });
    }
  }, [canManagePin]);

  useEffect(() => {
    loadPin();
  }, [loadPin]);

  const maskedPin = useMemo(() => {
    const p = String(pinRow?.access_pin ?? '');
    if (!p) return '—';
    return pinVisible ? p : '••••••';
  }, [pinRow?.access_pin, pinVisible]);

  async function onUpdatePin() {
    const p = String(newPin ?? '').replace(/[^\d]/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(p)) {
      setSnack({ visible: true, message: 'El PIN debe tener 6 dígitos' });
      return;
    }

    setSaving(true);
    try {
      await updateMedicalCenterPin(p);
      setNewPin('');
      setSnack({ visible: true, message: 'PIN actualizado. Se notificó al rol Centro Médico.' });
      await loadPin();
    } catch (e) {
      setSnack({ visible: true, message: `No se pudo actualizar el PIN: ${e?.message ?? e}` });
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Header
        title="Perfil"
        onBack={() => navigation.goBack()}
        actions={[{ icon: 'logout', onPress: signOut, accessibilityLabel: 'Cerrar sesión' }]}
      />

      <ScrollView contentContainerStyle={{ padding: 16 }}>
      <FadeIn style={{ gap: 12 }}>
        <Card>
          <Card.Content style={{ gap: 8 }}>
            <Text variant="titleMedium" style={{ fontWeight: '900' }}>
              Tu cuenta
            </Text>
            <Text style={{ opacity: 0.75 }}>{userId ? `ID: ${userId}` : '—'}</Text>
            <Text style={{ opacity: 0.75 }}>Rol activo: {String(role ?? '—')}</Text>
          </Card.Content>
        </Card>

        {canManagePin ? (
          <>
            <Card>
              <Card.Content style={{ gap: 10 }}>
                <Text variant="titleMedium" style={{ fontWeight: '900' }}>
                  PIN de acceso (Centro Médico)
                </Text>
                <Text style={{ opacity: 0.75 }}>
                  Este PIN se usa para crear cuentas con rol Centro Médico. Compártelo solo con personal autorizado.
                </Text>
                <Text variant="headlineSmall" style={{ fontWeight: '900', letterSpacing: 1 }}>
                  {maskedPin}
                </Text>
                <Button mode="outlined" onPress={() => setPinVisible((v) => !v)}>
                  {pinVisible ? 'Ocultar PIN' : 'Ver PIN'}
                </Button>
              </Card.Content>
            </Card>

            <Card>
              <Card.Content style={{ gap: 10 }}>
                <Text variant="titleSmall" style={{ fontWeight: '900' }}>
                  Cambiar PIN
                </Text>
                <TextInput
                  label="Nuevo PIN (6 dígitos)"
                  value={newPin}
                  onChangeText={(t) => setNewPin(String(t ?? '').replace(/[^\d]/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                />
                <Button mode="contained" onPress={onUpdatePin} loading={saving} disabled={saving}>
                  Guardar y notificar
                </Button>
              </Card.Content>
            </Card>
          </>
        ) : null}
      </FadeIn>
      </ScrollView>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={4500}>
        {snack.message}
      </Snackbar>
    </View>
  );
}
