import { InterfaceIcon } from "../src/components/InterfaceIcon";
import { router } from "expo-router";
import React from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Pressable } from "../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, Screen } from "../src/components/ui";
import { COMPANY, phoneHref } from "../src/lib/companyInfo";
import { colors, radius, spacing } from "../src/theme/colors";
import { go } from "../src/utils/nav";

const HOW_STEPS = [
  {
    n: "1",
    title: "Проверенные дилеры",
    body: "Находим предложения напрямую у дилеров в Китае и проверяем автомобиль перед покупкой.",
  },
  {
    n: "2",
    title: "Прозрачная цена",
    body: "Сразу показываем расчёт с курсом, расходами в Китае, таможней и доставкой по России.",
  },
  {
    n: "3",
    title: "Всё в приложении",
    body: "Статусы, документы и ответы менеджера — в одном чате по вашей сделке.",
  },
];

const STATS = [
  { value: "6–8 недель", label: "средний срок доставки" },
  { value: "0 ₽", label: "за подбор и расчёт" },
  { value: "под ключ", label: "смета до вашего города" },
];

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const tel = phoneHref();

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text style={styles.eyebrow}>О компании</Text>
        <Text style={styles.title}>Автомобили из Китая напрямую от проверенных дилеров</Text>
        <Text style={styles.lead}>
          Подбираем и проверяем автомобили в Китае, рассчитываем полную стоимость «под ключ» и
          сопровождаем сделку — от выкупа до растаможки и доставки.
        </Text>

        <View style={styles.stats}>
          {STATS.map((s) => (
            <View key={s.label} style={styles.stat}>
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Как мы работаем</Text>
        <View style={styles.steps}>
          {HOW_STEPS.map((s) => (
            <View key={s.n} style={styles.step}>
              <Text style={styles.stepN}>{s.n}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>{s.title}</Text>
                <Text style={styles.stepBody}>{s.body}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Связаться</Text>
        <View style={styles.channels}>
          {tel ? (
            <Pressable style={styles.channel} onPress={() => Linking.openURL(tel)}>
              <InterfaceIcon name="phone" size={16} color={colors.accent} />
              <Text style={styles.channelText}>{COMPANY.phone}</Text>
            </Pressable>
          ) : null}
          <Pressable style={styles.channel} onPress={() => Linking.openURL(COMPANY.telegramUrl)}>
            <InterfaceIcon name="paper-plane" size={16} color={colors.accent} />
            <Text style={styles.channelText}>Telegram {COMPANY.telegramHandle}</Text>
          </Pressable>
          <Pressable style={styles.channel} onPress={() => Linking.openURL(COMPANY.maxUrl)}>
            <InterfaceIcon name="chat" size={16} color={colors.accent} />
            <Text style={styles.channelText}>MAX {COMPANY.maxHandle}</Text>
          </Pressable>
        </View>

        <View style={styles.legal}>
          <Text style={styles.legalTitle}>{COMPANY.legalName}</Text>
          <Text style={styles.legalLine}>ИНН {COMPANY.inn} · ОГРН {COMPANY.ogrn}</Text>
          <Text style={styles.legalLine}>{COMPANY.address}</Text>
        </View>

        <View style={styles.actions}>
          <Button title="Получить расчёт" onPress={() => router.push("/request-quote")} />
          <Button title="Контакты и реквизиты" variant="secondary" onPress={() => go("/contacts")} />
          <Button title="Каталог" variant="secondary" onPress={() => router.push("/(tabs)/catalog")} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  eyebrow: { fontSize: 13, fontWeight: "700", color: colors.accent, textTransform: "uppercase" },
  title: { fontSize: 24, fontWeight: "800", color: colors.text, lineHeight: 30 },
  lead: { fontSize: 15, lineHeight: 22, color: colors.muted },
  stats: { flexDirection: "row", gap: 8, marginTop: 4 },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
  },
  statValue: { fontSize: 14, fontWeight: "800", color: colors.text },
  statLabel: { fontSize: 11, color: colors.muted, lineHeight: 14 },
  sectionTitle: { fontSize: 17, fontWeight: "800", color: colors.text, marginTop: 8 },
  steps: { gap: 10 },
  step: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  stepN: { fontSize: 18, fontWeight: "800", color: colors.accent, width: 20 },
  stepTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  stepBody: { fontSize: 13, lineHeight: 19, color: colors.muted, marginTop: 4 },
  channels: { gap: 8 },
  channel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  channelText: { fontSize: 14, fontWeight: "600", color: colors.text },
  legal: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radius.md,
    padding: 14,
    gap: 4,
  },
  legalTitle: { fontSize: 14, fontWeight: "800", color: colors.text },
  legalLine: { fontSize: 13, color: colors.muted },
  actions: { gap: 10, marginTop: 4 },
});
