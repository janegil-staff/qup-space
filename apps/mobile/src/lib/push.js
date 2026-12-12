// apps/mobile/src/lib/push.js
// Push notifications: permission, Expo push token, and opening the right screen on tap.
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Linking, Platform } from 'react-native';
import { api } from './api';
import { getItem, removeItem, setItem } from './storage';

const TOKEN_KEY = 'qs.pushToken';
const native = Platform.OS !== 'web';
// Expo Go can't receive remote pushes (SDK 53+); a development build can.
const inExpoGo = Constants.executionEnvironment === 'storeClient';

if (native) {
  // Show notifications as banners even while the app is open.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function easProjectId() {
  const id = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
  return id || null;
}

/** 'granted' | 'denied' | 'undetermined' | 'unavailable' | 'expo-go' */
export async function pushPermission() {
  if (!native || !Device.isDevice) return 'unavailable';
  if (inExpoGo) return 'expo-go';
  return (await Notifications.getPermissionsAsync()).status;
}

export const openSystemSettings = () => Linking.openSettings();

/**
 * Ask for permission (once), get this device's Expo push token and send it to the API.
 * Returns the token, or null when push isn't possible (simulator, web, denied, no EAS project).
 */
export async function registerForPush() {
  if (!native || !Device.isDevice || inExpoGo) return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Qup Space',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#4f46e5',
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status === 'undetermined') ({ status } = await Notifications.requestPermissionsAsync());
  if (status !== 'granted') return null;

  const projectId = easProjectId();
  if (!projectId) {
    console.warn('Push notifications need an EAS project id. Run `npx eas init` in apps/mobile.');
    return null;
  }

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api('/me/devices', { method: 'POST', body: { token, platform: Platform.OS } });
  await setItem(TOKEN_KEY, token);
  return token;
}

/** Remove this device from the account (call before logging out, while still authenticated). */
export async function unregisterPush() {
  const token = await getItem(TOKEN_KEY);
  if (!token) return;
  try {
    await api('/me/devices', { method: 'DELETE', body: { token } });
  } catch {
    // The API drops dead tokens by itself when Expo reports them.
  }
  await removeItem(TOKEN_KEY);
}

/**
 * Registers for push once per session and opens the task (or Today) when a
 * notification is tapped — also when the tap launched the app.
 */
export function usePush({ setWorkspaceId }) {
  const handled = useRef(new Set());
  const last = native ? Notifications.useLastNotificationResponse() : null;

  useEffect(() => {
    registerForPush().catch((err) => console.warn('Push registration failed:', err.message));
  }, []);

  useEffect(() => {
    if (!last) return;
    const id = last.notification.request.identifier;
    if (handled.current.has(id)) return;
    handled.current.add(id);

    const data = last.notification.request.content.data ?? {};
    if (data.workspaceId) setWorkspaceId(String(data.workspaceId));
    if (data.type === 'task' && data.taskId) router.push(`/task/${data.taskId}`);
    else if (data.type === 'today') router.push('/today');
  }, [last, setWorkspaceId]);
}
