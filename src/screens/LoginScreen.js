import { useEffect, useMemo, useState } from 'react';

import { Image, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Button, Checkbox, SegmentedButtons, Snackbar, Surface, Text, TextInput } from 'react-native-paper';

import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '../lib/supabase';
import FadeIn from '../components/FadeIn';

const STORAGE = {
  identifier: 'login.identifier',
  username: 'login.username',
  idType: 'login.idType',
};

function sanitize(val, regex) {
  return String(val ?? '').replace(regex, '');
}

function emailForLogin({ idType, identifier, username }) {
  const type = idType === 'ruc' ? 'ruc' : 'dni';
  const safeId = sanitize(identifier, /[^0-9a-zA-Z]/g);
  const safeUser = sanitize(username, /[^0-9a-zA-Z._-]/g);
  return `${type}_${safeId}_${safeUser}@sat.tecsup.local`.toLowerCase();
}

export default function LoginScreen({ navigation }) {
  const [idType, setIdType] = useState('ruc');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [snack, setSnack] = useState({ visible: false, message: '' });

  const idHint = useMemo(() => {
    if (idType === 'tecsup') return 'Correo @tecsup.edu.pe';
    return idType === 'ruc' ? 'RUC' : 'DNI';
  }, [idType]);

  useEffect(() => {
    (async () => {
      try {
        const savedId = await AsyncStorage.getItem(STORAGE.identifier);
        const savedUser = await AsyncStorage.getItem(STORAGE.username);
        const savedType = await AsyncStorage.getItem(STORAGE.idType);
        if (savedId) setIdentifier(savedId);
        if (savedUser) setUsername(savedUser);
        if (savedType && ['ruc', 'dni', 'tecsup'].includes(savedType)) setIdType(savedType);
      } catch (_) {}
    })();
  }, []);

  async function saveRemember() {
    if (!rememberMe) {
      await AsyncStorage.multiRemove([STORAGE.identifier, STORAGE.username, STORAGE.idType]);
      return;
    }
    await AsyncStorage.setItem(STORAGE.identifier, identifier.trim());
    await AsyncStorage.setItem(STORAGE.username, username.trim());
    await AsyncStorage.setItem(STORAGE.idType, idType);
  }

  function validate() {
    const id = identifier.trim();
    if (!id) return 'Identificador obligatorio';
    if (idType === 'tecsup') {
      if (!id.endsWith('@tecsup.edu.pe')) return 'Debe ser correo institucional';
    } else if (idType === 'ruc' && id.length !== 11) return 'RUC debe tener 11 dígitos';
    else if (idType === 'dni' && id.length !== 8) return 'DNI debe tener 8 dígitos';

    if (idType !== 'tecsup' && !username.trim()) return 'Usuario obligatorio';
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
      const email = idType === 'tecsup' ? identifier.trim() : emailForLogin({ idType, identifier, username });
      const { error } = await supabase.auth.signInWithPassword({ email, password });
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
            Accede para registrar y gestionar reportes
          </Text>
        </View>

        <Surface style={{ padding: 18, borderRadius: 20, gap: 12 }} elevation={2}>
          <SegmentedButtons
            value={idType}
            onValueChange={(v) => {
              setIdType(v);
              if (v === 'tecsup') setUsername('');
            }}
            buttons={[
              { value: 'ruc', label: 'RUC' },
              { value: 'dni', label: 'DNI' },
              { value: 'tecsup', label: 'TECSUP' },
            ]}
          />

          <TextInput
            label={idHint}
            value={identifier}
            onChangeText={setIdentifier}
            keyboardType={idType === 'tecsup' ? 'email-address' : 'number-pad'}
            autoCapitalize="none"
            autoCorrect={false}
          />

          {idType !== 'tecsup' ? (
            <TextInput
              label="Usuario"
              value={username}
              onChangeText={setUsername}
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
