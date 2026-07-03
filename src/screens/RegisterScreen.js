import { useMemo, useState } from 'react';

import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Button, SegmentedButtons, Snackbar, Surface, Text, TextInput } from 'react-native-paper';

import { validateMedicalCenterPin } from '../lib/accessPin';
import { supabase } from '../lib/supabase';
import FadeIn from '../components/FadeIn';

export default function RegisterScreen({ navigation }) {
  const [role, setRole] = useState('employer');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [medicalCenterPin, setMedicalCenterPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  const idLabel = useMemo(() => (role === 'employer' ? 'RUC (11 dígitos)' : 'DNI (8 dígitos)'), [role]);

  function validate() {
    const em = email.trim();
    const fn = fullName.trim();
    const id = identifier.trim();
    if (!em) return 'Correo obligatorio';
    if (!fn) return 'Nombre obligatorio';
    if (!id) return 'Identificador obligatorio';
    if (role === 'employer' && id.length !== 11) return 'RUC de 11 dígitos';
    if (role === 'medical_center' && id.length !== 8) return 'DNI de 8 dígitos';
    if (role === 'medical_center') {
      const pin = medicalCenterPin.trim();
      if (!pin) return 'PIN de acceso obligatorio (Centro Médico)';
      if (!/^\d{6}$/.test(pin)) return 'PIN debe tener 6 dígitos';
    }
    if ((password ?? '').length < 6) return 'Mínimo 6 caracteres';
    return null;
  }

  async function onRegister() {
    const errorMsg = validate();
    if (errorMsg) {
      setSnack({ visible: true, message: errorMsg });
      return;
    }

    setIsLoading(true);
    try {
      const identifierType = role === 'employer' ? 'RUC' : 'DNI';
      const idVal = identifier.trim();

      if (role === 'medical_center') {
        const ok = await validateMedicalCenterPin(medicalCenterPin);
        if (!ok) throw new Error('PIN inválido para Centro Médico');
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role,
            identifier_type: identifierType,
            identifier: idVal,
          },
        },
      });
      if (error) throw error;

      const userId = data?.user?.id;
      if (!userId) throw new Error('Error al crear usuario');

      const profileInsert = await supabase.from('profiles').insert({
        id: userId,
        identifier_type: identifierType,
        identifier: idVal,
        full_name: fullName.trim(),
      });
      if (profileInsert.error) throw profileInsert.error;

      const roleInsert = await supabase.from('user_roles').insert({
        user_id: userId,
        role,
      });
      if (roleInsert.error) throw roleInsert.error;

      if (role === 'employer') {
        const employer = await supabase.from('employer_profiles').insert({
          user_id: userId,
          ruc: idVal,
          razon_social: fullName.trim(),
        });
        if (employer.error) throw employer.error;
      } else {
        const medical = await supabase.from('medical_center_profiles').insert({
          user_id: userId,
          nombre: fullName.trim(),
          ruc: idVal,
        });
        if (medical.error) throw medical.error;
      }

      setSnack({ visible: true, message: 'Registro exitoso. Por favor inicia sesión.' });
      navigation.replace('Login');
    } catch (e) {
      console.error('Registration error:', e);
      setSnack({ visible: true, message: `Error: ${e?.message ?? JSON.stringify(e)}` });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 18 }}>
        <FadeIn style={{ gap: 14 }}>
        <View style={{ alignItems: 'center', marginTop: 18, gap: 10 }}>
          <Text variant="headlineSmall" style={{ fontWeight: '800', letterSpacing: 0.4, color: '#8E0B13' }}>
            Registro Tecsup
          </Text>
          <Text variant="bodyMedium" style={{ opacity: 0.7, textAlign: 'center' }}>
            Crea tu cuenta y selecciona tu rol inicial
          </Text>
        </View>

        <Surface style={{ padding: 18, borderRadius: 20, gap: 12 }} elevation={2}>
          <SegmentedButtons
            value={role}
            onValueChange={setRole}
            buttons={[
              { value: 'employer', label: 'Empleador' },
              { value: 'medical_center', label: 'Centro Médico' },
            ]}
          />

          <TextInput
            label="Correo"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput label="Nombre completo" value={fullName} onChangeText={setFullName} autoCorrect={false} />

          <TextInput
            label={idLabel}
            value={identifier}
            onChangeText={setIdentifier}
            keyboardType="number-pad"
          />

          {role === 'medical_center' ? (
            <TextInput
              label="PIN de acceso (Centro Médico)"
              value={medicalCenterPin}
              onChangeText={(t) => setMedicalCenterPin(String(t ?? '').replace(/[^\d]/g, '').slice(0, 6))}
              keyboardType="number-pad"
            />
          ) : null}

          <TextInput
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            right={
              <TextInput.Icon
                icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                onPress={() => setShowPassword((v) => !v)}
              />
            }
          />

          <Button mode="contained" onPress={onRegister} loading={isLoading} disabled={isLoading}>
            Registrarse
          </Button>

          <Button mode="text" onPress={() => navigation.goBack()} disabled={isLoading}>
            Volver
          </Button>
        </Surface>
        </FadeIn>
      </ScrollView>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={3800}>
        {snack.message}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}
