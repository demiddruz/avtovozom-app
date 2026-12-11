import { BrandMark } from "./BrandMark";
import { OriginalBrandMark } from "./OriginalBrandMark";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, radius } from "../theme/colors";

type Props = {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  dark?: boolean;
  original?: boolean;
};

export function AppLogo({ size = "md", showTagline = false, dark = false, original = true }: Props) {
  const logoSize = size === "lg" ? 48 : size === "sm" ? 28 : 36;
  const titleSize = size === "lg" ? 24 : size === "sm" ? 17 : 20;
  const textColor = dark ? colors.textOnDark : colors.text;
  const subColor = dark ? colors.mutedOnDark : colors.muted;

  return (
    <View style={styles.wrap}>
      {original ? <OriginalBrandMark size={logoSize} color={dark ? colors.textOnDark : colors.ink}/> : <BrandMark size={logoSize} light={dark} />}
      <View>
        <Text style={[styles.title, { fontSize: titleSize, color: textColor }]}>avtovozom</Text>
        {showTagline ? (
          <Text style={[styles.tagline, { color: subColor }]}>Авто из Китая</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontFamily: "Manrope_800ExtraBold", letterSpacing: -0.6 },
  tagline: { fontSize: 12, marginTop: 2 },
});
