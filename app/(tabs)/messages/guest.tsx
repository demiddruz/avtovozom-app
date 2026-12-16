import { InterfaceIcon } from "../../../src/components/InterfaceIcon";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View } from "react-native";
import { Pressable } from "../../../src/components/HapticPressable";

import { api } from "../../../src/api/client";
import type { ChatMessage } from "../../../src/api/types";
import { Screen } from "../../../src/components/ui";
import {PdConsent} from "../../../src/components/PdConsent";
import { getGuestChatToken, setGuestChatToken } from "../../../src/guestChat";
import {
  CHAT_ENTRY_SUB_GUEST,
  CHAT_ENTRY_TITLE_GUEST,
  CHAT_ENTRY_WELCOME_GUEST,
  GUEST_QUICK_PROMPTS,
} from "../../../src/lib/chatEntry";
import { colors, radius, spacing } from "../../../src/theme/colors";

export default function GuestChatThreadScreen() {
  const { draft } = useLocalSearchParams<{ draft?: string }>();
  const [guestToken, setGuestToken] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pdConsent,setPdConsent]=useState(false);
  const listRef = useRef<FlatList>(null);

  const load = async () => {
    const gt = await getGuestChatToken();
    setGuestToken(gt);
    if (!gt) {
      setMessages([]);
      return;
    }
    try {
      const data = await api.getGuestMessages(gt);
      setMessages(data);
    } catch {
      await setGuestChatToken("");
      setGuestToken("");
      setMessages([]);
    }
  };

  useEffect(() => {
    load().catch(() => null);
  }, []);

  useEffect(() => {
    if (draft) setText(String(draft));
  }, [draft]);

  useEffect(() => {
    if (!guestToken) return undefined;
    const id = setInterval(() => {
      api
        .getGuestMessages(guestToken)
        .then(setMessages)
        .catch(() => null);
    }, 8000);
    return () => clearInterval(id);
  }, [guestToken]);

  const send = async (raw?: string) => {
    const payload = (raw ?? text).trim();
    if (!payload) return;
    if(!pdConsent){setError("Подтвердите согласие для отправки сообщения.");return}
    setBusy(true);
    setError("");
    try {
      const res = await api.sendGuestMessage(payload, guestToken || null,pdConsent);
      await setGuestChatToken(res.guest_token);
      setGuestToken(res.guest_token);
      setMessages((prev) => [...prev, res.message]);
      setText("");
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить");
    } finally {
      setBusy(false);
    }
  };

  const showPrompts = messages.length === 0;

  return (
    <Screen>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
          <InterfaceIcon name="back" size={16} color={colors.accent} />
          <Text style={styles.backText}>Чаты</Text>
        </Pressable>
        <Text style={styles.topTitle}>{CHAT_ENTRY_TITLE_GUEST}</Text>
        <Text style={styles.topSub}>{CHAT_ENTRY_SUB_GUEST}</Text>
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const fromGuest = item.sender_user_id == null && item.message_type === "text";
            return (
              <View style={[styles.bubble, fromGuest ? styles.mine : styles.theirs]}>
                {item.text ? (
                  <Text style={[styles.bubbleText, fromGuest && styles.bubbleTextMine]}>{item.text}</Text>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.welcomeBubble}>
                <Text style={styles.welcomeText}>{CHAT_ENTRY_WELCOME_GUEST}</Text>
              </View>
              {showPrompts ? (
                <View style={styles.prompts}>
                  {GUEST_QUICK_PROMPTS.map((prompt) => (
                    <Pressable
                      key={prompt}
                      style={[styles.promptChip, busy && { opacity: 0.6 }]}
                      disabled={busy}
                      onPress={() => send(prompt)}
                    >
                      <Text style={styles.promptText}>{prompt}</Text>
                      <InterfaceIcon name="chevron" size={16} color={colors.muted} />
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          }
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {!pdConsent&&<View style={{paddingHorizontal:spacing.lg}}><PdConsent checked={pdConsent} onChange={setPdConsent} guest/></View>}
        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Сообщение…"
            placeholderTextColor={colors.muted}
            multiline
          />
          <Pressable
            style={[styles.sendBtn, busy && { opacity: 0.6 }]}
            onPress={() => send()}
            disabled={busy}
          >
            <InterfaceIcon name="paper-plane" size={16} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: 2,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 2 },
  backText: { color: colors.accent, fontWeight: "700", fontSize: 14 },
  topTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  topSub: { fontSize: 12, color: colors.muted },
  list: { padding: spacing.lg, paddingBottom: spacing.xl, flexGrow: 1 },
  emptyWrap: { gap: 14, paddingTop: 8 },
  welcomeBubble: {
    alignSelf: "flex-start",
    maxWidth: "92%",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  welcomeText: { color: colors.text, fontSize: 15, lineHeight: 22 },
  prompts: { gap: 8 },
  promptChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  promptText: { flex: 1, color: colors.text, fontSize: 14, fontWeight: "600" },
  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  mine: {
    alignSelf: "flex-end",
    backgroundColor: colors.accent,
    borderRadius: 14,
    borderBottomRightRadius: 4,
  },
  theirs: {
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    borderBottomLeftRadius: 4,
  },
  bubbleText: { color: colors.text, fontSize: 15, lineHeight: 21 },
  bubbleTextMine: { color: "#fff" },
  error: { color: colors.danger, textAlign: "center", marginBottom: 6, paddingHorizontal: 16 },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 110,
    color: colors.text,
    backgroundColor: colors.bg,
    fontSize: 15,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
});
