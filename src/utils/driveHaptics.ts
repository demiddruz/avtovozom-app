import * as Haptics from "expo-haptics";
import { AppState, Platform } from "react-native";

/** The beats slow down and soften with the truck. Timers never survive a background transition. */
export function startDriveHaptics() {
  if (Platform.OS !== "ios" || AppState.currentState !== "active") return () => {};
  const beats: [number, Haptics.ImpactFeedbackStyle][] = [
    [70, Haptics.ImpactFeedbackStyle.Heavy],
    [300, Haptics.ImpactFeedbackStyle.Medium],
    [590, Haptics.ImpactFeedbackStyle.Light],
    [1030, Haptics.ImpactFeedbackStyle.Soft],
  ];
  const timers = beats.map(([delay, style]) => setTimeout(() => {
    if (AppState.currentState === "active") void Haptics.impactAsync(style).catch(() => undefined);
  }, delay));
  const cancel = () => timers.forEach(clearTimeout);
  const subscription = AppState.addEventListener("change", state => { if (state !== "active") cancel(); });
  return () => { cancel(); subscription.remove(); };
}
