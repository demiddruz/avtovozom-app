import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Pressable } from "./HapticPressable";

import { colors, radius } from "../theme/colors";

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  columns,
}: {
  label?: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  columns?: number;
}) {
  const cols = columns ?? options.length;
  return (
    <View style={styles.wrap}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.row, { flexWrap: cols > 2 ? "wrap" : "nowrap" }]}>
        {options.map((opt) => {
          const on = value === opt.value;
          return (
            <Pressable
              key={opt.value}
              style={[
                styles.btn,
                cols <= 2 && styles.btnHalf,
                cols > 2 && styles.btnFlex,
                on && styles.btnOn,
              ]}
              onPress={() => onChange(opt.value)}
            >
              <Text style={[styles.btnText, on && styles.btnTextOn]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  label: { fontSize: 13, fontWeight: "600", color: colors.muted, marginBottom: 8 },
  row: { flexDirection: "row", gap: 8 },
  btn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  btnHalf: { flex: 1 },
  btnFlex: { minWidth: "22%" },
  btnOn: { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder },
  btnText: { fontSize: 13, fontWeight: "700", color: colors.text },
  btnTextOn: { color: colors.accentCta },
});
