import { InterfaceIcon } from "../src/components/InterfaceIcon";
import { router } from "expo-router";
import React from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Pressable } from "../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, Screen } from "../src/components/ui";
import { COMPANY, phoneHref } from "../src/lib/companyInfo";
import { colors, radius, spacing } from "../src/theme/colors";

function ContactRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: React.ComponentProps<typeof InterfaceIcon>["name"];
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.iconWrap}>
        <InterfaceIcon name={icon} size={21} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSub}>{subtitle}</Text>
      </View>
      <InterfaceIcon name="chevron" size={16} color={colors.muted} />
    </Pressable>
  );
}

export default function ContactsScreen() {
  const insets = useSafeAreaInsets();
  const tel = phoneHref();

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text style={styles.lead}>
          Свяжитесь удобным способом — поможем с подбором и расчётом «под ключ».
        </Text>

        <View style={styles.list}>
          {tel ? (
            <ContactRow
              icon="phone"
              title="Телефон"
              subtitle={COMPANY.phone}
              onPress={() => Linking.openURL(tel)}
            />
          ) : null}
          <ContactRow
            icon="envelope-o"
            title="Email"
            subtitle={COMPANY.email}
            onPress={() => Linking.openURL(`mailto:${COMPANY.email}`)}
          />
          <ContactRow
            icon="paper-plane"
            title="Telegram"
            subtitle={COMPANY.telegramHandle}
            onPress={() => Linking.openURL(COMPANY.telegramUrl)}
          />
          <ContactRow
            icon="chat"
            title="MAX"
            subtitle={COMPANY.maxHandle}
            onPress={() => Linking.openURL(COMPANY.maxUrl)}
          />
          <ContactRow
            icon="pin"
            title="Адрес"
            subtitle={COMPANY.address}
            onPress={() => Linking.openURL(`https://maps.apple.com/?q=${encodeURIComponent(COMPANY.address)}`)}
          />
        </View>

        <View style={styles.legal}>
          <Text style={styles.legalTitle}>{COMPANY.legalName}</Text>
          <Text style={styles.legalLine}>ИНН {COMPANY.inn}</Text>
          <Text style={styles.legalLine}>ОГРН {COMPANY.ogrn}</Text>
          <Text style={styles.legalLine}>КПП {COMPANY.kpp}</Text>
        </View>

        <View style={styles.actions}>
          <Button title="Оставить заявку" onPress={() => router.push("/request-quote")} />
          <Button title="Написать в чат" variant="secondary" onPress={() => router.push("/(tabs)/messages")} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  lead: { fontSize: 15, lineHeight: 22, color: colors.muted },
  list: { gap: 10 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  cardSub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  legal: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 4,
  },
  legalTitle: { fontSize: 14, fontWeight: "800", color: colors.text, marginBottom: 4 },
  legalLine: { fontSize: 13, color: colors.muted },
  actions: { gap: 10 },
});
