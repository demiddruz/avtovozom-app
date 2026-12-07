import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";

import { api } from "../../../src/api/client";
import { BlogCard } from "../../../src/components/blog/BlogCard";
import { EmptyState, Screen } from "../../../src/components/ui";
import { colors, radius, spacing } from "../../../src/theme/colors";
import { postsCountLabel } from "../../../src/utils/blogFormat";

export default function BlogAuthorScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const query = useQuery({
    queryKey: ["blog-author", slug],
    enabled: Boolean(slug),
    queryFn: () => api.getBlogAuthor(slug!),
  });

  const author = query.data?.author;
  const items = query.data?.items ?? [];

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={query.isFetching} onRefresh={() => query.refetch()} />}
        ListHeaderComponent={
          author ? (
            <View style={styles.hero}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{author.initials || "?"}</Text>
              </View>
              <Text style={styles.name}>{author.name}</Text>
              {author.bio ? <Text style={styles.bio}>{author.bio}</Text> : null}
              <Text style={styles.count}>{postsCountLabel(author.posts_count || items.length)}</Text>
            </View>
          ) : query.isLoading ? (
            <ActivityIndicator color={colors.accent} style={{ marginVertical: 24 }} />
          ) : null
        }
        renderItem={({ item }) => <BlogCard post={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          !query.isLoading ? (
            <EmptyState title="Нет публикаций" subtitle="У автора пока нет материалов" />
          ) : null
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 40 },
  hero: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 20, fontWeight: "800", color: colors.accentHover },
  name: { fontSize: 22, fontWeight: "800", color: colors.text },
  bio: { fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: "center" },
  count: { fontSize: 13, color: colors.muted, fontWeight: "600" },
});
