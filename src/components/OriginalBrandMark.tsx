import React from "react";
import { Image, View } from "react-native";

/** Official site artwork, clipped to the mark bounds. The source's faint left edge stays outside the viewport. */
export function OriginalBrandMark({ size = 40, color = "#123d62" }: { size?: number; color?: string }) {
  const scale = size / 680;
  return <View accessible={false} style={{ width: size, height: size * 573 / 680, overflow: "hidden" }}>
    <Image source={require("../../assets/images/logo.png")} resizeMode="contain" style={{ position: "absolute", width: 1024 * scale, height: 1024 * scale, left: -188 * scale, top: -201 * scale, tintColor: color }}/>
  </View>;
}
