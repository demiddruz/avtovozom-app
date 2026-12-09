import { CatalogChoice, useModelPhotos } from "./CatalogChoice";
import { CloseButton } from "./CloseButton";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { useQuery } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";
import { Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View } from "react-native";
import { Pressable } from "./HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { api } from "../api/client";
import type { CatalogFilters } from "../api/types";
import {
  EMPTY_CATALOG_FILTERS,
  FUEL_TYPE_OPTIONS,
  HP_TO_OPTIONS,
  MILEAGE_TO_OPTIONS,
  RUB_TO_PRESETS,
  SORT_OPTIONS,
  TRANSMISSION_OPTIONS,
  YEAR_FROM_OPTIONS,
} from "../utils/catalogFilters";
import { DualPriceSlider } from "./DualPriceSlider";
import { Button, Input } from "./ui";
import { colors, radius, spacing } from "../theme/colors";

function ChipRow({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: string | number; label: string }>;
  value: string | number | null;
  onChange: (v: string | number | null) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((opt) => {
        const on = value === opt.value;
        return (
          <Pressable
            key={String(opt.value)}
            style={[styles.chip, on && styles.chipActive]}
            onPress={() => onChange(on ? null : opt.value)}
          >
            <Text style={[styles.chipText, on && styles.chipTextActive]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function SelectField({
  label,
  placeholder,
  valueLabel,
  disabled,
  onPress,
}: {
  label: string;
  placeholder: string;
  valueLabel: string | null;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <View style={styles.selectField}>
      <Text style={styles.selectLabel}>{label}</Text>
      <Pressable
        style={[styles.selectBtn, disabled && styles.selectBtnDisabled]}
        onPress={onPress}
        disabled={disabled}
      >
        <Text
          style={[styles.selectValue, !valueLabel && styles.selectPlaceholder]}
          numberOfLines={1}
        >
          {valueLabel || placeholder}
        </Text>
        <FontAwesome name="chevron-down" size={12} color={colors.muted} />
      </Pressable>
    </View>
  );
}

export function FilterSheet({
  visible,
  filters,
  onChange,
  onClose,
  onApply,
}: {
  visible: boolean;
  filters: CatalogFilters;
  onChange: (f: CatalogFilters) => void;
  onApply: () => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [brandPicker, setBrandPicker] = useState(false);
  const [modelPicker, setModelPicker] = useState(false);
  const [generationPicker, setGenerationPicker] = useState(false);

  const treeQuery = useQuery({
    queryKey: ["catalog-tree"],
    queryFn: () => api.getCatalogTree(),
    enabled: visible,
  });

  const brands = useMemo(() => {
    const list = treeQuery.data ?? [];
    return [...list]
      .filter((b) => b.listings_count > 0)
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  }, [treeQuery.data]);

  const selectedBrand = brands.find((b) => b.id === filters.brandId) ?? null;
  const models = useMemo(() => {
    const list = selectedBrand?.models ?? [];
    return [...list]
      .filter((m) => m.listings_count > 0)
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  }, [selectedBrand]);

  const selectedModel = models.find((m) => m.id === filters.modelId) ?? null;
  const generations = useMemo(() => {
    const list = selectedModel?.generations ?? [];
    return [...list]
      .filter((g) => g.listings_count > 0)
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  }, [selectedModel]);
  const selectedGeneration = generations.find((g) => g.id === filters.generationId) ?? null;

  const modelPhotos = useModelPhotos(filters.brandId, visible);
  const closePicker = () => { setBrandPicker(false); setModelPicker(false); setGenerationPicker(false); };
  const selecting = brandPicker || modelPicker || generationPicker;
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={selecting ? closePicker : onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }, selecting && { height: "88%" }]}>
          {selecting ? <CatalogChoice key={brandPicker ? "brand" : modelPicker ? "model" : "generation"}
            title={brandPicker ? "Марка" : modelPicker ? "Модель" : "Поколение"}
            options={brandPicker ? brands.map(b => ({ value: b.id, label: b.name, count: b.listings_count, image: b.logo_storage_url })) : modelPicker ? models.map(m => ({ value: m.id, label: m.name, count: m.listings_count, image: modelPhotos[m.id], photo: true })) : generations.map(g => ({ value: g.id, label: g.name, count: g.listings_count }))}
            value={brandPicker ? filters.brandId : modelPicker ? filters.modelId : filters.generationId}
            onSelect={id => onChange(brandPicker ? { ...filters, brandId: id, modelId: null, generationId: null } : modelPicker ? { ...filters, modelId: id, generationId: null } : { ...filters, generationId: id })}
            onClose={closePicker} loading={treeQuery.isLoading} error={treeQuery.isError} retry={() => treeQuery.refetch()}/>
            : <>

          <View style={styles.header}>
            <View style={{ width: 82 }}><CloseButton onPress={onClose}/></View>
            <Text style={[styles.title, { flex: 1, textAlign: "center" }]}>Параметры</Text>
            <Pressable onPress={() => onChange(EMPTY_CATALOG_FILTERS)} style={{ width: 82, minHeight: 54, alignItems: "flex-end", justifyContent: "center" }}>
              <Text style={styles.reset}>Сбросить</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <Text style={styles.groupTitle}>Марка и модель</Text>
            <View style={styles.group}>
              <SelectField
                label="Марка"
                placeholder="Любая"
                valueLabel={selectedBrand?.name ?? null}
                onPress={() => setBrandPicker(true)}
              />
              <SelectField
                label="Модель"
                placeholder={filters.brandId ? "Любая" : "Сначала марка"}
                valueLabel={selectedModel?.name ?? null}
                disabled={!filters.brandId}
                onPress={() => setModelPicker(true)}
              />
              {generations.length > 0 ? (
                <SelectField
                  label="Поколение"
                  placeholder={filters.modelId ? "Любое" : "Сначала модель"}
                  valueLabel={selectedGeneration?.name ?? null}
                  disabled={!filters.modelId}
                  onPress={() => setGenerationPicker(true)}
                />
              ) : null}
            </View>

            <Text style={styles.groupTitle}>Цена под ключ, ₽</Text>
            <View style={styles.group}>
              <View style={styles.priceInputs}>
                <Input
                  placeholder="От"
                  keyboardType="number-pad"
                  value={filters.rubFrom ? filters.rubFrom.toLocaleString("ru-RU") : ""}
                  onChangeText={(v) =>
                    onChange({ ...filters, rubFrom: v ? Number(v.replace(/\D/g, "")) : null })
                  }
                  style={styles.priceField}
                />
                <Input
                  placeholder="До"
                  keyboardType="number-pad"
                  value={filters.rubTo ? filters.rubTo.toLocaleString("ru-RU") : ""}
                  onChangeText={(v) =>
                    onChange({ ...filters, rubTo: v ? Number(v.replace(/\D/g, "")) : null })
                  }
                  style={styles.priceField}
                />
              </View>
              <View style={styles.sliderPad}>
                <DualPriceSlider
                  from={filters.rubFrom}
                  to={filters.rubTo}
                  onChange={({ from, to }) => onChange({ ...filters, rubFrom: from, rubTo: to })}
                />
              </View>
              <ChipRow
                options={RUB_TO_PRESETS}
                value={filters.rubTo}
                onChange={(v) =>
                  onChange({ ...filters, rubTo: typeof v === "number" ? v : null, rubFrom: null })
                }
              />
            </View>

            <Text style={styles.groupTitle}>Год</Text>
            <View style={styles.group}>
              <View style={styles.priceInputs}>
                <Input
                  placeholder="От"
                  keyboardType="number-pad"
                  value={filters.yearFrom ? String(filters.yearFrom) : ""}
                  onChangeText={(v) => {
                    const digits = v.replace(/\D/g, "").slice(0, 4);
                    onChange({ ...filters, yearFrom: digits ? Number(digits) : null });
                  }}
                  style={styles.priceField}
                />
                <Input
                  placeholder="До"
                  keyboardType="number-pad"
                  value={filters.yearTo ? String(filters.yearTo) : ""}
                  onChangeText={(v) => {
                    const digits = v.replace(/\D/g, "").slice(0, 4);
                    onChange({ ...filters, yearTo: digits ? Number(digits) : null });
                  }}
                  style={styles.priceField}
                />
              </View>
              <ChipRow
                options={YEAR_FROM_OPTIONS.slice(0, 10)}
                value={filters.yearFrom}
                onChange={(v) => onChange({ ...filters, yearFrom: typeof v === "number" ? v : null })}
              />
            </View>

            <Text style={styles.groupTitle}>Мощность, л.с.</Text>
            <ChipRow
              options={HP_TO_OPTIONS}
              value={filters.hpTo}
              onChange={(v) => onChange({ ...filters, hpTo: typeof v === "number" ? v : null })}
            />

            <Text style={styles.groupTitle}>Тип топлива</Text>
            <ChipRow
              options={FUEL_TYPE_OPTIONS}
              value={filters.fuelType}
              onChange={(v) => onChange({ ...filters, fuelType: typeof v === "string" ? v : null })}
            />

            <Text style={styles.groupTitle}>Пробег</Text>
            <ChipRow
              options={MILEAGE_TO_OPTIONS}
              value={filters.mileageTo}
              onChange={(v) => onChange({ ...filters, mileageTo: typeof v === "number" ? v : null })}
            />

            <Text style={styles.groupTitle}>Коробка</Text>
            <ChipRow
              options={TRANSMISSION_OPTIONS}
              value={filters.transmission}
              onChange={(v) => onChange({ ...filters, transmission: typeof v === "string" ? v : null })}
            />

            <Text style={styles.groupTitle}>Сортировка</Text>
            <View style={styles.chips}>
              {SORT_OPTIONS.map((s) => (
                <Pressable
                  key={s.value}
                  style={[styles.chip, filters.sort === s.value && styles.chipActive]}
                  onPress={() => onChange({ ...filters, sort: s.value })}
                >
                  <Text style={[styles.chipText, filters.sort === s.value && styles.chipTextActive]}>
                    {s.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <Button title="Показать объявления" onPress={onApply} />
          </>}
        </View>
      </View>

    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,42,0.55)" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    maxHeight: "92%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  title: { fontSize: 18, fontWeight: "700", color: colors.text },
  reset: { fontSize: 14, color: colors.muted, fontWeight: "600" },
  content: { paddingBottom: spacing.lg },
  groupTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.sm,
    marginTop: spacing.sm,
  },
  group: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: 10,
  },
  selectField: { gap: 6 },
  selectLabel: { fontSize: 12, fontWeight: "700", color: colors.muted },
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    minHeight: 54,
  },
  selectBtnDisabled: { opacity: 0.5 },
  selectValue: { flex: 1, fontSize: 15, fontWeight: "600", color: colors.text },
  selectPlaceholder: { color: colors.muted, fontWeight: "500" },
  priceInputs: { flexDirection: "row", gap: 8 },
  priceField: {
    flex: 1,
    minWidth: 0,
    width: 0,
    minHeight: 56,
    fontSize: 17,
    borderRadius: 14,
    marginBottom: 0,
    backgroundColor: colors.surface,
  },
  sliderPad: { marginTop: 4 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
  chipText: { fontSize: 13, color: colors.text, fontWeight: "600" },
  chipTextActive: { color: colors.accentCta },
  pickerBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,42,0.45)" },
  pickerSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    maxHeight: "75%",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  pickerTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  pickerSearch: {
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    marginBottom: spacing.sm,
    color: colors.text,
    backgroundColor: colors.surfaceElevated,
  },
  pickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pickerRowText: { fontSize: 15, color: colors.text, fontWeight: "600" },
  pickerRowOn: { color: colors.accent },
});
