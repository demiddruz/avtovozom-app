import { useQuery } from "@tanstack/react-query";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { go } from "../../src/utils/nav";

import { api } from "../../src/api/client";
import type { CalculationRequest } from "../../src/api/types";
import { useAuth } from "../../src/auth/AuthContext";
import { AppLogo } from "../../src/components/AppLogo";
import { CarCard } from "../../src/components/CarCard";
import { Button, EmptyState, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";
import { EMPTY_CATALOG_FILTERS, filtersToSearchParams } from "../../src/utils/catalogFilters";
import { mediaSrc } from "../../src/utils/format";

const H_PAD = 16;
const COL_GAP = 10;
const CARD_W = (Dimensions.get("window").width - H_PAD * 2 - COL_GAP) / 2;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const [search, setSearch] = useState("");

  const brandsQuery = useQuery({
    queryKey: ["catalog-brands"],
    queryFn: () => api.getCatalogBrands(),
  });

  const carsQuery = useQuery({
    queryKey: ["home-arrivals"],
    queryFn: () =>
      api.getCars(
        filtersToSearchParams(EMPTY_CATALOG_FILTERS, 1, 12)
      ),
  });

  const dealQuery = useQuery({
    queryKey: ["my-requests-home"],
    enabled: isAuthenticated,
    queryFn: () => api.getMyRequests(),
  });

  const topBrands = useMemo(
    () =>
      [...(brandsQuery.data ?? [])]
        .filter((b) => b.listings_count > 0)
        .sort((a, b) => b.listings_count - a.listings_count)
        .slice(0, 10),
    [brandsQuery.data]
  );

  const activeDeal = useMemo(() => {
    const items = dealQuery.data ?? [];
    return items.find((r: CalculationRequest) => r.status !== "closed" && r.status !== "cancelled") ?? null;
  }, [dealQuery.data]);

  const goCatalog = (extra?: { q?: string; brandId?: number }) => {
    const params = new URLSearchParams();
    if (extra?.q) params.set("q", extra.q);
    if (extra?.brandId) params.set("brand_id", String(extra.brandId));
    const qs = params.toString();
    router.push(qs ? `/(tabs)/catalog?${qs}` : "/(tabs)/catalog");
  };

  const onSearch = () => {
    const q = search.trim();
    goCatalog(q ? { q } : undefined);
  };

  const refreshing = brandsQuery.isFetching || carsQuery.isFetching;

  return (
    <Screen>
      <FlatList
        data={carsQuery.data?.items ?? []}
        keyExtractor={(c) => String(c.id)}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={[styles.content, { paddingTop: 0 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              brandsQuery.refetch();
              carsQuery.refetch();
              if (isAuthenticated) dealQuery.refetch();
            }}
          />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={[styles.chrome, { paddingTop: insets.top + spacing.sm }]}>
            <View style={styles.topBar}>
              <AppLogo size="md" />
              <Pressable
                style={styles.authChip}
                onPress={() =>
                  isAuthenticated
                    ? router.push("/(tabs)/profile")
                    : router.push("/(tabs)/login")
                }
              >
                <FontAwesome
                  name={isAuthenticated ? "user" : "sign-in"}
                  size={14}
                  color={colors.text}
                />
                <Text style={styles.authChipText}>
                  {isAuthenticated ? "Профиль" : "Войти"}
                </Text>
              </Pressable>
            </View>

            <View style={styles.searchCard}>
              <FontAwesome name="search" size={16} color={colors.muted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Марка, модель…"
                placeholderTextColor={colors.muted}
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
                onSubmitEditing={onSearch}
              />
              <Pressable style={styles.searchGo} onPress={onSearch}>
                <Text style={styles.searchGoText}>Найти</Text>
              </Pressable>
            </View>
            </View>

            {activeDeal ? (
              <Pressable
                style={styles.dealCard}
                onPress={() =>
                  activeDeal.platform_chat_id
                    ? router.push(`/(tabs)/messages/${activeDeal.platform_chat_id}`)
                    : router.push("/my-requests")
                }
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.dealEyebrow}>Ваша сделка</Text>
                  <Text style={styles.dealTitle} numberOfLines={1}>
                    {activeDeal.car_title || "Заявка на расчёт"}
                  </Text>
                  <Text style={styles.dealMeta}>Открыть чат / статус заявки</Text>
                </View>
                <FontAwesome name="chevron-right" size={14} color={colors.muted} />
              </Pressable>
            ) : null}

            <View style={styles.hero}>
              <LinearGradient
                colors={["#0f172a", "#1e3a5f"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.heroGradient}
              >
                <Text style={styles.heroEyebrow}>Автовозом</Text>
                <Text style={styles.heroTitle}>Авто из Китая напрямую от дилеров — легко с Автовозом</Text>
                <Text style={styles.heroSub}>
                  Подбор, выкуп, доставка и таможенное оформление в России. Весь процесс — в личном
                  кабинете.
                </Text>
                <View style={styles.heroActions}>
                  <Button title="Рассчитать" onPress={() => router.push("/request-quote")} />
                  <Pressable style={styles.heroGhost} onPress={() => goCatalog()}>
                    <Text style={styles.heroGhostText}>Каталог</Text>
                  </Pressable>
                </View>
              </LinearGradient>
            </View>

            <View style={styles.quickRow}>
              <Pressable style={styles.quickTile} onPress={() => go("/about")}>
                <FontAwesome name="info-circle" size={18} color={colors.accent} />
                <Text style={styles.quickLabel}>О нас</Text>
              </Pressable>
              <Pressable style={styles.quickTile} onPress={() => router.push("/customs-calculator")}>
                <FontAwesome name="calculator" size={18} color={colors.accent} />
                <Text style={styles.quickLabel}>Калькулятор</Text>
              </Pressable>
              <Pressable style={styles.quickTile} onPress={() => router.push("/faq")}>
                <FontAwesome name="question-circle" size={18} color={colors.accent} />
                <Text style={styles.quickLabel}>FAQ</Text>
              </Pressable>
              <Pressable style={styles.quickTile} onPress={() => go("/contacts")}>
                <FontAwesome name="phone" size={18} color={colors.accent} />
                <Text style={styles.quickLabel}>Контакты</Text>
              </Pressable>
            </View>

            <Text style={styles.sectionTitle}>Популярные марки</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.brandRow}>
              {topBrands.map((b) => (
                <Pressable key={b.id} style={styles.brandChip} onPress={() => goCatalog({ brandId: b.id })}>
                  {b.logo_storage_url ? (
                    <Image source={{ uri: mediaSrc(b.logo_storage_url) }} style={styles.brandLogo} contentFit="contain" />
                  ) : null}
                  <Text style={styles.brandChipText} numberOfLines={1}>
                    {b.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Последние поступления</Text>
              <Pressable onPress={() => goCatalog()}>
                <Text style={styles.sectionLink}>Все</Text>
              </Pressable>
            </View>
            {carsQuery.isLoading && !carsQuery.data ? (
              <ActivityIndicator color={colors.accent} style={{ marginVertical: 24 }} />
            ) : null}
          </View>
        }
        renderItem={({ item }) => <CarCard car={item} width={CARD_W} />}
        ListEmptyComponent={
          carsQuery.isLoading ? null : <EmptyState title="Пока нет объявлений" subtitle="Загляните в каталог позже" />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: H_PAD, paddingBottom: 28 },
  column: { justifyContent: "space-between" },
  header: { marginBottom: spacing.md },
  chrome: {
    backgroundColor: colors.header,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    marginHorizontal: -H_PAD,
    paddingHorizontal: H_PAD,
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  authChip: {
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
  authChipText: { fontSize: 13, fontWeight: "700", color: colors.text },
  searchCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 0,
  },
  searchInput: { flex: 1, fontSize: 15, color: colors.text, padding: 0 },
  searchGo: {
    backgroundColor: colors.ink,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchGoText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  dealCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  dealEyebrow: { fontSize: 12, fontWeight: "700", color: colors.accentHover },
  dealTitle: { fontSize: 15, fontWeight: "700", color: colors.text, marginTop: 2 },
  dealMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  hero: {
    borderRadius: radius.card,
    overflow: "hidden",
    marginBottom: spacing.md,
  },
  heroGradient: {
    padding: spacing.lg,
    gap: 8,
  },
  heroEyebrow: {
    fontSize: 12,
    fontWeight: "700",
    color: "#38bdf8",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  heroTitle: { fontSize: 22, fontWeight: "800", color: colors.textOnDark, lineHeight: 28 },
  heroSub: { fontSize: 14, color: colors.mutedOnDark, lineHeight: 20, marginBottom: 4 },
  heroActions: { gap: 8, marginTop: 4 },
  heroGhost: {
    height: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(248,250,252,0.28)",
    backgroundColor: "rgba(248,250,252,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroGhostText: { color: colors.textOnDark, fontWeight: "700", fontSize: 15 },
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.lg },
  quickTile: {
    width: "48%",
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 14,
    alignItems: "center",
    gap: 6,
  },
  quickLabel: { fontSize: 12, fontWeight: "700", color: colors.text },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: colors.text, marginBottom: spacing.sm },
  sectionLink: { fontSize: 14, fontWeight: "700", color: colors.accent, marginBottom: spacing.sm },
  brandRow: { gap: 8, paddingBottom: spacing.lg },
  brandChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 140,
  },
  brandLogo: { width: 20, height: 20 },
  brandChipText: { fontSize: 13, fontWeight: "600", color: colors.text },
});
