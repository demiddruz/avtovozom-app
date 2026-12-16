import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { InterfaceIcon } from "../../src/components/InterfaceIcon";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { go, goReplace } from "../../src/utils/nav";

import { api } from "../../src/api/client";
import type { BlogComment, BlogPostCard, BlogTag } from "../../src/api/blogTypes";
import { useAuth } from "../../src/auth/AuthContext";
import { BlogBody } from "../../src/components/blog/BlogBody";
import { BlogCard } from "../../src/components/blog/BlogCard";
import { Button, ErrorText, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";
import { formatBlogDate, formatBlogRelative, publicViewCount } from "../../src/utils/blogFormat";
import { mediaSrc } from "../../src/utils/format";

function CommentItem({
  comment,
  onReply,
  onLike,
  onDelete,
}: {
  comment: BlogComment;
  onReply: (id: number) => void;
  onLike: (id: number) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <View style={styles.comment}>
      <View style={styles.commentHead}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{comment.author.initials || "?"}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.commentName}>{comment.author.name}</Text>
          <Text style={styles.commentMeta}>{formatBlogRelative(comment.created_at)}</Text>
        </View>
      </View>
      <Text style={styles.commentBody}>{comment.body}</Text>
      <View style={styles.commentActions}>
        <Pressable style={styles.commentAction} onPress={() => onLike(comment.id)}>
          <InterfaceIcon
            name={comment.liked_by_me ? "favoritesFill" : "favorites"}
            size={13}
            color={comment.liked_by_me ? colors.danger : colors.muted}
          />
          <Text style={styles.commentActionText}>{comment.like_count || ""}</Text>
        </Pressable>
        {!comment.parent_id ? (
          <Pressable style={styles.commentAction} onPress={() => onReply(comment.id)}>
            <Text style={styles.commentActionText}>Ответить</Text>
          </Pressable>
        ) : null}
        {comment.can_delete ? (
          <Pressable style={styles.commentAction} onPress={() => onDelete(comment.id)}>
            <Text style={[styles.commentActionText, { color: colors.danger }]}>Удалить</Text>
          </Pressable>
        ) : null}
      </View>
      {(comment.replies || []).map((reply) => (
        <View key={reply.id} style={styles.reply}>
          <CommentItem comment={reply} onReply={onReply} onLike={onLike} onDelete={onDelete} />
        </View>
      ))}
    </View>
  );
}

