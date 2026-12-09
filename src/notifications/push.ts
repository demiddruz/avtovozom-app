import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { useEffect, useRef } from "react";
import { router } from "expo-router";

import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

async function getExpoPushToken(): Promise<string | null> {
  if (!Device.isDevice) return null;
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") return null;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId ??
    process.env.EAS_PROJECT_ID;
  const token = await Notifications.getExpoPushTokenAsync(
    projectId ? { projectId: String(projectId) } : undefined
  );
  return token.data;
}

export function usePushNotifications() {
  const { isAuthenticated } = useAuth();
  const registered = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || registered.current) return;
    (async () => {
      try {
        const token = await getExpoPushToken();
        if (!token) return;
        const platform = Platform.OS === "ios" ? "ios" : "android";
        await api.registerPushDevice(platform, token);
        registered.current = true;
      } catch {
        /* push optional until EAS configured */
      }
    })();
  }, [isAuthenticated]);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as {
        chat_id?: number;
        request_id?: number;
        car_id?: number;
      };
      if (data.chat_id) router.push(`/(tabs)/messages/${data.chat_id}`);
      else if (data.car_id) router.push(`/car/${data.car_id}`);
      else if (data.request_id) router.push("/my-requests");
    });
    return () => sub.remove();
  }, []);
}
