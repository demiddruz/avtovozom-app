import { useQuery } from "@tanstack/react-query";
import { InterfaceIcon } from "../../src/components/InterfaceIcon";
import { useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";

import { api } from "../../src/api/client";
import type { BlogSection, BlogTag } from "../../src/api/blogTypes";
import { BlogCard } from "../../src/components/blog/BlogCard";
import { EmptyState, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";

export default function BlogIndexScreen() {
  const params = useLocalSearchParams<{ section?: string; tag?: string; q?: string }>();
  const [section, setSection] = useState(params.section || "");
  const [tag, setTag] = useState(params.tag || "");
  const [q, setQ] = useState(params.q || "");
  const [searchDraft, setSearchDraft] = useState(params.q || "");

  const queryParams = useMemo(() => {
    const p = new URLSearchParams({ limit: "20", sort: "new" });
    if (section) p.set("section", section);
    if (tag) p.set("tag", tag);
    if (q) p.set("q", q);
    return p;
  }, [section, tag, q]);

  const postsQuery = useQuery({
    queryKey: ["blog-posts", queryParams.toString()],
    queryFn: () => api.getBlogPosts(queryParams),
  });
  const sectionsQuery = useQuery({
    queryKey: ["blog-sections"],
    queryFn: () => api.getBlogSections(),
  });
  const tagsQuery = useQuery({
    queryKey: ["blog-tags"],
    queryFn: () => api.getBlogTags(8),
  });

  const items = postsQuery.data?.items ?? [];

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={postsQuery.isFetching}
            onRefresh={() => {
              postsQuery.refetch();
              sectionsQuery.refetch();
              tagsQuery.refetch();
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.searchRow}>
              <InterfaceIcon name="search" size={18} color={colors.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Поиск по блогу"
                placeholderTextColor={colors.muted}
                value={searchDraft}
                onChangeText={setSearchDraft}
                returnKeyType="search"
                onSubmitEditing={() => setQ(searchDraft.trim())}
              />
              {(q || searchDraft) ? (
                <Pressable
                  onPress={() => {
                    setSearchDraft("");
                    setQ("");
                  }}
                >
                  <InterfaceIcon name="times-circle" size={16} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              <Pressable
                style={[styles.chip, !section && styles.chipActive]}
                onPress={() => setSection("")}
              >
                <Text style={[styles.chipText, !section && styles.chipTextActive]}>Все</Text>
              </Pressable>
              {(sectionsQuery.data ?? []).map((s: BlogSection) => (
                <Pressable
                  key={s.id}
                  style={[styles.chip, section === s.slug && styles.chipActive]}
                  onPress={() => setSection(section === s.slug ? "" : s.slug)}
                >
                  <Text style={[styles.chipText, section === s.slug && styles.chipTextActive]}>
                    {s.title}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {(tagsQuery.data ?? []).length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {(tagsQuery.data ?? []).map((t: BlogTag) => (
                  <Pressable
                    key={t.slug}
                    style={[styles.tag, tag === t.slug && styles.tagActive]}
                    onPress={() => setTag(tag === t.slug ? "" : t.slug)}
                  >
                    <Text style={[styles.tagText, tag === t.slug && styles.tagTextActive]}>#{t.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}

            <Text style={styles.count}>
              {postsQuery.data ? `${postsQuery.data.total} материалов` : "Загрузка…"}
            </Text>
          </View>
        }
        renderItem={({ item }) => <BlogCard post={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListEmptyComponent={
          postsQuery.isLoading ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
          ) : (
            <EmptyState title="Пока пусто" subtitle="Попробуйте другой раздел или сбросьте фильтры" />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 40, gap: 0 },
  header: { gap: spacing.md, marginBottom: spacing.md },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    height: 46,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text },
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: "600", color: colors.text },
  chipTextActive: { color: colors.textOnDark },
  tag: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tagActive: { backgroundColor: colors.accent },
  tagText: { fontSize: 12, fontWeight: "600", color: colors.accentHover },
  tagTextActive: { color: "#fff" },
  count: { fontSize: 13, color: colors.muted, fontWeight: "600" },
});
