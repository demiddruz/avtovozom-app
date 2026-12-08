import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ACCESS_KEY = "avt_access_token";
const REFRESH_KEY = "avt_refresh_token";
const UNLOCKED_KEY = "avt_unlocked_at";
const BIOMETRIC_KEY = "avt_biometric_enabled";

export const APP_LOCK_TIMEOUT_MS = 10 * 60 * 1000;
const tokenListeners = new Set<(token: string) => void>();
export function subscribeAccessToken(listener: (token: string) => void) {
  tokenListeners.add(listener);
  return () => { tokenListeners.delete(listener); };
}

export async function getAccessToken(): Promise<string> {
  return (await SecureStore.getItemAsync(ACCESS_KEY)) ?? "";
}

export async function getRefreshToken(): Promise<string> {
  return (await SecureStore.getItemAsync(REFRESH_KEY)) ?? "";
}

export async function saveTokens(access: string, refresh?: string | null): Promise<void> {
  await SecureStore.setItemAsync(ACCESS_KEY, access);
  if (refresh) await SecureStore.setItemAsync(REFRESH_KEY, refresh);
  tokenListeners.forEach(listener => listener(access));
  await markUnlocked();
}

export async function clearTokens(): Promise<string> {
  const refresh = await getRefreshToken();
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
  tokenListeners.forEach(listener => listener(""));
  await AsyncStorage.removeItem(UNLOCKED_KEY);
  return refresh;
}

export async function markUnlocked(): Promise<void> {
  await AsyncStorage.setItem(UNLOCKED_KEY, String(Date.now()));
}

export async function lockSession(): Promise<void> {
  await AsyncStorage.removeItem(UNLOCKED_KEY);
}

export async function isSessionUnlocked(): Promise<boolean> {
  const v = await AsyncStorage.getItem(UNLOCKED_KEY);
  return Boolean(v);
}

export async function shouldRequireBiometric(): Promise<boolean> {
  const enabled = await AsyncStorage.getItem(BIOMETRIC_KEY);
  if (enabled !== "1") return false;
  const unlockedAt = Number((await AsyncStorage.getItem(UNLOCKED_KEY)) || "0");
  if (!unlockedAt) return true;
  return Date.now() - unlockedAt > APP_LOCK_TIMEOUT_MS;
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(BIOMETRIC_KEY, enabled ? "1" : "0");
}

export async function isBiometricEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(BIOMETRIC_KEY)) === "1";
}
