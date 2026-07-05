import { useMemo, useState } from 'react';

import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Button, SegmentedButtons, Snackbar, Surface, Text, TextInput } from 'react-native-paper';

import { ROLE_ADMIN, ROLE_STUDENT, registrationRoleLabel } from '../lib/appRoles';
import { supabase } from '../lib/supabase';
import FadeIn from '../components/FadeIn';

export default function RegisterScreen({ navigation }) {
  const [role, setRole] = useState(ROLE_STUDENT);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  function validate() {
    const fn = fullName.trim();
    const em = email.trim().toLowerCase();
    if (!fn) return 'Nombre obligatorio';
    if (!em) return 'Correo obligatorio';
    if (!em.includes('@')) return 'Ingresa un correo valido';
    if (role === ROLE_ADMIN) {
      const code = adminCode.trim();
      if (!code) return 'Codigo de admin obligatorio';
    }
    if ((password ?? '').length < 6) return 'Mínimo 6 caracteres';
    return null;
  }

  function getFriendlyErrorMessage(error) {
    const raw = String(error?.message ?? error ?? '').trim();
    if (!raw) return 'No se pudo completar el registro.';
    if (raw.includes('User already registered')) {
      return 'Ese correo ya existe. Intenta iniciar sesión.';
    }
    if (raw.includes('Database error saving new user')) {
      return 'La base de datos rechazó el registro. Revisa el script SQL de Supabase antes de volver a intentar.';
    }
    if (raw.toLowerCase().includes('codigo') || raw.toLowerCase().includes('admin')) {
      return raw;
    }
    return raw;
  }

  async function onRegister() {
    const errorMsg = validate();
    if (errorMsg) {
      setSnack({ visible: true, message: errorMsg });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role,
            admin_code: adminCode.trim(),
          },
        },
      });
      if (error) throw error;

      const userId = data?.user?.id;
      if (!userId) throw new Error('Error al crear usuario');

      await supabase.auth.signOut().catch(() => {});
      setSnack({ visible: true, message: `Registro exitoso como ${registrationRoleLabel(role)}. Ahora inicia sesion.` });
      navigation.replace('Login');
    } catch (e) {
      console.error('Registration error:', e);
      setSnack({ visible: true, message: getFriendlyErrorMessage(e) });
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
            Crea tu cuenta y selecciona si ingresarás como estudiante o admin
          </Text>
        </View>

        <Surface style={{ padding: 18, borderRadius: 20, gap: 12 }} elevation={2}>
          <SegmentedButtons
            value={role}
            onValueChange={(nextRole) => {
              setRole(nextRole);
              setAdminCode('');
            }}
            buttons={[
              { value: ROLE_STUDENT, label: 'Estudiante' },
              { value: ROLE_ADMIN, label: 'Admin' },
            ]}
          />

          <TextInput label="Nombre completo" value={fullName} onChangeText={setFullName} autoCorrect={false} />

          <TextInput
            label="Correo institucional o personal"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {role === ROLE_ADMIN ? (
            <TextInput
              label="Codigo de administrador"
              value={adminCode}
              onChangeText={(t) => setAdminCode(String(t ?? '').trim())}
              autoCapitalize="none"
              autoCorrect={false}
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
