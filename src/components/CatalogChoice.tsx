import React, { useMemo, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { mediaSrc } from "../utils/format";
import { colors } from "../theme/colors";
import { Pressable } from "./HapticPressable";
import { CloseButton } from "./CloseButton";
import { NavigationIcon } from "./NavigationIcon";
export type CatalogOption = { value: number; label: string; image?: string | null; count?: number; photo?: boolean };
export function useCatalogTree(enabled = true) { return useQuery({ queryKey: ["catalog-tree"], queryFn: api.getCatalogTree, enabled, staleTime: 300_000 }); }
export function useModelPhotos(brandId: number | null, enabled: boolean) {
  const query = useQuery({ queryKey: ["model-photos", brandId], enabled: enabled && Boolean(brandId), staleTime: 300_000, queryFn: () => api.getCars(new URLSearchParams({ brand_id: String(brandId), limit: "100", photo_limit: "1" })) });
  return useMemo(() => { const map: Record<number, string> = {}; for (const car of query.data?.items ?? []) { if (car.photos?.[0] && !map[car.model_id]) map[car.model_id] = car.photos[0].storage_url; } return map; }, [query.data]);
}
export function CatalogChoice({ title, options, value, onSelect, onClose, loading, error, retry, allowAny = true }: {
  title: string; options: CatalogOption[]; value: number | null; onSelect: (id: number | null) => void; onClose: () => void; loading?: boolean; error?: boolean; retry?: () => void; allowAny?: boolean;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => options.filter(o => o.label.toLowerCase().includes(q.trim().toLowerCase())), [q, options]);
  const choose = (id: number | null) => { onSelect(id); onClose(); };
  return <View style={s.panel}><View style={s.header}><View style={{ width: 44 }}/><Text style={s.title}>{title}</Text><CloseButton onPress={onClose}/></View>
    <TextInput accessibilityLabel={`Поиск: ${title}`} style={s.search} placeholder="Найти в списке" placeholderTextColor={colors.muted} value={q} onChangeText={setQ} autoCorrect={false}/>
    {loading ? <ActivityIndicator style={{ padding: 24 }} color={colors.accentCta}/> : error ? <Pressable onPress={retry} style={s.row}><Text style={s.text}>Не удалось загрузить. Повторить</Text></Pressable> : null}
    <FlatList data={filtered} keyboardShouldPersistTaps="handled" keyExtractor={o => String(o.value)} contentContainerStyle={{ paddingBottom: 20 }}
      ListHeaderComponent={allowAny ? <Pressable style={[s.row, value === null && s.selected]} onPress={() => choose(null)}><Text style={s.text}>Любая</Text>{value === null && <Text style={s.check}>✓</Text>}</Pressable> : null}
      ListEmptyComponent={!loading && !error ? <Text style={s.empty}>Пока нет подходящих вариантов</Text> : null}
      renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityState={{ selected: value === item.value }} style={[s.row, value === item.value && s.selected]} onPress={() => choose(item.value)}>
        {item.image ? <Image source={{ uri: mediaSrc(item.image) }} contentFit={item.photo ? "cover" : "contain"} style={[s.image, item.photo && { width: 84, height: 56 }]}/> : <View style={s.image}><NavigationIcon name="garage" size={24} plain color={colors.muted}/></View>}
        <View style={{ flex: 1 }}><Text style={s.text}>{item.label}</Text>{item.count != null && <Text style={s.count}>{item.count} в каталоге</Text>}</View>
        {value === item.value && <Text style={s.check}>✓</Text>}
      </Pressable>}/>
  </View>;
}
const s = StyleSheet.create({ panel: { flex: 1, minHeight: 300 }, header: { height: 58, flexDirection: "row", alignItems: "center", gap: 8 }, title: { flex: 1, textAlign: "center", fontFamily: "Manrope_700Bold", fontSize: 18, color: colors.ink }, search: { minHeight: 52, backgroundColor: colors.bg, borderRadius: 14, paddingHorizontal: 16, fontSize: 16, marginVertical: 12, color: colors.ink }, row: { minHeight: 72, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 5 }, selected: { backgroundColor: colors.accentSoft }, text: { fontFamily: "Manrope_700Bold", fontSize: 16, color: colors.ink }, count: { color: colors.muted, fontSize: 12, marginTop: 4 }, check: { color: colors.accentCta, fontSize: 20 }, image: { width: 44, height: 44, borderRadius: 10, backgroundColor: "#f1f5f9", alignItems: "center", justifyContent: "center" }, empty: { textAlign: "center", color: colors.muted, padding: 24 } });
