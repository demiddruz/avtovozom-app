import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";

import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { usePushStatus } from "../notifications/registration";
import { getGuestChatToken } from "../guestChat";

function guestUnreadFromMessages(
  messages: Array<{ sender_user_id?: number | null; message_type?: string }>
): number {
  if (!messages.length) return 0;
  const last = messages[messages.length - 1];
  if (last.message_type === "system") return 0;
  const fromGuest = last.sender_user_id == null && last.message_type === "text";
  return fromGuest ? 0 : 1;
}

export function useUnreadChats(): number {
  const { isAuthenticated, locked, me } = useAuth();
  const pushStatus = usePushStatus();
  const prevUnread = useRef<number | null>(null);
  const primed = useRef(false);

  const authQuery = useQuery({
    queryKey: ["chats-unread"],
    enabled: isAuthenticated && !locked,
    queryFn: () => api.getChats(),
    refetchInterval: 20_000,
  });

  const guestQuery = useQuery({
    queryKey: ["guest-unread"],
    enabled: !isAuthenticated,
    queryFn: async () => {
      const token = await getGuestChatToken();
      if (!token) return { unread: 0 };
      try {
        const meta = await api.getGuestChat(token);
        if (meta.unread_count > 0) return { unread: meta.unread_count };
        const msgs = await api.getGuestMessages(token, 30, 0);
        return { unread: guestUnreadFromMessages(msgs) };
      } catch {
        return { unread: 0 };
      }
    },
    refetchInterval: 15_000,
  });

  const ready = isAuthenticated
    ? authQuery.isSuccess || authQuery.isError
    : guestQuery.isSuccess || guestQuery.isError;

  const unread = isAuthenticated
    ? (authQuery.data?.reduce((sum: number, c: { unread_count?: number }) => sum + (c.unread_count || 0), 0) ?? 0)
    : (guestQuery.data?.unread ?? 0);

  useEffect(() => {
    if (!ready || locked) return;
    // Первая успешная загрузка — только запоминаем базу, без локального пуша.
    if (!primed.current) {
      primed.current = true;
      prevUnread.current = unread;
      return;
    }
    // A registered device already receives the server notification for this chat.
    if ((!isAuthenticated || pushStatus === "unconfigured" || pushStatus === "unsupported")
      && prevUnread.current !== null && unread > prevUnread.current) {
      Notifications.scheduleNotificationAsync({
        content: {
          title: "Новое сообщение",
          body: "Откройте чаты, чтобы прочитать",
          data: { screen: "messages" },
        },
        trigger: null,
      }).catch(() => null);
    }
    prevUnread.current = unread;
  }, [ready, unread, locked, isAuthenticated, pushStatus]);

  // Сброс базы при смене auth-режима (гость ↔ логин).
  useEffect(() => {
    primed.current = false;
    prevUnread.current = null;
  }, [me?.id]);

  return unread;
}
