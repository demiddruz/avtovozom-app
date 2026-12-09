import { Image } from "expo-image";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Pressable } from "../HapticPressable";

import type { BlogPostCard } from "../../api/blogTypes";
import { colors, radius, spacing } from "../../theme/colors";
import { formatBlogDate, statusLabel } from "../../utils/blogFormat";
import { mediaSrc } from "../../utils/format";
import { go } from "../../utils/nav";

export function BlogCard({
  post,
  showStatus = false,
  compact = false,
}: {
  post: BlogPostCard;
  showStatus?: boolean;
  compact?: boolean;
}) {
  const cover = post.cover_url ? mediaSrc(post.cover_url) : "";
  const meta = [
    post.section?.title,
    post.author?.name,
    formatBlogDate(post.published_at || post.updated_at, false),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Pressable
      style={[styles.card, compact && styles.compact]}
      onPress={() => {
        if (showStatus && post.status !== "published") {
          go(`/blog/write/${post.id}`);
          return;
        }
        go(`/blog/${post.slug}`);
      }}
    >
      {cover ? (
        <View style={[styles.coverWrap, compact && styles.coverWrapCompact]}>
          <Image source={{ uri: cover }} style={styles.cover} contentFit="cover" />
        </View>
      ) : (
        <View style={[styles.coverWrap, styles.coverEmpty, compact && styles.coverWrapCompact]} />
      )}
      <View style={styles.body}>
        {showStatus ? (
          <Text style={[styles.status, post.status === "rejected" && styles.statusRejected]}>
            {statusLabel(post.status)}
          </Text>
        ) : null}
        <Text style={styles.title} numberOfLines={compact ? 2 : 3}>
          {post.title || "Без заголовка"}
        </Text>
        {!compact && post.excerpt ? (
          <Text style={styles.excerpt} numberOfLines={2}>
            {post.excerpt}
          </Text>
        ) : null}
        {meta ? (
          <Text style={styles.meta} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  compact: { flexDirection: "row", alignItems: "stretch" },
  coverWrap: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: colors.chip,
    overflow: "hidden",
  },
  coverWrapCompact: { width: 96, aspectRatio: 1, flexShrink: 0 },
  cover: { width: "100%", height: "100%" },
  coverEmpty: { backgroundColor: colors.chip },
  body: { padding: spacing.md, gap: 6, flex: 1 },
  status: {
    alignSelf: "flex-start",
    fontSize: 11,
    fontWeight: "700",
    color: colors.accent,
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    overflow: "hidden",
  },
  statusRejected: { color: colors.danger, backgroundColor: colors.dangerBg },
  title: { fontSize: 16, fontWeight: "800", color: colors.text, lineHeight: 22 },
  excerpt: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  meta: { fontSize: 12, color: colors.muted },
});
