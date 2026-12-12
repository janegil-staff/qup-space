// apps/mobile/src/lib/storage.js
// Secure storage on iOS/Android; localStorage when running in a browser (expo web).
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const web = Platform.OS === 'web';

export async function getItem(key) {
  if (web) return globalThis.localStorage?.getItem(key) ?? null;
  return SecureStore.getItemAsync(key);
}

export async function setItem(key, value) {
  if (web) return globalThis.localStorage?.setItem(key, value);
  return SecureStore.setItemAsync(key, value);
}

export async function removeItem(key) {
  if (web) return globalThis.localStorage?.removeItem(key);
  return SecureStore.deleteItemAsync(key);
}
