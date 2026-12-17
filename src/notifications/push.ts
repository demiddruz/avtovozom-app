import { useQueryClient } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { router, useRootNavigationState } from "expo-router";
import { useCallback, useEffect, useRef } from "react";

import { useAuth } from "../auth/AuthContext";
import { startPushSession } from "./registration";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

function positiveId(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  return /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value)) ? Number(value) : null;
}

export function pushRoute(data: Record<string, unknown> | null | undefined) {
  const chat = positiveId(data?.chat_id);
  if (chat) return `/(tabs)/messages/${chat}` as const;
  if (positiveId(data?.request_id)) return "/my-requests";
  const car = positiveId(data?.car_id);
  if (car) return `/car/${car}` as const;
  if (data?.screen === "messages") return "/(tabs)/messages";
  return null;
}

export function usePushNotifications() {
  const { me, loading, locked } = useAuth();
  const userId = me?.id;
  const navigation = useRootNavigationState();
  const cache = useQueryClient();
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  const waitingForUnlock = useRef<string | null>(null);

  useEffect(() => {
    if (userId && !loading && !locked) return startPushSession(userId);
  }, [userId, loading, locked]);

  const refresh = useCallback((data: Record<string, unknown> | null) => {
    if (positiveId(data?.chat_id)) {
      void cache.invalidateQueries({ queryKey: ["chats"] });
      void cache.invalidateQueries({ queryKey: ["chats-unread"] });
    }
    if (positiveId(data?.request_id)) void cache.invalidateQueries({ queryKey: ["my-requests"] });
  }, [cache]);

  useEffect(() => {
    if (!userId || locked) return;
    const sub = Notifications.addNotificationReceivedListener(({ request }) => {
      const data = request.content.data;
      if (data?.recipient_id == null || positiveId(data.recipient_id) === userId) refresh(data);
    });
    return () => sub.remove();
  }, [refresh, userId, locked]);

  useEffect(() => {
    if (!navigation?.key || loading || !response) return;
    const { identifier, content } = response.notification.request;
    if (handled.current === identifier) return;
    const route = pushRoute(content.data);
    const recipient = content.data?.recipient_id;
    const matches = recipient == null || positiveId(recipient) === userId;
    if (matches && userId && locked && route) {
      if (waitingForUnlock.current !== identifier) {
        waitingForUnlock.current = identifier;
        router.navigate("/(tabs)/profile");
      }
      return;
    }
    handled.current = identifier;
    void Notifications.clearLastNotificationResponseAsync().catch(() => undefined);
    if (!matches || !route || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    // Never replay the previous account's notification on the next sign-in.
    if (!userId && route !== "/(tabs)/messages") return;
    refresh(content.data);
    router.navigate(route);
  }, [response, navigation?.key, loading, userId, locked, refresh]);
}
