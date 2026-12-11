import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Pressable } from "../components/HapticPressable";
import { InterfaceIcon } from "../components/InterfaceIcon";
import { colors } from "../theme/colors";

type Props = { onOrder: () => void; onAdd: () => void; onRequests: () => void; onManager: () => void; requestCount?: number };

/** The car is illustrative. Personal vehicles and order status are shown by GarageScreen from the live API. */
export function GarageWelcome({ onOrder, onAdd, onRequests, onManager, requestCount }: Props) {
  return <View style={s.wrap}>
    <View style={s.heading}><Text accessibilityRole="header" style={s.title}>Гараж</Text><Text style={s.subtitle}>Покупка и забота о вашей машине</Text></View>
    <View style={s.stage} accessible accessibilityLabel="Белый автомобиль, иллюстрация гаража">
      <Image source={require("../../assets/images/garage-car.webp")} style={s.hero} resizeMode="contain"/>
    </View>
    <View style={s.actions}>
      <Pressable accessibilityRole="button" accessibilityLabel="Заказать автомобиль. Открыть каталог" onPress={onOrder} style={({ pressed }) => [s.action, pressed && s.pressed]}>
        <View style={s.carArt}><Image source={require("../../assets/images/garage-car.webp")} style={s.smallCar} resizeMode="contain"/><View style={s.pin}><InterfaceIcon name="pin" size={30} color={colors.surface}/></View></View>
        <View style={s.actionBody}><Text style={s.primaryTitle}>Заказать автомобиль</Text><Text style={s.primarySub}>Каталог, расчёт и доставка</Text></View><InterfaceIcon name="chevron" size={21} color={colors.surface}/>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="У меня уже есть машина. Добавить в гараж" onPress={onAdd} style={({ pressed }) => [s.action, s.owned, pressed && s.pressed]}>
        <View style={s.keyArt}><Image source={require("../../assets/images/garage-keys.webp")} style={s.keys} resizeMode="contain"/></View>
        <View style={s.actionBody}><Text style={s.secondaryTitle}>У меня уже есть машина</Text><Text style={s.secondarySub}>Сервис, запчасти и история</Text></View><InterfaceIcon name="chevron" size={21} color={colors.muted}/>
      </Pressable>
    </View>
    <View style={s.shortcuts}>
      <Pressable accessibilityRole="button" onPress={onRequests} style={({ pressed }) => [s.shortcut, pressed && s.rowPressed]}><View style={s.shortcutIcon}><InterfaceIcon name="file" size={23}/></View><Text style={s.shortcutText}>Мои заявки</Text>{requestCount != null && requestCount > 0 && <Text style={s.count}>{requestCount}</Text>}<InterfaceIcon name="chevron" size={18} color={colors.muted}/></Pressable>
      <View style={s.divider}/>
      <Pressable accessibilityRole="button" onPress={onManager} style={({ pressed }) => [s.shortcut, pressed && s.rowPressed]}><View style={s.shortcutIcon}><InterfaceIcon name="headset" size={23}/></View><Text style={s.shortcutText}>Написать менеджеру</Text><InterfaceIcon name="chevron" size={18} color={colors.muted}/></Pressable>
    </View>
  </View>;
}

const s = StyleSheet.create({
  wrap: { gap: 14 }, heading: { gap: 6 }, title: { fontFamily: "Manrope_800ExtraBold", fontSize: 34, lineHeight: 42, letterSpacing: -1.3, color: colors.ink }, subtitle: { fontFamily: "Manrope_400Regular", fontSize: 14, lineHeight: 21, color: colors.muted },
  stage: { height: 178, marginHorizontal: -12, alignItems: "center", justifyContent: "center" }, hero: { width: "108%", height: "112%" }, platform: { position: "absolute", left: "8%", right: "8%", bottom: 19, height: 22, borderRadius: 100, backgroundColor: colors.bg, opacity: .45 },
  actions: { gap: 12 }, action: { minHeight: 94, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9, paddingLeft: 8, paddingRight: 16, borderRadius: 23, backgroundColor: colors.accentCta, overflow: "hidden" }, owned: { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: colors.accentBorder },
  actionBody: { flex: 1, gap: 5 }, primaryTitle: { fontFamily: "Manrope_700Bold", fontSize: 16, lineHeight: 22, color: colors.surface }, primarySub: { fontFamily: "Manrope_400Regular", fontSize: 12, lineHeight: 18, color: colors.surface }, secondaryTitle: { fontFamily: "Manrope_700Bold", fontSize: 15, lineHeight: 21, color: colors.ink }, secondarySub: { fontFamily: "Manrope_400Regular", fontSize: 12, lineHeight: 18, color: colors.muted },
  carArt: { width: 90, height: 76, justifyContent: "flex-end" }, smallCar: { width: 98, height: 65, marginLeft: -5 }, pin: { position: "absolute", top: 0, right: 15 }, keyArt: { width: 90, height: 76, alignItems: "center", justifyContent: "center" }, keys: { width: 85, height: 86 },
  shortcuts: { backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, overflow: "hidden" }, shortcut: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, minHeight: 60 }, shortcutIcon: { width: 40, height: 40, backgroundColor: colors.accentSoft, borderRadius: 13, alignItems: "center", justifyContent: "center" }, shortcutText: { flex: 1, fontFamily: "Manrope_700Bold", fontSize: 14, lineHeight: 21, color: colors.ink }, divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 52 }, count: { fontFamily: "Manrope_700Bold", fontSize: 12, color: colors.accentCta, backgroundColor: colors.accentSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  pressed: { opacity: .84, transform: [{ scale: .985 }] }, rowPressed: { opacity: .6 },
});
