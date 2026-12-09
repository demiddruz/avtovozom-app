import FontAwesome from "@expo/vector-icons/FontAwesome";
import { router } from "expo-router";
import React from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { Pressable } from "./HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../auth/AuthContext";
import {
  CHAT_ENTRY_COLLAPSED_SUB,
  CHAT_ENTRY_COLLAPSED_TITLE,
} from "../lib/chatEntry";
import { colors, radius, spacing } from "../theme/colors";

const TAB_BAR_HEIGHT = 64;
/** Высота FAB + зазор — для paddingBottom списков, чтобы контент не прятался под плашкой. */
export const CHAT_ENTRY_FAB_CLEARANCE = 88;

export function ChatEntryFab({ unread = 0 }: { unread?: number }) {
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) return null;

  return (
    <Pressable
      style={[styles.wrap, { bottom: TAB_BAR_HEIGHT + insets.bottom + 8 }]}
      onPress={() => router.push("/(tabs)/messages/guest")}
      accessibilityRole="button"
      accessibilityLabel={CHAT_ENTRY_COLLAPSED_TITLE}
    >
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>AV</Text>
        <View style={styles.online} />
      </View>
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>{CHAT_ENTRY_COLLAPSED_TITLE}</Text>
        <Text style={styles.sub} numberOfLines={1}>{CHAT_ENTRY_COLLAPSED_SUB}</Text>
      </View>
      <FontAwesome name="chevron-right" size={14} color={colors.muted} />
      {unread > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    left: spacing.md,
    right: spacing.md,
    zIndex: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...Platform.select({
      ios: {
        shadowColor: "#0f172a",
        shadowOpacity: 0.12,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  online: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  text: { flex: 1, gap: 2 },
  title: { fontSize: 14, fontWeight: "800", color: colors.text },
  sub: { fontSize: 12, color: colors.muted },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "800" },
});
