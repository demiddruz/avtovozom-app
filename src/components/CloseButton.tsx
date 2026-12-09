import React from "react";
import Svg, { Path } from "react-native-svg";
import { Pressable } from "./HapticPressable";
export function CloseButton({ onPress, light = false }: { onPress: () => void; light?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Закрыть" onPress={onPress} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: light ? "#ffffff24" : "#f1f5f9" }}>
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none"><Path d="m6 6 12 12M18 6 6 18" stroke={light ? "white" : "#0f172a"} strokeWidth={1.6} strokeLinecap="round" /></Svg>
  </Pressable>;
}
