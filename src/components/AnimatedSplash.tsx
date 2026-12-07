import { Image } from "expo-image";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { colors } from "../theme/colors";

const LOGO = require("../../assets/images/logo-white.png");
const MIN_VISIBLE_MS = 1200;

type Props = {
  ready: boolean;
  onFinish: () => void;
};

export function AnimatedSplash({ ready, onFinish }: Props) {
  const [visible, setVisible] = useState(true);
  const logoOpacity = useSharedValue(0);
  const logoScale = useSharedValue(0.82);
  const titleOpacity = useSharedValue(0);
  const overlayOpacity = useSharedValue(1);
  const startedAt = React.useRef(Date.now());

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 650, easing: Easing.out(Easing.cubic) });
    logoScale.value = withTiming(1, { duration: 750, easing: Easing.out(Easing.back(1.2)) });
    titleOpacity.value = withDelay(280, withTiming(1, { duration: 500, easing: Easing.out(Easing.cubic) }));
  }, [logoOpacity, logoScale, titleOpacity]);

  useEffect(() => {
    if (!ready) return;

    const elapsed = Date.now() - startedAt.current;
    const wait = Math.max(0, MIN_VISIBLE_MS - elapsed);

    const hide = () => {
      overlayOpacity.value = withTiming(0, { duration: 420, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) runOnJS(setVisible)(false);
        runOnJS(onFinish)();
      });
    };

    const t = setTimeout(hide, wait);
    return () => clearTimeout(t);
  }, [ready, onFinish, overlayOpacity]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: (1 - titleOpacity.value) * 10 }],
  }));

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, overlayStyle, { pointerEvents: "none" }]}>
      <View style={styles.content}>
        <Animated.View style={logoStyle}>
          <Image source={LOGO} style={styles.logo} contentFit="contain" />
        </Animated.View>
        <Animated.Text style={[styles.title, titleStyle]}>avtovozom</Animated.Text>
        <Animated.Text style={[styles.subtitle, titleStyle]}>Авто из Китая</Animated.Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
  },
  content: {
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 32,
  },
  logo: {
    width: 132,
    height: 132,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.textOnDark,
    letterSpacing: 0.3,
  },
  subtitle: {
    fontSize: 14,
    color: colors.mutedOnDark,
    textAlign: "center",
  },
});
