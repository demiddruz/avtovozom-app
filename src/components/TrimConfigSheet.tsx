import FontAwesome from "@expo/vector-icons/FontAwesome";
import React from "react";
import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import { Pressable } from "./HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Car } from "../api/types";
import { Button } from "./ui";
import { colors, radius, spacing } from "../theme/colors";
import { formatFuel, formatTransmission } from "../utils/carSpecs";

type TrimSection = { group: string; items?: Array<{ name: string; value: string }> };

function formatTrimValue(value: string) {
  if (value === "●") {
    return (
      <View style={styles.markYes} accessibilityLabel="В комплектации">
        <Text style={styles.markYesText}>✓</Text>
      </View>
    );
  }
  if (value === "○") {
    return (
      <View style={styles.markOpt}>
        <Text style={styles.markOptText}>Опция</Text>
      </View>
    );
  }
  return <Text style={styles.rowValue}>{value || "—"}</Text>;
}

function buildSummary(car: Car) {
  const parts: string[] = [];
  if (car.year) parts.push(String(car.year));
  if (car.fuel_type) parts.push(formatFuel(car.fuel_type));
  if (car.engine_volume_cc > 0) {
    const liters = car.engine_volume_cc / 1000;
    parts.push(`${Number.isInteger(liters) ? liters : liters.toFixed(1)} л`);
  }
  if (car.horsepower > 0) parts.push(`${car.horsepower} л.с.`);
  if (car.transmission) parts.push(formatTransmission(car.transmission));
  return parts.join(" · ");
}

export function TrimConfigSheet({
  visible,
  car,
  onClose,
  onAsk,
}: {
  visible: boolean;
  car: Car;
  onClose: () => void;
  onAsk?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const trim = car.trim as {
    name_ru?: string;
    sections?: TrimSection[];
    param_sections?: TrimSection[];
  } | null;
  const sections = trim?.sections?.length ? trim.sections : [];
  if (!sections.length) return null;

  const overview = sections.find((s) => s.group === "Основное");
  const configSections = sections.filter((s) => s.group !== "Основное");
  const bodyColor = String(car.body_color_label || "").trim();
  const overviewItems = [
    ...(bodyColor ? [{ name: "Цвет кузова", value: bodyColor }] : []),
    ...((overview?.items || []).filter((item) => String(item?.name || "").trim() !== "Цвет кузова")),
  ];
  const sectionsToShow: TrimSection[] = [
    ...(overviewItems.length ? [{ group: overview?.group || "Основное", items: overviewItems }] : []),
    ...configSections,
  ];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.dismiss} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.md }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={12} style={styles.closeBtn}>
              <FontAwesome name="times" size={20} color={colors.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={styles.title} numberOfLines={2}>{car.title}</Text>
              {buildSummary(car) ? <Text style={styles.summary}>{buildSummary(car)}</Text> : null}
              {trim?.name_ru ? <Text style={styles.trimName}>{trim.name_ru}</Text> : null}
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {sectionsToShow.map((sec, secIdx) => (
              <View key={`${sec.group}-${secIdx}`} style={styles.section}>
                <Text style={styles.sectionTitle}>{sec.group}</Text>
                {(sec.items || []).map((item, itemIdx) => (
                  <View key={`${item.name}-${itemIdx}`} style={styles.row}>
                    <Text style={styles.rowLabel}>{item.name}</Text>
                    <View style={styles.rowValueWrap}>{formatTrimValue(item.value)}</View>
                  </View>
                ))}
              </View>
            ))}
          </ScrollView>

          {onAsk ? (
            <View style={styles.footer}>
              <Button title="Задать вопрос" variant="secondary" onPress={() => { onClose(); onAsk(); }} />
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay },
  dismiss: { flex: 1 },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    maxHeight: "88%",
  },
  handle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginTop: 8,
    marginBottom: 4,
  },
  header: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    paddingTop: spacing.sm,
    alignItems: "flex-start",
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  closeBtn: { padding: 4 },
  title: { fontSize: 17, fontWeight: "800", color: colors.text },
  summary: { fontSize: 13, color: colors.muted, marginTop: 4 },
  trimName: { fontSize: 13, color: colors.accent, marginTop: 4, fontWeight: "600" },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  section: { marginBottom: spacing.lg },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowLabel: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  rowValueWrap: {
    flexShrink: 0,
    maxWidth: "52%",
    alignItems: "flex-end",
    justifyContent: "center",
  },
  rowValue: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    textAlign: "right",
    lineHeight: 20,
  },
  markYes: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.successBg,
    alignItems: "center",
    justifyContent: "center",
  },
  markYesText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.success,
    lineHeight: 14,
  },
  markOpt: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.chip,
  },
  markOptText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.muted,
  },
  footer: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
});
