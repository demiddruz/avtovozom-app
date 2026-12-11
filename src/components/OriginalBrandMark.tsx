import React from "react";
import { Image, View } from "react-native";
import { colors } from "../theme/colors";

/** Official site artwork, clipped to the mark bounds. The source's faint left edge stays outside the viewport. */
export function OriginalBrandMark({ size = 40, color = colors.ink, onReady }: { size?: number; color?: string; onReady?: () => void }) {
  const scale = size / 680;
  return <View accessible={false} style={{ width: size, height: size * 573 / 680, overflow: "hidden" }}>
    <Image source={require("../../assets/images/logo.png")} resizeMode="contain" onLoadEnd={onReady} style={{ position: "absolute", width: 1024 * scale, height: 1024 * scale, left: -188 * scale, top: -201 * scale, tintColor: color }}/>
  </View>;
}
