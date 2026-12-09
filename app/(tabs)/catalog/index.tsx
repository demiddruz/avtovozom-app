import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View } from "react-native";
import { Pressable } from "../../../src/components/HapticPressable";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "../../../src/api/client";
import type { CatalogFilters } from "../../../src/api/types";
import { useAuth } from "../../../src/auth/AuthContext";
import { AppLogo } from "../../../src/components/AppLogo";
import { CarCard } from "../../../src/components/CarCard";
import { FilterSheet } from "../../../src/components/FilterSheet";
import { Button, EmptyState, ErrorText, Screen } from "../../../src/components/ui";
import { colors, radius, spacing } from "../../../src/theme/colors";
import { EMPTY_CATALOG_FILTERS, activeFilterCount, filtersToSearchParams, SORT_OPTIONS } from "../../../src/utils/catalogFilters";
import { getApiBase } from "../../../src/utils/format";
import { mediaSrc } from "../../../src/utils/format";

const PAGE_SIZE = 24;

function firstParam(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}

export default function CatalogScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string; brand_id?: string }>();
  const { isAuthenticated, me } = useAuth();
  const [filters, setFilters] = useState<CatalogFilters>(EMPTY_CATALOG_FILTERS);
  const [draftFilters, setDraftFilters] = useState<CatalogFilters>(EMPTY_CATALOG_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());

  useEffect(() => {
    const q = firstParam(params.q).trim();
    const brandRaw = firstParam(params.brand_id).trim();
    const brandId = brandRaw && /^\d+$/.test(brandRaw) ? Number(brandRaw) : null;
    if (q) setSearch(q);
    if (brandId) {
      setFilters((f) => ({ ...f, brandId, modelId: null, generationId: null }));
    }
  }, [params.q, params.brand_id]);

  const appliedFilters = useMemo(() => ({ ...filters, q: search.trim() }), [filters, search]);

  const brandsQuery = useQuery({
    queryKey: ["catalog-brands"],
    queryFn: () => api.getCatalogBrands(),
  });

  const carsQuery = useInfiniteQuery({
    queryKey: ["catalog-cars", appliedFilters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => api.getCars(filtersToSearchParams(appliedFilters, pageParam, PAGE_SIZE)),
    getNextPageParam: (lastPage, pages) => {
      const loaded = pages.reduce((sum, p) => sum + p.items.length, 0);
      return loaded < lastPage.total ? pages.length + 1 : undefined;
    },
  });

  React.useEffect(() => {
    let active = true;
    setFavoriteIds(new Set());
    if (isAuthenticated) api.getFavoriteIds().then((r: { car_ids: number[] }) => { if(active)setFavoriteIds(new Set(r.car_ids)); }).catch(() => null);
    return () => {active = false;};
  }, [isAuthenticated, me?.id]);

  const onRefresh = useCallback(() => {
    brandsQuery.refetch();
    carsQuery.refetch();
  }, [brandsQuery, carsQuery]);

  const items = useMemo(
    () => carsQuery.data?.pages.flatMap((p) => p.items) ?? [],
    [carsQuery.data]
  );
  const total = carsQuery.data?.pages[0]?.total ?? 0;
  const remaining = Math.max(0, total - items.length);

  const toggleFavorite = async (carId: number) => {
    if (!isAuthenticated) {
      router.push("/(tabs)/login");
      return;
    }
    const isFav = favoriteIds.has(carId);
    if (isFav) {
      await api.removeFavorite(carId);
      setFavoriteIds((prev) => {
        const n = new Set(prev);
        n.delete(carId);
        return n;
      });
    } else {
      await api.addFavorite(carId);
      setFavoriteIds((prev) => new Set(prev).add(carId));
    }
  };

  const topBrands = useMemo(() => {
    return [...(brandsQuery.data ?? [])]
      .filter((b) => b.listings_count > 0)
      .sort((a, b) => b.listings_count - a.listings_count)
      .slice(0, 12);
  }, [brandsQuery.data]);

  const filterCount = activeFilterCount(filters);

  const renderHeader = () => (
    <View style={[styles.headerBlock, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topBar}>
        <AppLogo size="sm" />
        <Text style={styles.topCount}>
          {total} авто
          {me?.full_name ? ` · ${me.full_name.split(" ")[0]}` : ""}
        </Text>
      </View>

      <View style={styles.searchCard}>
        <FontAwesome name="search" size={16} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Марка, модель, ключевые слова"
          placeholderTextColor={colors.muted}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersRow}>
        <Pressable
          style={[styles.masterChip, filterCount > 0 && styles.masterChipActive]}
          onPress={() => {
            setDraftFilters(filters);
            setFilterOpen(true);
          }}
        >
          <FontAwesome name="sliders" size={13} color="#fff" />
          <Text style={styles.masterChipText}>
            Фильтры{filterCount > 0 ? ` · ${filterCount}` : ""}
          </Text>
        </Pressable>
        {SORT_OPTIONS.map((s) => (
          <Pressable
            key={s.value}
            style={[styles.sortChip, filters.sort === s.value && styles.sortChipActive]}
            onPress={() => setFilters((f) => ({ ...f, sort: s.value }))}
          >
            <Text style={[styles.sortChipText, filters.sort === s.value && styles.sortChipTextActive]}>{s.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.brandRow}>
        <Pressable
          style={[styles.brandChip, !filters.brandId && styles.brandChipActive]}
          onPress={() => setFilters((f) => ({ ...f, brandId: null, modelId: null, generationId: null }))}
        >
          <Text style={[styles.brandChipText, !filters.brandId && styles.brandChipTextActive]}>Все</Text>
        </Pressable>
        {topBrands.map((b) => (
          <Pressable
            key={b.id}
            style={[styles.brandChip, filters.brandId === b.id && styles.brandChipActive]}
            onPress={() =>
              setFilters((f) => ({
                ...f,
                brandId: f.brandId === b.id ? null : b.id,
                modelId: null,
                generationId: null,
              }))
            }
          >
            {b.logo_storage_url ? (
              <Image source={{ uri: mediaSrc(b.logo_storage_url) }} style={styles.brandLogo} contentFit="contain" />
            ) : null}
            <Text style={[styles.brandChipText, filters.brandId === b.id && styles.brandChipTextActive]} numberOfLines={1}>
              {b.name}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );

  if (carsQuery.isLoading && !carsQuery.data) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  if (carsQuery.isError) {
    const msg = carsQuery.error instanceof Error ? carsQuery.error.message : "Ошибка загрузки";
    return (
      <Screen style={styles.errorBox}>
        <EmptyState title="Не удалось загрузить каталог" subtitle={`API: ${getApiBase()}`} />
        <ErrorText>{msg}</ErrorText>
        <Button title="Повторить" onPress={() => carsQuery.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(c) => String(c.id)}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl refreshing={carsQuery.isRefetching && !carsQuery.isFetchingNextPage} onRefresh={onRefresh} />
        }
        renderItem={({ item }) => (
          <CarCard
            car={item}
            favorited={favoriteIds.has(item.id)}
            onToggleFavorite={() => toggleFavorite(item.id)}
          />
        )}
        ListEmptyComponent={<EmptyState title="Нет объявлений" subtitle="Попробуйте сбросить фильтры" />}
        ListFooterComponent={
          remaining > 0 ? (
            <View style={styles.loadMoreWrap}>
              <Button
                title={
                  carsQuery.isFetchingNextPage
                    ? "Загрузка…"
                    : `Показать ещё (${Math.min(PAGE_SIZE, remaining)})`
                }
                variant="secondary"
                loading={carsQuery.isFetchingNextPage}
                onPress={() => carsQuery.fetchNextPage()}
                disabled={carsQuery.isFetchingNextPage}
              />
            </View>
          ) : null
        }
      />
      <FilterSheet
        visible={filterOpen}
        filters={draftFilters}
        onChange={setDraftFilters}
        onClose={() => setFilterOpen(false)}
        onApply={() => {
          setFilters(draftFilters);
          setFilterOpen(false);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorBox: { flex: 1, justifyContent: "center", padding: 24, gap: 12 },
  listContent: { paddingHorizontal: 12, paddingBottom: 28 },
  loadMoreWrap: { paddingHorizontal: 4, paddingTop: 8, paddingBottom: 16 },
  column: { justifyContent: "space-between" },
  headerBlock: {
    backgroundColor: colors.surface,
    marginHorizontal: -12,
    paddingHorizontal: 12,
    paddingBottom: spacing.md,
    marginBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  topCount: { fontSize: 13, fontWeight: "600", color: colors.muted },
  searchCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, padding: 0 },
  filtersRow: { gap: 8, paddingBottom: spacing.sm },
  masterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
  },
  masterChipActive: { backgroundColor: colors.accent },
  masterChipText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  brandRow: { gap: 8, paddingBottom: 2 },
  brandChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 140,
  },
  brandChipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
  brandLogo: { width: 20, height: 20 },
  brandChipText: { color: colors.text, fontSize: 13, fontWeight: "600" },
  brandChipTextActive: { color: colors.accentCta },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sortChipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
  sortChipText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  sortChipTextActive: { color: colors.accentHover },
});
