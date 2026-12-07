import { Image } from "expo-image";
import * as Linking from "expo-linking";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import type { BlogBlock, BlogInline } from "../../api/blogTypes";
import { colors, spacing } from "../../theme/colors";
import { mediaSrc } from "../../utils/format";

function InlineRuns({ inlines }: { inlines?: BlogInline[] }) {
  const items = Array.isArray(inlines) ? inlines : [];
  return (
    <Text style={styles.p}>
      {items.map((inline, index) => {
        const style = [
          styles.inline,
          inline.bold ? styles.bold : null,
          inline.italic ? styles.italic : null,
          inline.href ? styles.link : null,
        ];
        if (inline.href) {
          return (
            <Text key={index} style={style} onPress={() => Linking.openURL(inline.href!)}>
              {inline.text}
            </Text>
          );
        }
        return (
          <Text key={index} style={style}>
            {inline.text}
          </Text>
        );
      })}
    </Text>
  );
}

export function BlogBody({ blocks }: { blocks?: BlogBlock[] | null }) {
  const items = Array.isArray(blocks) ? blocks : [];
  if (!items.length) return null;

  return (
    <View style={styles.wrap}>
      {items.map((block, index) => {
        if (block.type === "h2") {
          return (
            <Text key={index} style={styles.h2}>
              {block.text}
            </Text>
          );
        }
        if (block.type === "h3") {
          return (
            <Text key={index} style={styles.h3}>
              {block.text}
            </Text>
          );
        }
        if (block.type === "list") {
          const listItems = Array.isArray(block.items) ? block.items : [];
          return (
            <View key={index} style={styles.list}>
              {listItems.map((item, itemIndex) => (
                <View key={itemIndex} style={styles.listRow}>
                  <Text style={styles.bullet}>{block.ordered ? `${itemIndex + 1}.` : "•"}</Text>
                  <View style={{ flex: 1 }}>
                    <InlineRuns inlines={item} />
                  </View>
                </View>
              ))}
            </View>
          );
        }
        if (block.type === "image") {
          return (
            <View key={index} style={styles.figure}>
              <View style={styles.imageFrame}>
                <Image source={{ uri: mediaSrc(block.url) }} style={styles.image} contentFit="contain" />
              </View>
              {block.alt ? <Text style={styles.caption}>{block.alt}</Text> : null}
            </View>
          );
        }
        if (block.type === "table") {
          const rows = Array.isArray(block.rows) ? block.rows : [];
          return (
            <View key={index} style={styles.table}>
              {block.caption ? <Text style={styles.caption}>{block.caption}</Text> : null}
              {rows.map((row, rowIndex) => (
                <View key={rowIndex} style={[styles.tableRow, rowIndex === 0 && styles.tableHead]}>
                  {(row || []).map((cell, cellIndex) => (
                    <Text
                      key={cellIndex}
                      style={[styles.tableCell, rowIndex === 0 && styles.tableHeadText]}
                    >
                      {cell}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          );
        }
        return <InlineRuns key={index} inlines={(block as { inlines?: BlogInline[] }).inlines} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  p: { fontSize: 16, lineHeight: 24, color: colors.text },
  inline: { fontSize: 16, lineHeight: 24, color: colors.text },
  bold: { fontWeight: "700" },
  italic: { fontStyle: "italic" },
  link: { color: colors.accent, textDecorationLine: "underline" },
  h2: { fontSize: 22, fontWeight: "800", color: colors.text, marginTop: 8, lineHeight: 28 },
  h3: { fontSize: 18, fontWeight: "800", color: colors.text, marginTop: 4, lineHeight: 24 },
  list: { gap: 6 },
  listRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  bullet: { width: 18, fontSize: 16, lineHeight: 24, color: colors.muted, fontWeight: "700" },
  figure: { gap: 6 },
  imageFrame: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.chip,
  },
  image: { width: "100%", height: "100%" },
  caption: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  table: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    overflow: "hidden",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tableHead: { backgroundColor: colors.surfaceElevated },
  tableCell: {
    flex: 1,
    padding: 10,
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  tableHeadText: { fontWeight: "700" },
});
