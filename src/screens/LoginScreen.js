import { useEffect, useMemo, useState } from 'react';

import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Button, Checkbox, Snackbar, Surface, Text, TextInput } from 'react-native-paper';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '../lib/supabase';
import FadeIn from '../components/FadeIn';

const STORAGE = {
  email: 'login.email',
};

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  useEffect(() => {
    (async () => {
      try {
        const savedEmail = await AsyncStorage.getItem(STORAGE.email);
        if (savedEmail) setEmail(savedEmail);
      } catch (_) {}
    })();
  }, []);

  async function saveRemember() {
    if (!rememberMe) {
      await AsyncStorage.removeItem(STORAGE.email);
      return;
    }
    await AsyncStorage.setItem(STORAGE.email, email.trim().toLowerCase());
  }

  function validate() {
    const em = email.trim().toLowerCase();
    if (!em) return 'Correo obligatorio';
    if (!em.includes('@')) return 'Ingresa un correo valido';
    if (!password) return 'Contraseña obligatoria';
    return null;
  }

  async function onSubmit() {
    const errorMsg = validate();
    if (errorMsg) {
      setSnack({ visible: true, message: errorMsg });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (error) throw error;
      await saveRemember();
    } catch (e) {
      setSnack({ visible: true, message: `No se pudo iniciar sesión: ${e?.message ?? e}` });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 18 }}>
        <FadeIn style={{ gap: 14, flexGrow: 1 }}>
        <View style={{ alignItems: 'center', marginTop: 18, gap: 10 }}>
          <Image
            source={require('../../assets/images/sat_logo.png')}
            style={{ width: 84, height: 84, resizeMode: 'contain' }}
          />
          <Text variant="headlineSmall" style={{ fontWeight: '800', letterSpacing: 0.5, color: '#8E0B13' }}>
            SAT Tecsup
          </Text>
          <Text variant="bodyMedium" style={{ opacity: 0.7, textAlign: 'center' }}>
            Accede para registrar y gestionar formularios de accidentes
          </Text>
        </View>

        <Surface style={{ padding: 18, borderRadius: 20, gap: 12 }} elevation={2}>
          <TextInput
            label="Correo"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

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

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Checkbox status={rememberMe ? 'checked' : 'unchecked'} onPress={() => setRememberMe((v) => !v)} />
            <Text style={{ flex: 1, opacity: 0.8 }}>Recuérdame, para entrar más fácil</Text>
          </View>

          <Button mode="contained" onPress={onSubmit} loading={isLoading} disabled={isLoading}>
            Continuar
          </Button>

          <Button mode="text" onPress={() => navigation.navigate('Register')} disabled={isLoading}>
            ¿No tienes cuenta? Regístrate aquí
          </Button>
        </Surface>

        <View style={{ alignItems: 'center', marginTop: 'auto', paddingVertical: 16 }}>
          <Image
            source={require('../../assets/images/tecsup.png')}
            style={{ height: 34, width: 150, resizeMode: 'contain' }}
          />
        </View>
        </FadeIn>
      </ScrollView>

      <Snackbar visible={snack.visible} onDismiss={() => setSnack({ visible: false, message: '' })} duration={3500}>
        {snack.message}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}
