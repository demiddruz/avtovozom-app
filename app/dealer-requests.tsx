import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import { api } from "../src/api/client";
import { Button, EmptyState, Input, Screen } from "../src/components/ui";
import { colors } from "../src/theme/colors";

export default function DealerRequestsScreen() {
  const query = useQuery({ queryKey: ["dealer-requests"], queryFn: () => api.getDealerRequests() });
  const [offerFor, setOfferFor] = useState<number | null>(null);
  const [price, setPrice] = useState("");
  const [terms, setTerms] = useState("Готов выполнить расчёт и доставку.");
  const [busy, setBusy] = useState(false);

  const submitOffer = async (requestId: number) => {
    setBusy(true);
    try {
      await api.submitOffer(requestId, {
        total_price: Number(price),
        currency: "RUB",
        terms_text: terms,
        eta_days: 30,
      });
      setOfferFor(null);
      setPrice("");
      query.refetch();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <FlatList
        data={query.data ?? []}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{item.car_title || `Заявка #${item.id}`}</Text>
            <Text style={styles.comment}>{item.comment}</Text>
            {offerFor === item.id ? (
              <View style={styles.form}>
                <Input value={price} onChangeText={setPrice} placeholder="Цена, ₽" keyboardType="numeric" />
                <Input value={terms} onChangeText={setTerms} placeholder="Условия" multiline />
                <Button title="Отправить оффер" onPress={() => submitOffer(item.id)} loading={busy} />
                <Button title="Отмена" variant="secondary" onPress={() => setOfferFor(null)} />
              </View>
            ) : (
              <Button title="Отправить оффер" onPress={() => setOfferFor(item.id)} />
            )}
          </View>
        )}
        ListEmptyComponent={<EmptyState title="Нет открытых заявок" />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 8 },
  title: { fontSize: 16, fontWeight: "600", color: colors.text },
  comment: { fontSize: 14, color: colors.muted },
  form: { gap: 8 },
});
