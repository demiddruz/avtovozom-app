import React from "react";
import { Pressable } from "./HapticPressable";
import { InterfaceIcon } from "./InterfaceIcon";
import { colors } from "../theme/colors";

export function CloseButton({ onPress, light = false }: { onPress: () => void; light?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Закрыть" onPress={onPress} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: light ? "#ffffff24" : colors.bg }}>
    <InterfaceIcon name="close" size={19} color={light ? colors.surface : colors.ink} />
  </Pressable>;
}
