import React, { forwardRef } from "react";
import { Pressable as NativePressable, PressableProps, View } from "react-native";
import { feedback } from "../utils/haptics";
export const Pressable = forwardRef<View, PressableProps>(function HapticPressable({ onPress, ...props }, ref) {
  return <NativePressable {...props} ref={ref} onPress={onPress ? event => { feedback(); onPress(event); } : undefined} />;
});
