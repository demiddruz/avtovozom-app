import { brandOption, modelOption } from "./CatalogArtwork";
import React, { useState } from "react";
import { Modal, Text, View } from "react-native";
import { InterfaceIcon } from "./InterfaceIcon";
import { CatalogChoice, useCatalogTree } from "./CatalogChoice";
import { Pressable } from "./HapticPressable";
import { Input } from "./ui";
import { colors } from "../theme/colors";
export function GarageCatalogFields({ brand, model, onChange, disabled }: { brand: string; model: string; onChange: (brand: string, model: string) => void; disabled: boolean }) {
  const tree = useCatalogTree();
  const [picker, setPicker] = useState<"brand" | "model" | null>(null), [manual, setManual] = useState(false);
  const brands = tree.data ?? [], selected = brands.find(b => b.name === brand), models = selected?.models ?? [];
  const field = (title: string, value: string, action: () => void, unavailable = false) => <View style={{ gap: 8 }}><Text style={{ color: colors.muted, fontSize: 13 }}>{title}</Text><Pressable disabled={disabled || unavailable} onPress={action} style={{ minHeight: 56, paddingHorizontal: 16, borderRadius: 14, backgroundColor: "white", borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", opacity: unavailable ? .5 : 1 }}><Text style={{ flex: 1, fontSize: 16, color: value ? colors.ink : colors.muted }}>{value || `Выберите ${title === "Марка" ? "марку" : "модель"}`}</Text><InterfaceIcon name="chevron-down" size={18} color={colors.muted}/></Pressable></View>;
  return <View style={{ gap: 12 }}>{manual ? <><Input accessibilityLabel="Марка" value={brand} onChangeText={v => onChange(v, "")} placeholder="Марка" editable={!disabled}/><Input accessibilityLabel="Модель" value={model} onChangeText={v => onChange(brand, v)} placeholder="Модель" editable={!disabled}/></> : <>{field("Марка", brand, () => setPicker("brand"))}{field("Модель", model, () => setPicker("model"), !selected)}</>}
    <Pressable disabled={disabled} onPress={() => setManual(!manual)} style={{ minHeight: 44, justifyContent: "center" }}><Text style={{ color: colors.accentCta, fontSize: 13 }}>{manual ? "Выбрать из каталога" : "Моей машины нет в списке"}</Text></Pressable>
    <Modal visible={Boolean(picker)} transparent animationType="slide" onRequestClose={() => setPicker(null)}><View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#0f172a70" }}><View style={{ height: "88%", backgroundColor: "white", borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 20, paddingBottom: 0 }}><CatalogChoice key={picker} title={picker === "brand" ? "Марка" : "Модель"} allowAny={false} loading={tree.isLoading} error={tree.isError} retry={() => tree.refetch()} options={picker === "brand" ? brands.map(b => ({ ...brandOption(b), count: undefined })) : models.map(m => modelOption(m, selected))} value={picker === "brand" ? selected?.id ?? null : models.find(m => m.name === model)?.id ?? null} onClose={() => setPicker(null)} onSelect={id => { if (picker === "brand") onChange(brands.find(b => b.id === id)?.name ?? "", ""); else onChange(brand, models.find(m => m.id === id)?.name ?? ""); }}/></View></View></Modal>
  </View>;
}
