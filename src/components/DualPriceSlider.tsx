import React, { useMemo, useRef, useState } from "react";
import { LayoutChangeEvent, PanResponder, Platform, StyleSheet, Text, View } from "react-native";

import { colors } from "../theme/colors";

const PRICE_SLIDER_MIN = 500_000;
const PRICE_SLIDER_MAX = 10_000_000;
const PRICE_SLIDER_STEP = 50_000;
const THUMB = 22;

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function snap(n: number) {
  return Math.round(n / PRICE_SLIDER_STEP) * PRICE_SLIDER_STEP;
}

function formatRubShort(n: number) {
  if (n >= 1_000_000) {
    const m = n / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1).replace(".0", "")} млн ₽`;
  }
  return `${Math.round(n / 1000).toLocaleString("ru-RU")} тыс ₽`;
}

export function DualPriceSlider({
  from,
  to,
  onChange,
}: {
  from: number | null;
  to: number | null;
  onChange: (next: { from: number | null; to: number | null }) => void;
}) {
  const [width, setWidth] = useState(0);
  const widthRef = useRef(0);
  const trackXRef = useRef(0);
  const trackRef = useRef<View>(null);
  const fromVal = from ?? PRICE_SLIDER_MIN;
  const toVal = to ?? PRICE_SLIDER_MAX;
  const active = useRef<"from" | "to" | null>(null);
  const valuesRef = useRef({ from: fromVal, to: toVal });
  valuesRef.current = { from: fromVal, to: toVal };

  const xFrom = useMemo(() => {
    if (!width) return 0;
    return ((fromVal - PRICE_SLIDER_MIN) / (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN)) * width;
  }, [fromVal, width]);

  const xTo = useMemo(() => {
    if (!width) return 0;
    return ((toVal - PRICE_SLIDER_MIN) / (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN)) * width;
  }, [toVal, width]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    widthRef.current = w;
    setWidth(w);
    trackRef.current?.measureInWindow((x) => {
      trackXRef.current = x;
    });
  };

  const pageXToValue = (pageX: number) => {
    const w = widthRef.current || 1;
    const x = pageX - trackXRef.current;
    const ratio = clamp(x / w, 0, 1);
    return snap(PRICE_SLIDER_MIN + ratio * (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN));
  };

  const emit = (which: "from" | "to", pageX: number) => {
    const next = pageXToValue(pageX);
    const { from: f, to: t } = valuesRef.current;
    if (which === "from") {
      const v = Math.min(next, t - PRICE_SLIDER_STEP);
      onChange({
        from: v <= PRICE_SLIDER_MIN ? null : v,
        to: t >= PRICE_SLIDER_MAX ? null : t,
      });
    } else {
      const v = Math.max(next, f + PRICE_SLIDER_STEP);
      onChange({
        from: f <= PRICE_SLIDER_MIN ? null : f,
        to: v >= PRICE_SLIDER_MAX ? null : v,
      });
    }
  };

  const makeThumbPan = (which: "from" | "to") =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        active.current = which;
        trackRef.current?.measureInWindow((x) => {
          trackXRef.current = x;
        });
        emit(which, evt.nativeEvent.pageX);
      },
      onPanResponderMove: (evt) => {
        if (active.current !== which) return;
        emit(which, evt.nativeEvent.pageX);
      },
      onPanResponderRelease: () => {
        active.current = null;
      },
      onPanResponderTerminate: () => {
        active.current = null;
      },
    });

  const fromPan = useRef(makeThumbPan("from")).current;
  const toPan = useRef(makeThumbPan("to")).current;

  const trackPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => false,
      onPanResponderGrant: (evt) => {
        trackRef.current?.measureInWindow((x) => {
          trackXRef.current = x;
        });
        const pageX = evt.nativeEvent.pageX;
        const { from: f, to: t } = valuesRef.current;
        const w = widthRef.current || 1;
        const xf = ((f - PRICE_SLIDER_MIN) / (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN)) * w;
        const xt = ((t - PRICE_SLIDER_MIN) / (PRICE_SLIDER_MAX - PRICE_SLIDER_MIN)) * w;
        const x = pageX - trackXRef.current;
        const which = Math.abs(x - xf) <= Math.abs(x - xt) ? "from" : "to";
        active.current = which;
        emit(which, pageX);
      },
    })
  ).current;

  return (
    <View style={styles.wrap}>
      <View style={styles.labels}>
        <Text style={styles.label}>{formatRubShort(fromVal)}</Text>
        <Text style={styles.label}>{formatRubShort(toVal)}</Text>
      </View>
      <View
        ref={trackRef}
        style={styles.trackWrap}
        onLayout={onLayout}
        {...trackPan.panHandlers}
        collapsable={false}
      >
        <View style={styles.track} />
        {width > 0 ? (
          <View style={[styles.fill, { left: xFrom, width: Math.max(0, xTo - xFrom) }]} />
        ) : null}
        {width > 0 ? (
          <>
            <View
              style={[styles.thumb, { left: Math.max(0, xFrom - THUMB / 2) }]}
              {...fromPan.panHandlers}
            />
            <View
              style={[styles.thumb, { left: Math.max(0, Math.min(width - THUMB, xTo - THUMB / 2)) }]}
              {...toPan.panHandlers}
            />
          </>
        ) : null}
      </View>
    </View>
  );
}

export const PRICE_RANGE = {
  min: PRICE_SLIDER_MIN,
  max: PRICE_SLIDER_MAX,
  step: PRICE_SLIDER_STEP,
};

const styles = StyleSheet.create({
  wrap: { marginTop: 8, marginBottom: 4 },
  labels: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  label: { fontSize: 12, fontWeight: "600", color: colors.muted },
  trackWrap: { height: 36, justifyContent: "center" },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  fill: {
    position: "absolute",
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
    top: 16,
  },
  thumb: {
    position: "absolute",
    top: 7,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.accent,
    ...Platform.select({
      ios: {
        shadowColor: "#0f172a",
        shadowOpacity: 0.12,
        shadowRadius: 3,
        shadowOffset: { width: 0, height: 1 },
      },
      android: { elevation: 2 },
      default: {},
    }),
    elevation: 2,
  },
});
