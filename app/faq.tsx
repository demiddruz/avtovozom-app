import { InterfaceIcon } from "../src/components/InterfaceIcon";
import { useQuery } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { Pressable } from "../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "../src/api/client";
import type { FaqItem } from "../src/api/types";
import { Screen } from "../src/components/ui";
import { colors, radius, spacing } from "../src/theme/colors";
import {
  FAQ_SECTIONS,
  faqSectionTabLabel,
  normalizeFaqSection,
} from "../src/utils/faqSections";

export default function FaqScreen() {
  const insets = useSafeAreaInsets();
  const query = useQuery({ queryKey: ["faq"], queryFn: () => api.getFaq() });
  const items = query.data ?? [];
  const [section, setSection] = useState("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(FAQ_SECTIONS.map((s) => [s.id, 0]));
    counts.all = items.length;
    for (const item of items) {
      const bucket = normalizeFaqSection(item.section);
      if (counts[bucket] != null) counts[bucket] += 1;
    }
    return counts;
  }, [items]);

  const visibleTabs = useMemo(
    () =>
      FAQ_SECTIONS.filter((s) => {
        if (s.id === "all") return items.length > 0;
        return (sectionCounts[s.id] ?? 0) > 0;
      }),
    [items.length, sectionCounts]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item: FaqItem) => {
      if (section !== "all" && normalizeFaqSection(item.section) !== section) return false;
      if (!q) return true;
      return `${item.question} ${item.answer}`.toLowerCase().includes(q);
    });
  }, [items, section, search]);

  useEffect(() => {
    setSearch("");
    setOpenId(null);
  }, [section]);

  useEffect(() => {
    if (!visibleTabs.some((s) => s.id === section)) setSection("all");
  }, [visibleTabs, section]);

  const isChina = section === "china";

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <InterfaceIcon name="back" size={16} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>FAQ</Text>
        <View style={{ width: 36 }} />
      </View>
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            {isChina ? (
              <View style={styles.chinaHero}>
                <Text style={styles.chinaCrumb}>FAQ · Китай</Text>
                <Text style={styles.chinaTitle}>Доставка авто из Китая</Text>
                <Text style={styles.chinaLead}>
                  Как устроен процесс, какие ставки действуют и что нужно от вас.
                </Text>
                <View style={styles.statsRow}>
                  <View style={styles.stat}>
                    <Text style={styles.statVal}>6–8</Text>
                    <Text style={styles.statLbl}>недель</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statVal}>CNY</Text>
                    <Text style={styles.statLbl}>расчёт</Text>
                  </View>
                  <View style={styles.stat}>
                    <Text style={styles.statVal}>1 200+</Text>
                    <Text style={styles.statLbl}>лотов</Text>
                  </View>
                </View>
              </View>
            ) : (
              <>
                <Text style={styles.title}>Частые вопросы</Text>
                <Text style={styles.lead}>Всё о подборе, доставке, растаможке и оплате</Text>
              </>
            )}

            <View style={styles.tabs} accessibilityRole="tablist">
              {visibleTabs.map((t) => (
                <Pressable
                  key={t.id}
                  style={[styles.tab, section === t.id && styles.tabOn]}
                  onPress={() => setSection(t.id)}
                >
                  <Text style={[styles.tabText, section === t.id && styles.tabTextOn]}>
                    {faqSectionTabLabel(t)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.searchWrap}>
              <TextInput
                style={styles.search}
                placeholder="Поиск по вопросам"
                placeholderTextColor={colors.muted}
                value={search}
                onChangeText={setSearch}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          query.isLoading ? (
            <Text style={styles.empty}>Загрузка…</Text>
          ) : (
            <Text style={styles.empty}>Пока нет вопросов в этом разделе.</Text>
          )
        }
        renderItem={({ item }) => {
          const open = openId === item.id;
          return (
            <View style={[styles.item, open && styles.itemOpen]}>
              <Pressable style={styles.itemHead} onPress={() => setOpenId(open ? null : item.id)}>
                <Text style={styles.question}>{item.question}</Text>
                <Text style={styles.toggle}>{open ? "−" : "+"}</Text>
              </Pressable>
              {open ? <Text style={styles.answer}>{item.answer}</Text> : null}
            </View>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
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
  topTitle: { fontSize: 17, fontWeight: "700", color: colors.headerText },
  list: { padding: spacing.lg, paddingBottom: 40, gap: 8 },
  header: { marginBottom: spacing.md, gap: spacing.md },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  lead: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  chinaHero: {
    backgroundColor: colors.ink,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: 8,
  },
  chinaCrumb: { fontSize: 12, fontWeight: "700", color: colors.accent, letterSpacing: 0.3 },
  chinaTitle: { fontSize: 24, fontWeight: "800", color: colors.textOnDark },
  chinaLead: { fontSize: 14, color: colors.mutedOnDark, lineHeight: 20 },
  statsRow: { flexDirection: "row", gap: 12, marginTop: 8 },
  stat: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: radius.md,
    padding: 10,
    alignItems: "center",
  },
  statVal: { fontSize: 18, fontWeight: "800", color: colors.textOnDark },
  statLbl: { fontSize: 11, color: colors.mutedOnDark, marginTop: 2 },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  tabText: { fontSize: 13, fontWeight: "700", color: colors.text },
  tabTextOn: { color: colors.textOnDark },
  searchWrap: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
  },
  search: { height: 44, fontSize: 15, color: colors.text },
  empty: { textAlign: "center", color: colors.muted, marginTop: 24 },
  item: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
  },
  itemOpen: { borderColor: colors.accentBorder, backgroundColor: colors.surfaceElevated },
  itemHead: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  question: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.text, lineHeight: 21 },
  toggle: { fontSize: 20, fontWeight: "300", color: colors.accent, width: 24, textAlign: "center" },
  answer: { marginTop: 10, fontSize: 14, lineHeight: 21, color: colors.muted },
});
