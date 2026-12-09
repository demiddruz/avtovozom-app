import React from "react";
import { View } from "react-native";
import { AvtovozomIcon, AvtovozomIconName } from "./AvtovozomIcon";
import { colors } from "../theme/colors";
export type NavigationIconName = AvtovozomIconName | "key";
export function NavigationIcon({ name, color = colors.accentCta, size = 25, focused = false, plain = false }: {
  name: NavigationIconName; color?: string; size?: number; focused?: boolean; plain?: boolean;
}) {
  return <View style={plain ? undefined : { width: 48, height: 34, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: focused ? colors.accentSoft : "transparent" }}>
    <AvtovozomIcon name={name === "key" ? "owned-car" : name} color={color} size={size} variant={focused ? "duotone" : "outline"}/>
  </View>;
}
