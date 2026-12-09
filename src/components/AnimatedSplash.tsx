import React, { useEffect, useRef } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { BrandMark } from "./BrandMark";
import { feedback } from "../utils/haptics";
export function AnimatedSplash({ ready, onFinish }: { ready: boolean; onFinish: () => void }) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const x = useSharedValue(reduced ? 0 : -width);
  const word = useSharedValue(reduced ? 1 : 0);
  const opacity = useSharedValue(1);
  const started = useRef(Date.now());
  useEffect(() => {
    const ease = Easing.bezier(0.23, 1, 0.32, 1);
    x.value = withTiming(0, { duration: reduced ? 0 : 760, easing: ease });
    word.value = withDelay(reduced ? 0 : 650, withTiming(1, { duration: 220, easing: ease }));
    const timers = reduced ? [] : [160, 310, 460, 610].map(ms => setTimeout(() => feedback("soft"), ms));
    return () => timers.forEach(clearTimeout);
  }, [reduced, word, x]);
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      opacity.value = withTiming(0, { duration: reduced ? 100 : 200 }, done => { if (done) runOnJS(onFinish)(); });
    }, Math.max(0, (reduced ? 200 : 1050) - (Date.now() - started.current)));
    return () => clearTimeout(timer);
  }, [ready, reduced, opacity, onFinish]);
  const truckStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: word.value, transform: [{ translateY: (1 - word.value) * 6 }] }));
  const overlay = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[s.overlay, overlay]} accessibilityLabel="Avtovozom запускается">
    <View style={s.content}><Animated.View style={truckStyle}><BrandMark size={132}/></Animated.View>
      <Animated.Text style={[s.word, wordStyle]}>avtovozom</Animated.Text>
      <Animated.Text style={[s.caption, wordStyle]}>Ваш автомобиль. Уже в пути.</Animated.Text>
    </View>
  </Animated.View>;
}
const s = StyleSheet.create({ overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "#f3fbff", alignItems: "center", justifyContent: "center", zIndex: 9999 }, content: { alignItems: "center", gap: 14 }, word: { fontSize: 32, fontFamily: "Manrope_800ExtraBold", letterSpacing: -1, color: "#123d62" }, caption: { fontSize: 13, color: "#487591" } });
