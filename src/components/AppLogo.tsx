import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors } from "../theme/colors";
import { OriginalBrandMark } from "./OriginalBrandMark";
import { SiteWordmark } from "./SiteWordmark";

type Props = { size?: "sm" | "md" | "lg"; showTagline?: boolean; dark?: boolean };

export function AppLogo({ size = "md", showTagline = false, dark = false }: Props) {
  const em = size === "lg" ? 24 : size === "sm" ? 18 : 20;
  const color = dark ? colors.textOnDark : colors.ink;
  // The site's 34px mark has transparent side margins. Account for them
  // in spacing, rather than using them to reduce the tappable area.
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={showTagline ? "avtovozom. Авто из Китая" : "avtovozom"}
      style={[s.row, { gap: em * 0.58 }]}>
      <OriginalBrandMark size={em * 1.18} color={dark ? colors.textOnDark : colors.accentHover} />
      <View>
        <SiteWordmark width={em * 5.037} color={color} />
        {showTagline && <Text style={[s.tag, { color: dark ? colors.mutedOnDark : colors.muted }]}>Авто из Китая</Text>}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", flexShrink: 0, minHeight: 30 },
  tag: { fontSize: 12, marginTop: 5 },
});
