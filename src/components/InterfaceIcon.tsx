import React from "react";
import Svg, { Path, SvgProps } from "react-native-svg";
import { colors } from "../theme/colors";
import { iconPaths } from "./iconPaths";

export type InterfaceIconName = keyof typeof iconPaths;
type Props = Omit<SvgProps, "name" | "width" | "height" | "color" | "children"> & {
  name: InterfaceIconName;
  size?: number;
  color?: string;
};

// The small optical correction keeps thin details legible on 2x displays.
export function InterfaceIcon({ name, size = 24, color = colors.accentCta, ...props }: Props) {
  const weight = name.endsWith("Fill") ? 0 : size <= 18 ? 5 : 3;
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256" accessible={false} {...props}>
      <Path d={iconPaths[name]} fill={color} stroke={color} strokeWidth={weight} strokeLinejoin="round" />
    </Svg>
  );
}