export default function BlogPostScreen() {
  const insets = useSafeAreaInsets();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { isAuthenticated } = useAuth();
  const qc = useQueryClient();
  const [comment, setComment] = useState("");
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [error, setError] = useState("");

  const query = useQuery({
    queryKey: ["blog-post", slug],
    enabled: Boolean(slug),
    queryFn: () => api.getBlogPost(slug!),
  });

  const likeMutation = useMutation({
    mutationFn: () => api.likeBlogPost(slug!),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["blog-post", slug] }),
  });

  const post = query.data;
  const views = publicViewCount(post?.view_count || 0);

  const sendComment = async () => {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    const body = comment.trim();
    if (body.length < 2) {
      setError("Комментарий слишком короткий");
      return;
    }
    setError("");
    try {
      await api.addBlogComment(slug!, body, replyTo);
      setComment("");
      setReplyTo(null);
      await qc.invalidateQueries({ queryKey: ["blog-post", slug] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Не удалось отправить");
    }
  };

  if (query.isLoading && !post) {
    return (
      <Screen style={styles.center}>
        <Stack.Screen options={{ headerShown: false }} />
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  if (!post) {
    return (
      <Screen style={styles.center}>
        <Stack.Screen options={{ headerShown: false }} />
        <Text style={styles.emptyTitle}>Публикация не найдена</Text>
        <Button title="К блогу" onPress={() => goReplace("/blog")} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <InterfaceIcon name="back" size={16} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle} numberOfLines={1}>
          Статья
        </Text>
        <View style={{ width: 36 }} />
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={<RefreshControl refreshing={query.isFetching} onRefresh={() => query.refetch()} />}
      >
        {post.cover_url ? (
          <View style={styles.coverWrap}>
            <Image source={{ uri: mediaSrc(post.cover_url) }} style={styles.cover} contentFit="cover" />
          </View>
        ) : null}

        <View style={styles.article}>
          {post.section ? <Text style={styles.section}>{post.section.title}</Text> : null}
          <Text style={styles.title}>{post.title}</Text>
          <View style={styles.metaRow}>
            {post.author ? (
              <Pressable onPress={() => go(`/blog/authors/${post.author!.slug}`)}>
                <Text style={styles.author}>{post.author.name}</Text>
              </Pressable>
            ) : null}
            <Text style={styles.meta}>{formatBlogDate(post.published_at)}</Text>
            {views != null ? <Text style={styles.meta}>{views} просм.</Text> : null}
          </View>

          <View style={styles.actions}>
            <Pressable
              style={styles.actionBtn}
              onPress={() => {
                if (!isAuthenticated) {
                  router.push("/auth/login");
                  return;
                }
                likeMutation.mutate();
              }}
            >
              <InterfaceIcon
                name={post.liked_by_me ? "favoritesFill" : "favorites"}
                size={16}
                color={post.liked_by_me ? colors.danger : colors.text}
              />
              <Text style={styles.actionText}>{post.like_count || "Нравится"}</Text>
            </Pressable>
            <Pressable
              style={styles.actionBtn}
              onPress={() =>
                Share.share({
                  message: `${post.title}\nhttps://avtovozom.com/blog/${post.slug}`,
                })
              }
            >
              <InterfaceIcon name="share" size={15} color={colors.text} />
              <Text style={styles.actionText}>Поделиться</Text>
            </Pressable>
          </View>

          <BlogBody blocks={post.body} />

          {(post.tags || []).length ? (
            <View style={styles.tags}>
              {post.tags.map((t: BlogTag) => (
                <Pressable key={t.slug} style={styles.tag} onPress={() => go(`/blog?tag=${t.slug}`)}>
                  <Text style={styles.tagText}>#{t.name}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          <Text style={styles.blockTitle}>Комментарии ({post.comment_count || 0})</Text>
          {(post.comments || []).map((c: BlogComment) => (
            <CommentItem
              key={c.id}
              comment={c}
              onReply={(id) => {
                if (!isAuthenticated) {
                  router.push("/auth/login");
                  return;
                }
                setReplyTo(id);
              }}
              onLike={async (id) => {
                if (!isAuthenticated) {
                  router.push("/auth/login");
                  return;
                }
                await api.likeBlogComment(id);
                query.refetch();
              }}
              onDelete={async (id) => {
                await api.deleteBlogComment(id);
                query.refetch();
              }}
            />
          ))}

          <View style={styles.composer}>
            {replyTo ? (
              <Pressable onPress={() => setReplyTo(null)}>
                <Text style={styles.replyHint}>Ответ на комментарий · отменить</Text>
              </Pressable>
            ) : null}
            <TextInput
              style={styles.composerInput}
              placeholder={isAuthenticated ? "Написать комментарий…" : "Войдите, чтобы комментировать"}
              placeholderTextColor={colors.muted}
              value={comment}
              onChangeText={setComment}
              multiline
              editable={isAuthenticated}
              showSoftInputOnFocus
            />
            <Button title="Отправить" onPress={sendComment} />
            <ErrorText>{error}</ErrorText>
          </View>

          {(post.related || []).length ? (
            <View style={styles.related}>
              <Text style={styles.blockTitle}>Читайте также</Text>
              {post.related!.map((item: BlogPostCard) => (
                <BlogCard key={item.id} post={item} compact />
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 24 },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: colors.text },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingBottom: 10,
    backgroundColor: colors.header,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontFamily: "Manrope_700Bold",
    color: colors.headerText,
  },
  content: { paddingBottom: 24 },
  coverWrap: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: colors.chip,
    overflow: "hidden",
  },
  cover: { width: "100%", height: "100%" },
  article: { padding: spacing.lg, gap: spacing.md },
  section: { fontSize: 13, fontWeight: "700", color: colors.accent, textTransform: "uppercase" },
  title: { fontSize: 28, fontWeight: "800", color: colors.text, lineHeight: 34 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" },
  author: { fontSize: 14, fontWeight: "700", color: colors.accent },
  meta: { fontSize: 13, color: colors.muted },
  actions: { flexDirection: "row", gap: 10 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  actionText: { fontSize: 13, fontWeight: "600", color: colors.text },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagText: { color: colors.accentHover, fontWeight: "600", fontSize: 12 },
  blockTitle: { fontSize: 18, fontWeight: "800", color: colors.text, marginTop: 8 },
  comment: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 8,
  },
  commentHead: { flexDirection: "row", gap: 10, alignItems: "center" },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 11, fontWeight: "800", color: colors.accentHover },
  commentName: { fontSize: 14, fontWeight: "700", color: colors.text },
  commentMeta: { fontSize: 12, color: colors.muted },
  commentBody: { fontSize: 15, lineHeight: 22, color: colors.text },
  commentActions: { flexDirection: "row", gap: 14 },
  commentAction: { flexDirection: "row", alignItems: "center", gap: 4 },
  commentActionText: { fontSize: 12, color: colors.muted, fontWeight: "600" },
  reply: { marginLeft: 12, marginTop: 8 },
  composer: { gap: 8 },
  replyHint: { fontSize: 12, color: colors.accent, fontWeight: "600" },
  composerInput: {
    minHeight: 88,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 12,
    backgroundColor: colors.surface,
    color: colors.text,
    textAlignVertical: "top",
  },
  related: { gap: 10, marginTop: 8 },
});
