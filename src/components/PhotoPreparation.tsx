import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { colors } from "../theme/colors";
import { selectPhoto } from "../garage/shared";
export function usePhotoSelection() {
  const [preparing, setPreparing] = useState(false); const mounted = useRef(true); const picking = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const pick = async () => {
    if (picking.current) return null;
    picking.current = true; setPreparing(true);
    try { return await selectPhoto(); } finally { picking.current = false; if (mounted.current) setPreparing(false); }
  };
  return { preparing, pick };
}
export function PhotoPreparation({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return <View accessibilityLiveRegion="polite" style={{ flexDirection: "row", gap: 12, padding: 14, backgroundColor: colors.accentSoft, borderRadius: 14, alignItems: "center" }}><ActivityIndicator color={colors.accentCta}/><Text style={{ flex: 1, color: colors.ink, fontSize: 13, lineHeight: 19 }}>Подготавливаем фото. Если снимок хранится в iCloud, загрузка может занять немного времени.</Text></View>;
}
