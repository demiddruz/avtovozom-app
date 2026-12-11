import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, ReduceMotion, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { colors } from "../theme/colors";
import { OriginalBrandMark } from "./OriginalBrandMark";
import { startDriveHaptics } from "../utils/driveHaptics";
export function AnimatedSplash({ ready, onFinish }: { ready: boolean; onFinish: () => void }) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const x = useSharedValue(reduced ? 0 : -(width / 2 + 160));
  const word = useSharedValue(reduced ? 1 : 0);
  const opacity = useSharedValue(1);
  const [artworkReady, setArtworkReady] = useState(false);
  const [driving, setDriving] = useState(false);
  const started = useRef(Date.now());
  useEffect(() => {
    if (!ready || !artworkReady) return;
    started.current = Date.now();
    setDriving(true);
    const ease = Easing.bezier(.18, .78, .25, 1);
    x.value = withTiming(0, { duration: reduced ? 0 : 1150, easing: ease, reduceMotion: ReduceMotion.System });
    word.value = withDelay(reduced ? 0 : 850, withTiming(1, { duration: reduced ? 0 : 330, easing: ease, reduceMotion: ReduceMotion.System }));
    return reduced ? undefined : startDriveHaptics();
  }, [ready, artworkReady, reduced, word, x]);
  useEffect(() => {
    if (!ready || !driving) return;
    const timer = setTimeout(() => {
      opacity.value = withTiming(0, { duration: reduced ? 150 : 560, easing: Easing.bezier(.32, .72, 0, 1), reduceMotion: reduced ? ReduceMotion.Never : ReduceMotion.System }, done => { if (done) runOnJS(onFinish)(); });
    }, Math.max(0, (reduced ? 150 : 1400) - (Date.now() - started.current)));
    return () => clearTimeout(timer);
  }, [ready, driving, reduced, opacity, onFinish]);
  const truckStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: word.value, transform: [{ translateY: (1 - word.value) * 6 }] }));
  const overlay = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View style={[s.overlay, overlay]} accessibilityLabel="Avtovozom запускается">
    <View style={[s.content,{width:Math.min(width-48,440)}]}><Animated.View style={truckStyle}><OriginalBrandMark size={152} onReady={()=>setArtworkReady(true)}/></Animated.View>
      {ready&&<><Animated.Text style={[s.word, wordStyle]}>avtovozom</Animated.Text>
      <Animated.Text style={[s.caption, wordStyle]}>Ваш автомобиль. Уже в пути.</Animated.Text></>}
    </View>
  </Animated.View>;
}
const s = StyleSheet.create({ overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.bg, alignItems: "center", justifyContent: "center", zIndex: 9999 }, content: { alignItems: "center", gap: 14 }, word: { alignSelf:"stretch",textAlign:"center",lineHeight:44,fontSize: 32, fontFamily: "Manrope_800ExtraBold", letterSpacing: -1, color: colors.ink }, caption: { alignSelf:"stretch",textAlign:"center",lineHeight:20,fontSize: 13, color: colors.muted } });
