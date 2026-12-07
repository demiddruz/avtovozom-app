import React from "react";
import { ScrollView, StyleSheet, Text } from "react-native";

import { DeliveryLeadForm } from "../../src/components/DeliveryLeadForm";
import { colors, spacing } from "../../src/theme/colors";

export default function DeliveryChinaScreen() {
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Доставка авто из Китая</Text>
      <Text style={styles.lead}>
        Подбор, проверка, логистика и растаможка «под ключ». Оставьте заявку — вернёмся со сметой.
      </Text>
      <DeliveryLeadForm source="доставка из Китая" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  lead: { fontSize: 14, lineHeight: 20, color: colors.muted },
});
