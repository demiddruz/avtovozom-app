import * as Haptics from "expo-haptics";
import { AppState, Platform } from "react-native";
let last = 0;
export function feedback(kind: "selection" | "soft" | "success" | "error" = "selection") {
  if (Platform.OS === "web" || AppState.currentState !== "active" || Date.now() - last < 70) return;
  last = Date.now();
  const action = kind === "soft" ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft)
    : kind === "success" || kind === "error" ? Haptics.notificationAsync(kind === "success" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error)
    : Haptics.selectionAsync();
  // System settings or simulator can make haptics unavailable.
  void action.catch(() => undefined);
}
