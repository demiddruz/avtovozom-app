import { InterfaceIcon } from "./InterfaceIcon";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../theme/colors";

export function SpecGrid({ tiles }: { tiles: Array<{ key: string; icon: React.ComponentProps<typeof InterfaceIcon>["name"]; value: string; label: string }> }) {
  return (
    <View style={styles.grid}>
      {tiles.map((t) => (
        <View key={t.key} style={styles.tile}>
          <InterfaceIcon name={t.icon} size={18} color={colors.accent} style={styles.icon} />
          <Text style={styles.value}>{t.value}</Text>
          <Text style={styles.label} numberOfLines={2}>
            {t.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tile: {
    width: "47%",
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    padding: 12,
    minHeight: 92,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  icon: { marginBottom: 10 },
  value: { fontSize: 15, fontWeight: "800", color: colors.text },
  label: { fontSize: 12, color: colors.muted, marginTop: 4, lineHeight: 16 },
});
