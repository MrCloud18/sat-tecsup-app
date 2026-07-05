import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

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

function getExpoProjectId() {
  return Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId ?? null;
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

    const projectId = getExpoProjectId();
    const tokenRes = projectId
      ? await Notifications.getExpoPushTokenAsync({ projectId })
      : await Notifications.getExpoPushTokenAsync();
    const token = tokenRes?.data ?? null;
    if (!token) return null;

    const payload = {
      user_id: userId,
      token,
      platform: `${Platform.OS}:expo`,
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
