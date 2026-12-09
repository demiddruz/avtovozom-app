import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { Pressable } from "../src/components/HapticPressable";

import { api } from "../src/api/client";
import type { DealerOffer } from "../src/api/types";
import { Button, EmptyState, Screen } from "../src/components/ui";
import { colors } from "../src/theme/colors";

export default function MyRequestsScreen() {
  const query = useQuery({ queryKey: ["my-requests"], queryFn: () => api.getMyRequests() });

  return (
    <Screen>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{item.car_title || `Заявка #${item.id}`}</Text>
            <Text style={styles.meta}>Статус: {item.status}</Text>
            {item.unread_offers_count > 0 ? (
              <Text style={styles.badge}>{item.unread_offers_count} новых офферов</Text>
            ) : null}
            {item.offers.map((o: DealerOffer) => (
              <View key={o.id} style={styles.offer}>
                <Text>{o.total_price.toLocaleString("ru-RU")} {o.currency}</Text>
                <Text style={styles.terms}>{o.terms_text}</Text>
                <Button title="Принять" onPress={() => api.selectOffer(o.id).then(() => query.refetch())} />
                {o.chat_id ? (
                  <Button title="Чат" variant="secondary" onPress={() => router.push(`/(tabs)/messages/${o.chat_id}`)} />
                ) : null}
              </View>
            ))}
            {item.platform_chat_id ? (
              <Button title="Чат с Avtovozom" variant="secondary" onPress={() => router.push(`/(tabs)/messages/${item.platform_chat_id}`)} />
            ) : null}
          </View>
        )}
        ListEmptyComponent={<EmptyState title="Нет заявок" />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 8 },
  title: { fontSize: 16, fontWeight: "600", color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
  badge: { color: colors.accent, fontWeight: "600" },
  offer: { padding: 12, backgroundColor: colors.bg, borderRadius: 8, gap: 6 },
  terms: { fontSize: 13, color: colors.muted },
});
