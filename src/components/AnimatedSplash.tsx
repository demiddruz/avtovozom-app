import React, { useEffect, useState } from "react";
import { AppState, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing, ReduceMotion, runOnJS, useAnimatedStyle, useReducedMotion,
  useSharedValue, withDelay, withTiming, cancelAnimation,
} from "react-native-reanimated";
import { colors } from "../theme/colors";
import { OriginalBrandMark } from "./OriginalBrandMark";
import { SiteWordmark } from "./SiteWordmark";
import { startDriveHaptics } from "../utils/driveHaptics";

const TRAVEL = 1120;

export function AnimatedSplash({ ready, onFinish }: { ready: boolean; onFinish: () => void }) {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [artworkReady, setArtworkReady] = useState(false);
  const [active, setActive] = useState(AppState.currentState === "active");
  const progress = useSharedValue(reduced ? 1 : 0);
  const word = useSharedValue(reduced ? 1 : 0);
  const opacity = useSharedValue(1);
  const markWidth = Math.min(126, width * 0.29, height * 0.24);
  const wordWidth = Math.min(216, width * 0.51);

  useEffect(() => {
    const sub = AppState.addEventListener("change", state => setActive(state === "active"));
    const fallback = setTimeout(() => setArtworkReady(true), 1500);
    return () => { clearTimeout(fallback); sub.remove(); };
  }, []);

  useEffect(() => {
    if (!ready || !artworkReady || !active) return;
    const finish = (done?: boolean) => {
      "worklet";
      if (done) runOnJS(onFinish)();
    };
    if (reduced || progress.value > 0) {
      progress.value = 1;
      word.value = 1;
      opacity.value = withTiming(0, { duration: 150, reduceMotion: ReduceMotion.Never }, finish);
      return () => cancelAnimation(opacity);
    }
    // At the first frame the cab is just outside the left edge. No bounce or reversal.
    progress.value = withTiming(1, { duration: TRAVEL, easing: Easing.out(Easing.quad) });
    word.value = withDelay(660, withTiming(1, { duration: 510, easing: Easing.bezier(0.23, 1, 0.32, 1) }));
    opacity.value = withDelay(1410, withTiming(0, { duration: 440, easing: Easing.inOut(Easing.quad) }, finish));
    const stop = startDriveHaptics(TRAVEL);
    return () => {
      stop();
      cancelAnimation(progress);
      cancelAnimation(word);
      cancelAnimation(opacity);
    };
  }, [ready, artworkReady, active, reduced, progress, word, opacity, onFinish]);

  const truck = useAnimatedStyle(() => ({
    transform: [{ translateX: (progress.value - 1) * (width + markWidth) / 2 }],
  }));
  const lettering = useAnimatedStyle(() => ({
    opacity: word.value, transform: [{ translateY: 5 * (1 - word.value) }],
  }));
  const veil = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View accessible accessibilityLabel="avtovozom" style={[s.overlay, veil]}>
      <View style={s.lockup}>
        <Animated.View style={truck}>
          <OriginalBrandMark size={markWidth} onReady={() => setArtworkReady(true)} />
        </Animated.View>
        <Animated.View style={lettering}><SiteWordmark width={wordWidth} /></Animated.View>
      </View>
    </Animated.View>
  );
}
const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center", zIndex: 9999 },
  lockup: { alignItems: "center", gap: 21 },
});
