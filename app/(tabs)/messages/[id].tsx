import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { api } from "../../../src/api/client";
import type { ChatMessage } from "../../../src/api/types";
import { useAuth } from "../../../src/auth/AuthContext";
import { Screen } from "../../../src/components/ui";
import { colors, radius, spacing } from "../../../src/theme/colors";
import { mediaSrc } from "../../../src/utils/format";

export default function ChatThreadScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const chatId = Number(id);
  const { me } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const listRef = useRef<FlatList>(null);

  const load = async () => {
    const data = await api.getMessages(chatId);
    setMessages(data);
  };

  useEffect(() => {
    load().catch(() => null);
  }, [chatId]);

  const send = async (file?: { uri: string; name: string; mimeType?: string }) => {
    if (!text.trim() && !file) return;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("text", text.trim());
      if (file) {
        fd.append("file", {
          uri: file.uri,
          name: file.name,
          type: file.mimeType ?? "application/octet-stream",
        } as unknown as Blob);
      }
      const msg = await api.sendMessage(chatId, fd);
      setMessages((prev) => [...prev, msg]);
      setText("");
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    } finally {
      setBusy(false);
    }
  };

  const pickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (!result.canceled && result.assets[0]) {
      const a = result.assets[0];
      await send({ uri: a.uri, name: a.name, mimeType: a.mimeType ?? undefined });
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      const a = result.assets[0];
      await send({ uri: a.uri, name: a.fileName ?? "photo.jpg", mimeType: a.mimeType ?? "image/jpeg" });
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => String(m.id)}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const mine = item.sender_user_id === me?.id;
            return (
              <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                {item.text ? (
                  <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>{item.text}</Text>
                ) : null}
                {item.attachment_url ? (
                  <Text style={[styles.attach, mine && styles.attachMine]}>
                    {item.attachment_original_name || mediaSrc(item.attachment_url)}
                  </Text>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={<Text style={styles.empty}>Напишите первое сообщение</Text>}
        />
        <View style={styles.composer}>
          <Pressable style={styles.toolBtn} onPress={pickImage} hitSlop={6}>
            <FontAwesome name="camera" size={18} color={colors.muted} />
          </Pressable>
          <Pressable style={styles.toolBtn} onPress={pickFile} hitSlop={6}>
            <FontAwesome name="paperclip" size={18} color={colors.muted} />
          </Pressable>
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
            <FontAwesome name="send" size={16} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, paddingBottom: spacing.xl, flexGrow: 1 },
  empty: { textAlign: "center", color: colors.muted, marginTop: 40 },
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
  attach: { fontSize: 12, color: colors.muted, marginTop: 4 },
  attachMine: { color: "rgba(255,255,255,0.85)" },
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
  toolBtn: { padding: 8, marginBottom: 2 },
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
