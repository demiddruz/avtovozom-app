import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { LegalSection } from "../lib/legalDocs";
import { LEGAL_DOCS_UPDATED } from "../lib/legalDocs";
import { colors, spacing } from "../theme/colors";

export function LegalDocView({ title, sections }: { title: string; sections: LegalSection[] }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      style={styles.scroll}
    >
      <Text style={styles.h1}>{title}</Text>
      <Text style={styles.meta}>Редакция от {LEGAL_DOCS_UPDATED}</Text>
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.h2}>{section.title}</Text>
          {section.paragraphs.map((p) => (
            <Text key={p.slice(0, 40)} style={styles.p}>
              {p}
            </Text>
          ))}
          {section.list?.map((item) => (
            <Text key={item} style={styles.li}>
              • {item}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.sm },
  h1: { fontSize: 24, fontWeight: "800", color: colors.text, lineHeight: 30 },
  meta: { fontSize: 13, color: colors.muted, marginBottom: spacing.md },
  section: { marginBottom: spacing.lg, gap: 6 },
  h2: { fontSize: 16, fontWeight: "800", color: colors.text, marginBottom: 4 },
  p: { fontSize: 14, lineHeight: 21, color: colors.text },
  li: { fontSize: 14, lineHeight: 21, color: colors.text, paddingLeft: 4 },
});
