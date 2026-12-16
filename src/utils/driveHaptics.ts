import * as Haptics from "expo-haptics";
import { AppState, NativeModules, Platform } from "react-native";

type DriveEngine = { play: (seconds: number) => void; stop: () => void };
export function startDriveHaptics(duration = 1120) {
  if (Platform.OS !== "ios" || AppState.currentState !== "active") return () => {};
  const engine = NativeModules.AVDriveFeedback as DriveEngine | undefined;
  if (engine) {
    engine.play(duration / 1000);
    return () => engine.stop();
  }
  // Expo Go or an older native binary. Never queue late impacts behind a busy JS thread.
  const started = Date.now();
  const beats = [
    [0.04, Haptics.ImpactFeedbackStyle.Heavy],
    [0.20, Haptics.ImpactFeedbackStyle.Medium],
    [0.43, Haptics.ImpactFeedbackStyle.Light],
    [0.72, Haptics.ImpactFeedbackStyle.Soft],
  ] as const;
  const timers = beats.map(([fraction, style]) => {
    const delay = duration * fraction;
    return setTimeout(() => {
      if (AppState.currentState === "active" && Date.now() - started < delay + 85) {
        void Haptics.impactAsync(style).catch(() => undefined);
      }
    }, delay);
  });
  const cancel = () => timers.forEach(clearTimeout);
  const sub = AppState.addEventListener("change", state => { if (state !== "active") cancel(); });
  return () => { cancel(); sub.remove(); };
}
