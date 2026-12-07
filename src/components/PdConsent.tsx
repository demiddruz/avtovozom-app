import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "../theme/colors";
import { go } from "../utils/nav";

export function PdConsent({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <Pressable style={styles.row} onPress={() => onChange(!checked)} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked ? <Text style={styles.tick}>✓</Text> : null}
      </View>
      <Text style={styles.text}>
        Я соглашаюсь с{" "}
        <Text style={styles.link} onPress={() => go("/privacy")}>
          политикой обработки персональных данных
        </Text>{" "}
        и{" "}
        <Text style={styles.link} onPress={() => go("/terms")}>
          пользовательским соглашением
        </Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginVertical: spacing.sm },
  box: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  tick: { color: "#fff", fontSize: 13, fontWeight: "800", lineHeight: 16 },
  text: { flex: 1, fontSize: 13, lineHeight: 18, color: colors.text },
  link: { color: colors.accent, fontWeight: "700", textDecorationLine: "underline" },
});
