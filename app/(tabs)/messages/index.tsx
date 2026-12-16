import { useQuery } from "@tanstack/react-query";
import { InterfaceIcon } from "../../../src/components/InterfaceIcon";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { Pressable } from "../../../src/components/HapticPressable";

import { api } from "../../../src/api/client";
import type { ChatListItem, ChatMessage } from "../../../src/api/types";
import { useAuth, requireUnlocked } from "../../../src/auth/AuthContext";
import { Button, EmptyState, Screen } from "../../../src/components/ui";
import { getGuestChatToken, setGuestChatToken } from "../../../src/guestChat";
import { colors, radius, spacing } from "../../../src/theme/colors";

const GUEST_CHAT_TITLE = "Консультант Avtovozom";

export default function MessagesScreen() {
  const auth = useAuth();
  const { draft } = useLocalSearchParams<{ draft?: string }>();
  const [guestChat, setGuestChat] = useState<Partial<ChatListItem> | null>(null);
  const [guestMessages, setGuestMessages] = useState<ChatMessage[]>([]);
  const [guestLoading, setGuestLoading] = useState(false);

  const query = useQuery({
    queryKey: ["chats"],
    enabled: auth.isAuthenticated && !auth.locked,
    queryFn: () => api.getChats(),
  });

  React.useEffect(() => {
    if (auth.isAuthenticated && auth.locked) requireUnlocked(auth);
  }, [auth]);

  const loadGuest = async () => {
    setGuestLoading(true);
    try {
      const gt = await getGuestChatToken();
      if (!gt) {
        setGuestChat({
          id: -1,
          chat_type: "guest",
          title: GUEST_CHAT_TITLE,
          peer_display: "Avtovozom",
          last_message_text: null,
          unread_count: 0,
        });
        setGuestMessages([]);
        return;
      }
      try {
        const meta = await api.getGuestChat(gt);
        setGuestChat(meta);
        const msgs = await api.getGuestMessages(gt);
        setGuestMessages(msgs);
      } catch {
        await setGuestChatToken("");
        setGuestChat({
          id: -1,
          chat_type: "guest",
          title: GUEST_CHAT_TITLE,
          peer_display: "Avtovozom",
          last_message_text: null,
          unread_count: 0,
        });
        setGuestMessages([]);
      }
    } finally {
      setGuestLoading(false);
    }
  };

  useEffect(() => {
    if (!auth.isAuthenticated) loadGuest().catch(() => null);
  }, [auth.isAuthenticated]);

  useEffect(() => {
    if (!auth.isAuthenticated && draft) {
      router.setParams({ draft: undefined });
      router.push({ pathname: "/(tabs)/messages/guest", params: { draft: String(draft) } });
    }
  }, [auth.isAuthenticated, draft]);

  if (auth.isAuthenticated && auth.locked) {
    return (
      <Screen style={styles.center}>
        <EmptyState title="Разблокируйте приложение" subtitle="Требуется биометрия" />
        <Button title="Разблокировать" onPress={() => auth.unlock()} />
      </Screen>
    );
  }

  if (!auth.isAuthenticated) {
    const preview =
      guestMessages[guestMessages.length - 1]?.text ||
      guestChat?.last_message_text ||
      "Напишите вопрос — ответим без регистрации";
    return (
      <Screen>
        <FlatList
          data={guestChat ? [guestChat] : []}
          keyExtractor={(c) => String(c.id)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={guestLoading} onRefresh={() => loadGuest()} />}
          renderItem={() => (
            <Pressable
              style={styles.row}
              onPress={() => router.push("/(tabs)/messages/guest")}
            >
              <View style={styles.avatar}>
                <InterfaceIcon name="chat" size={16} color={colors.accent} />
              </View>
              <View style={styles.body}>
                <Text style={styles.title} numberOfLines={1}>
                  {GUEST_CHAT_TITLE}
                </Text>
                <Text style={styles.preview} numberOfLines={1}>
                  {preview}
                </Text>
              </View>
              <InterfaceIcon name="chevron" size={16} color={colors.muted} />
            </Pressable>
          )}
          ListHeaderComponent={
            <View style={styles.guestBanner}>
              <Text style={styles.guestBannerTitle}>Чат без входа</Text>
              <Text style={styles.guestBannerText}>
                Задайте вопрос консультанту. Вход нужен только чтобы сохранить заявку и избранное.
              </Text>
              <Button title="Войти" variant="secondary" onPress={() => router.push("/(tabs)/login")} />
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <EmptyState title="Чат с консультантом" subtitle="Напишите первое сообщение" />
              <Button title="Открыть чат" onPress={() => router.push("/(tabs)/messages/guest")} />
            </View>
          }
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={query.isFetching} onRefresh={() => query.refetch()} />}
        renderItem={({ item }) => (
          <Pressable style={styles.row} onPress={() => router.push(`/(tabs)/messages/${item.id}`)}>
            <View style={styles.avatar}>
              <InterfaceIcon name="chat" size={16} color={colors.accent} />
            </View>
            <View style={styles.body}>
              <View style={styles.titleRow}>
                <Text style={styles.title} numberOfLines={1}>
                  {item.title || item.peer_display || "Чат"}
                </Text>
                {item.priority_service&&<Text style={{fontFamily:"Manrope_700Bold",fontSize:10,color:"#0369a1",backgroundColor:colors.accentSoft,paddingHorizontal:7,paddingVertical:5,borderRadius:6,overflow:"hidden"}}>Приоритет</Text>}
                {item.unread_count > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.unread_count}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.preview} numberOfLines={1}>
                {item.last_message_text || "Нет сообщений"}
              </Text>
            </View>
            <InterfaceIcon name="chevron" size={16} color={colors.muted} />
          </Pressable>
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <EmptyState title="Нет чатов" subtitle="Оформите заявку — появится переписка с менеджером" />
            <Button title="Заявка на подбор" onPress={() => router.push("/request-quote")} />
            <Button title="В каталог" variant="secondary" onPress={() => router.push("/(tabs)/catalog")} />
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", padding: 24, gap: 12 },
  list: { paddingBottom: 24 },
  guestBanner: {
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.card,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    gap: 8,
  },
  guestBannerTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  guestBannerText: { fontSize: 13, color: colors.muted, lineHeight: 18, marginBottom: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, gap: 3 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: "700", color: colors.text },
  preview: { fontSize: 13, color: colors.muted },
  badge: {
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    minWidth: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  emptyWrap: { padding: 24, gap: 12 },
});
