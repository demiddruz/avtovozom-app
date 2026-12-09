import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";
import { go, goReplace } from "../../src/utils/nav";

import { api } from "../../src/api/client";
import { useAuth } from "../../src/auth/AuthContext";
import { BlogCard } from "../../src/components/blog/BlogCard";
import { Button, EmptyState, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";

const FILTERS = [
  { key: "", label: "Все" },
  { key: "draft", label: "Черновики" },
  { key: "pending", label: "На проверке" },
  { key: "published", label: "Опубликовано" },
  { key: "rejected", label: "Отклонено" },
];

export default function MyBlogPostsScreen() {
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState("");
  const [creating, setCreating] = useState(false);

  const query = useQuery({
    queryKey: ["blog-my-posts", status],
    enabled: isAuthenticated,
    queryFn: () => api.getMyBlogPosts(status),
  });

  const create = async () => {
    setCreating(true);
    try {
      const post = await api.createBlogPost({ title: "" });
      go(`/blog/write/${post.id}`);
    } finally {
      setCreating(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <Screen style={styles.center}>
        <Text style={styles.title}>Войдите, чтобы писать</Text>
        <Button title="Войти" onPress={() => router.push("/auth/login")} />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={query.isFetching} onRefresh={() => query.refetch()} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Button title="Новая публикация" onPress={create} loading={creating} />
            <View style={styles.filters}>
              {FILTERS.map((f) => (
                <Pressable
                  key={f.key}
                  style={[styles.filter, status === f.key && styles.filterActive]}
                  onPress={() => setStatus(f.key)}
                >
                  <Text style={[styles.filterText, status === f.key && styles.filterTextActive]}>
                    {f.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => <BlogCard post={item} showStatus />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          query.isLoading ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
          ) : (
            <EmptyState title="Пока нет черновиков" subtitle="Создайте первую публикацию" />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", padding: 24, gap: 12 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text, textAlign: "center" },
  content: { padding: spacing.lg, paddingBottom: 40 },
  header: { gap: spacing.md, marginBottom: spacing.md },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filter: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  filterActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  filterText: { fontSize: 12, fontWeight: "600", color: colors.text },
  filterTextActive: { color: colors.textOnDark },
});
