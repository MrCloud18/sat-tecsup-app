import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

import { Platform } from 'react-native';

import { supabase } from './supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidNotificationChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'default',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#0F62FE',
  });
}

export async function registerAndSavePushToken(userId) {
  if (!userId) return null;
  if (!Device.isDevice) return null;

  try {
    await ensureAndroidNotificationChannel();

    const perms = await Notifications.getPermissionsAsync();
    let status = perms.status;
    if (status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      status = req.status;
    }
    if (status !== 'granted') return null;

    let token = null;
    let tokenType = null;

    try {
      const res = await Notifications.getDevicePushTokenAsync();
      const t = res?.data ?? null;
      const tp = res?.type ?? null;
      if (tp === 'fcm' && t) {
        token = t;
        tokenType = tp;
      }
    } catch (_error) {
      // Continua con el token de Expo como respaldo.
    }

    if (!token) {
      const tokenRes = await Notifications.getExpoPushTokenAsync();
      token = tokenRes?.data ?? null;
      tokenType = 'expo';
    }

    if (!token) return null;

    const payload = {
      user_id: userId,
      token,
      platform: tokenType ? `${Platform.OS}:${tokenType}` : Platform.OS,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase.from('push_tokens').upsert(payload, { onConflict: 'user_id' });
    if (error) throw error;

    return token;
  } catch (_error) {
    // El registro de notificaciones push nunca debe bloquear el inicio de sesión.
    return null;
  }
}
