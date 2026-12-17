import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";

import { api } from "../api/client";
import { getAccessToken } from "../auth/storage";

type Status = "checking" | "registered" | "disabled" | "unsupported" | "unconfigured" | "error";
let status: Status = "checking";
const listeners = new Set<() => void>();
function publish(next: Status) {
  if (status === next) return;
  status = next;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
const snapshot = () => status;
export function usePushStatus() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

export function pushProjectId(): string | undefined {
  // A project-only Xcode build can reuse a cached EXConstants resource from Pods.
  const ids = [process.env.EXPO_PUBLIC_EAS_PROJECT_ID, Constants.expoConfig?.extra?.eas?.projectId, Constants.easConfig?.projectId];
  return ids.find(id => typeof id === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id.trim()))?.trim();
}

const deviceKey = (userId: number) => `avt_push_${userId}`;
async function detach(userId: number) {
  const key = deviceKey(userId);
  const saved = await SecureStore.getItemAsync(key);
  if (!saved) return;
  const access = await getAccessToken();
  if (!access) return;
  const result = await api.unregisterPushDevice(saved, access);
  if (result.ok) await SecureStore.deleteItemAsync(key);
}

function allowed(permission: Notifications.NotificationPermissionsStatus) {
  return permission.granted || permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

// The OS may keep the permission sheet open indefinitely. Only bound the token exchange.
async function exchange(devicePushToken: Notifications.DevicePushToken | undefined, projectId: string) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      (async () => {
        const device = devicePushToken ?? await Notifications.getDevicePushTokenAsync();
        const expo = await Notifications.getExpoPushTokenAsync({ projectId, devicePushToken: device });
        return { pushToken: expo.data, device };
      })(),
      new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error("Push timeout")), 15000); }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

let current: ReturnType<typeof createSession> | undefined;

function createSession(userId: number) {
  let closed = false;
  let running = false;
  let registered = false;
  let lastDevice: Notifications.DevicePushToken | undefined;
  let pendingToken: Notifications.DevicePushToken | undefined;
  let writing: Promise<{ ok: boolean }> | undefined;

  async function sync(token?: Notifications.DevicePushToken) {
    if (closed) return;
    if (running) {
      if (token) pendingToken = token;
      return;
    }
    if (!Device.isDevice || (Platform.OS !== "ios" && Platform.OS !== "android")) return publish("unsupported");
    const projectId = pushProjectId();
    if (!projectId) return publish("unconfigured");
    running = true;
    if (!registered) publish("checking");
    try {
      if (Platform.OS === "android" && !registered) {
        await Notifications.setNotificationChannelAsync("default", {
          name: "Сообщения и расчёты",
          importance: Notifications.AndroidImportance.HIGH,
        });
      }
      let permission = await Notifications.getPermissionsAsync();
      if (closed) return;
      if (!allowed(permission) && permission.status === "undetermined" && permission.canAskAgain) {
        permission = await Notifications.requestPermissionsAsync();
      }
      if (closed) return;
      if (!allowed(permission)) {
        registered = false;
        publish("disabled");
        await detach(userId).catch(() => undefined);
        return;
      }
      if (registered && !token) return;
      const {pushToken, device} = await exchange(token, projectId);
      lastDevice = device;
      if (closed) return;
      const access = await getAccessToken();
      if (closed) return;
      if (!access) throw new Error("Missing session");
      const key = deviceKey(userId);
      const previous = await SecureStore.getItemAsync(key);
      if (closed) return;
      if (previous && previous !== pushToken) await api.unregisterPushDevice(previous, access);
      if (closed) return;
      await SecureStore.setItemAsync(key, pushToken);
      if (closed) return;
      writing = api.registerPushDevice(Platform.OS, pushToken, access);
      const result = await writing;
      if (closed) return;
      registered = result.ok === true;
      publish(registered ? "registered" : "error");
    } catch {
      registered = false;
      if (!closed) publish("error");
    } finally {
      writing = undefined;
      running = false;
      // A device token lookup itself can emit a token. Never look it up recursively.
      if (pendingToken && !closed) {
        const next = pendingToken;
        pendingToken = undefined;
        if (lastDevice && next.data !== lastDevice.data) void sync(next);
      }
    }
  }

  const state = AppState.addEventListener("change", value => {
    if (value === "active") void sync();
  });
  const tokens = Notifications.addPushTokenListener(token => { void sync(token); });
  function stop() {
    if (closed) return;
    closed = true;
    state.remove();
    tokens.remove();
    publish("checking");
  }
  return { sync, stop, waitForWrite: () => writing };
}

export function startPushSession(userId: number) {
  current?.stop();
  const session = createSession(userId);
  current = session;
  void session.sync();
  return () => {
    session.stop();
    if (current === session) current = undefined;
  };
}

export function retryPushRegistration() {
  void current?.sync();
}

export async function disconnectPush(userId: number) {
  const session = current;
  current = undefined;
  session?.stop();
  await session?.waitForWrite()?.catch(() => undefined);
  // Offline logout must still clear the local login. Retain an unconfirmed binding for retry.
  await detach(userId).catch(() => undefined);
  await Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
}
