import React from "react";
import { View } from "react-native";
import { AvtovozomIcon, AvtovozomIconName } from "./AvtovozomIcon";
import { colors } from "../theme/colors";

export type NavigationIconName = AvtovozomIconName | "key";
export function NavigationIcon({ name, color = colors.accentCta, size = 26, focused = false, plain = false }: {
  name: NavigationIconName; color?: string; size?: number; focused?: boolean; plain?: boolean;
}) {
  const icon = <AvtovozomIcon name={name === "key" ? "owned-car" : name}
    color={color} size={name === "garage" && !plain ? size + 1 : size}
    variant={focused ? "filled" : "outline"} />;
  if (plain) return icon;
  return <View style={{ width: 48, height: 32, alignItems: "center", justifyContent: "center" }}>{icon}</View>;
}
