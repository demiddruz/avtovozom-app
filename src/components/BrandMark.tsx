import React from "react";
import { OriginalBrandMark } from "./OriginalBrandMark";
import { colors } from "../theme/colors";

/** The official site artwork with the original brand ink. */
export function BrandMark({ size = 40, light = false }: { size?: number; light?: boolean }) {
  return <OriginalBrandMark size={size} color={light ? colors.textOnDark : colors.ink}/>;
}
