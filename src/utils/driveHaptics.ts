import * as Haptics from "expo-haptics";
import { AppState, NativeModules, Platform } from "react-native";

type DriveEngine = { play: (seconds: number) => void; stop: () => void };
export function startDriveHaptics(duration: number) {
  if (Platform.OS !== "ios" || AppState.currentState !== "active") return () => {};
  const engine = NativeModules.AVDriveFeedback as DriveEngine | undefined;
  if (engine) {
    engine.play(duration / 1000);
    return () => engine.stop();
  }
  // Expo Go lacks our native module. Give one gentle cue without a JS timer train.
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => undefined);
  return () => {};
}
