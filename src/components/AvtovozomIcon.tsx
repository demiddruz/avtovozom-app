import React from "react";
import type { SvgProps } from "react-native-svg";
import { InterfaceIcon, InterfaceIconName } from "./InterfaceIcon";
import { colors } from "../theme/colors";

export type AvtovozomIconName = "garage" | "order-car" | "owned-car" | "chat" | "catalog" | "favorites" | "profile";
export type AvtovozomIconProps = Omit<SvgProps, "name" | "width" | "height" | "viewBox" | "color" | "children"> & {
  name: AvtovozomIconName;
  size?: number;
  color?: string;
  variant?: "outline" | "filled";
};
const selected: Record<AvtovozomIconName, InterfaceIconName> = {
  garage: "garageFill", chat: "chatFill", catalog: "catalogFill", favorites: "favoritesFill",
  profile: "profileFill", "order-car": "order-car", "owned-car": "owned-car",
};

export function AvtovozomIcon({ name, size, color = colors.accent, variant = "outline", ...props }: AvtovozomIconProps) {
  const extent = size ?? (name === "order-car" || name === "owned-car" ? 40 : 26);
  return <InterfaceIcon name={variant === "filled" ? selected[name] : name} color={color} size={extent} {...props} />;
}
