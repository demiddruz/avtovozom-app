import React, { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { CatalogArtwork } from "./CatalogArtwork";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { InterfaceIcon } from "./InterfaceIcon";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme/colors";
import { Pressable } from "./HapticPressable";
import { CloseButton } from "./CloseButton";

export type CatalogOption = { value: number; label: string; image?: string | null; count?: number; brandId?: number; brandSlug?: string; modelSlug?: string };
export function useCatalogTree(enabled = true) { return useQuery({ queryKey: ["catalog-tree"], queryFn: api.getCatalogTree, enabled, staleTime: 300_000 }); }
export function CatalogChoice({ title, options, value, onSelect, onClose, loading, error, retry, allowAny = true }: {
  title: string; options: CatalogOption[]; value: number | null; onSelect: (id: number | null) => void; onClose: () => void; loading?: boolean; error?: boolean; retry?: () => void; allowAny?: boolean;
}) {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const filtered = useMemo(() => options.filter(o => o.label.toLowerCase().includes(q.trim().toLowerCase())), [q, options]);
  const choose = (id: number | null) => { onSelect(id); onClose(); };
  return <View style={s.panel}><View style={s.header}><View style={{ width: 44 }}/><Text style={s.title}>{title}</Text><CloseButton onPress={onClose}/></View>
    <TextInput accessibilityLabel={`Поиск: ${title}`} style={s.search} placeholder="Найти в списке" placeholderTextColor={colors.muted} value={q} onChangeText={setQ} autoCorrect={false}/>
    {loading ? <ActivityIndicator style={{ padding: 24 }} color={colors.accentCta}/> : error ? <Pressable onPress={retry} style={s.row}><Text style={s.text}>Не удалось загрузить. Повторить</Text></Pressable> : null}
    <FlatList data={filtered} keyboardShouldPersistTaps="handled" keyExtractor={o => String(o.value)} style={{ flex: 1 }} automaticallyAdjustKeyboardInsets keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: Math.max(22, insets.bottom + 14) }} scrollIndicatorInsets={{ bottom: insets.bottom }}
      ListHeaderComponent={allowAny && !q.trim() ? <Pressable style={[s.row, value === null && s.selected]} onPress={() => choose(null)}><View style={{flex:1}}><Text style={s.text}>Любая</Text></View>{value === null && <InterfaceIcon name="check-circle" color="#0369a1" size={24}/>}</Pressable> : null}
      ListEmptyComponent={!loading && !error ? <Text style={s.empty}>Пока нет подходящих вариантов</Text> : null}
      renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityState={{ selected: value === item.value }} style={[s.row, value === item.value && s.selected]} onPress={() => choose(item.value)}>
        <CatalogArtwork item={item}/>
        <View style={{ flex: 1 }}><Text style={s.text}>{item.label}</Text>{item.count != null && <Text style={s.count}>{item.count} в каталоге</Text>}</View>
        {value === item.value && <InterfaceIcon name="check-circle" color="#0369a1" size={24}/>}
      </Pressable>}/>
  </View>;
}
const s = StyleSheet.create({ panel: { flex: 1, minHeight: 0 }, header: { height: 58, flexDirection: "row", alignItems: "center", gap: 8 }, title: { flex: 1, textAlign: "center", fontFamily: "Manrope_700Bold", fontSize: 18, color: colors.ink }, search: { minHeight: 48, backgroundColor: colors.bg, borderRadius: 14, paddingHorizontal: 16, fontSize: 16, marginTop: 6, marginBottom: 12, color: colors.ink }, row: { minHeight: 68, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 3 }, selected: { backgroundColor: colors.accentSoft }, text: { fontFamily: "Manrope_700Bold", fontSize: 16, color: colors.ink }, count: { color: colors.muted, fontSize: 12, marginTop: 4 }, empty: { textAlign: "center", color: colors.muted, padding: 24 } });
