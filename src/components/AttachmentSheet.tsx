import React, { useCallback, useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable as NativePressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { Easing, ReduceMotion, runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable } from "./HapticPressable";
import { InterfaceIcon, InterfaceIconName } from "./InterfaceIcon";
import { colors } from "../theme/colors";

export type AttachmentKind = "photo" | "camera" | "file";
const choices: { kind: AttachmentKind; icon: InterfaceIconName; title: string; subtitle: string }[] = [
  { kind: "photo", icon: "photo", title: "Фото из медиатеки", subtitle: "Снимок машины, детали или документа" },
  { kind: "camera", icon: "camera", title: "Снять на камеру", subtitle: "Сфотографировать прямо сейчас" },
  { kind: "file", icon: "file", title: "Прикрепить файл", subtitle: "Документы и другие файлы до 15 МБ" },
];

export function AttachmentSheet({ visible, onClose, onSelect }: { visible: boolean; onClose: () => void; onSelect: (kind: AttachmentKind) => void }) {
  const [presented, setPresented] = useState(false);
  const insets = useSafeAreaInsets(), { height } = useWindowDimensions(), reduced = useReducedMotion();
  const progress = useSharedValue(0), drag = useSharedValue(0), sheetHeight = useSharedValue(480);
  const closing = useRef(false), pending = useRef<AttachmentKind | null>(null), alive = useRef(true);
  const callbacks = useRef({ onClose, onSelect });
  callbacks.current = { onClose, onSelect };
  useEffect(() => { alive.current = true; return () => { alive.current = false; pending.current = null; }; }, []);

  const dispatchSelection = useCallback(() => {
    const kind = pending.current;
    pending.current = null;
    if (alive.current && kind) callbacks.current.onSelect(kind);
  }, []);
  const finishClose = useCallback(() => {
    if (!alive.current) return;
    setPresented(false);
    callbacks.current.onClose();
    // iOS must finish dismissing this modal before presenting its native picker.
    if (Platform.OS !== "ios") setTimeout(dispatchSelection, 0);
  }, [dispatchSelection]);
  const dismiss = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    progress.value = withTiming(0, { duration: reduced ? 0 : 200, easing: Easing.bezier(.32, .72, 0, 1), reduceMotion: ReduceMotion.System }, finished => {
      if (finished) runOnJS(finishClose)();
    });
  }, [finishClose, progress, reduced]);

  useEffect(() => {
    if (visible) {
      closing.current = false; pending.current = null; drag.value = 0; progress.value = 0;
      setPresented(true);
      progress.value = withSpring(1, { duration: 300, dampingRatio: 1, overshootClamping: true, reduceMotion: ReduceMotion.System });
    } else if (presented) dismiss();
  }, [visible, dismiss, drag, progress]);

  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - progress.value) * (sheetHeight.value + 24) + drag.value }] }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const pan = Gesture.Pan().activeOffsetY(8).onUpdate(event => { drag.value = Math.max(0, event.translationY); }).onEnd(event => {
    if (event.translationY > 80 || event.velocityY > 700) runOnJS(dismiss)();
    else drag.value = withSpring(0, { duration: 400, dampingRatio: .8, velocity: event.velocityY, overshootClamping: true, reduceMotion: ReduceMotion.System });
  }).onFinalize((_event, success) => {
    if (!success) drag.value = withSpring(0, { duration: 300, dampingRatio: 1, reduceMotion: ReduceMotion.System });
  });

  // Keep Modal mounted so its iOS onDismiss listener survives the closing animation.
  return <Modal transparent visible={presented} animationType="none" statusBarTranslucent onRequestClose={dismiss} onDismiss={dispatchSelection}>
    <GestureHandlerRootView style={s.root}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, s.shade, backdropStyle]}/>
      <NativePressable accessibilityRole="button" accessibilityLabel="Закрыть панель вложений" style={StyleSheet.absoluteFill} onPress={dismiss}/>
      <Animated.View accessibilityViewIsModal onAccessibilityEscape={dismiss} style={[s.sheet, { maxHeight: height - insets.top - 20, paddingBottom: Math.max(insets.bottom, 16) }, sheetStyle]} onLayout={event => { sheetHeight.value = event.nativeEvent.layout.height; }}>
        <GestureDetector gesture={pan}>
          <View style={s.heading}>
            <View style={s.handle}/>
            <View style={s.titleRow}><View style={s.titleWrap}><Text accessibilityRole="header" style={s.title}>Добавить в сообщение</Text><Text style={s.subtitle}>Выберите, чем хотите поделиться</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Закрыть" style={s.close} onPress={dismiss}><InterfaceIcon name="close" size={21} color={colors.muted}/></Pressable></View>
          </View>
        </GestureDetector>
        <ScrollView bounces={false} contentContainerStyle={s.options}>
          {choices.map((choice, index) => <Pressable key={choice.kind} accessibilityRole="button" accessibilityLabel={choice.title} onPress={() => { if (closing.current) return; pending.current = choice.kind; dismiss(); }} style={({ pressed }) => [s.option, index === 0 && s.firstOption, pressed && s.pressed]}>
            <View style={[s.icon, index === 0 && s.firstIcon]}><InterfaceIcon name={choice.icon} size={25} color={index === 0 ? colors.surface : colors.accentCta}/></View>
            <View style={s.optionBody}><Text style={s.optionTitle}>{choice.title}</Text><Text style={s.optionSubtitle}>{choice.subtitle}</Text></View>
            <InterfaceIcon name="chevron" size={18} color={colors.muted}/>
          </Pressable>)}
        </ScrollView>
      </Animated.View>
    </GestureHandlerRootView>
  </Modal>;
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" }, shade: { backgroundColor: colors.overlay },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingHorizontal: 20, shadowColor: colors.ink, shadowOpacity: .12, shadowRadius: 28, shadowOffset: { width: 0, height: -8 }, elevation: 16 },
  heading: { paddingBottom: 22 }, handle: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", backgroundColor: colors.borderStrong, marginTop: 10, marginBottom: 21 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 }, titleWrap: { flex: 1, gap: 6 }, title: { fontFamily: "Manrope_800ExtraBold", fontSize: 21, letterSpacing: -.5, color: colors.ink }, subtitle: { fontFamily: "Manrope_400Regular", fontSize: 13, lineHeight: 19, color: colors.muted },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg },
  options: { gap: 9, paddingBottom: 12 }, option: { flexDirection: "row", alignItems: "center", gap: 13, padding: 14, minHeight: 85, borderRadius: 20, backgroundColor: colors.surfaceElevated }, firstOption: { backgroundColor: colors.accentSoft },
  icon: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.accentSoft, alignItems: "center", justifyContent: "center" }, firstIcon: { backgroundColor: colors.accentCta }, optionBody: { flex: 1, gap: 4 }, optionTitle: { fontFamily: "Manrope_700Bold", fontSize: 15, lineHeight: 21, color: colors.ink }, optionSubtitle: { fontFamily: "Manrope_400Regular", fontSize: 12, lineHeight: 18, color: colors.muted }, pressed: { opacity: .7, transform: [{ scale: .985 }] },
});
