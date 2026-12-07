import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import React from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";

import { api } from "../../src/api/client";
import { CarCard } from "../../src/components/CarCard";
import { Screen, Title } from "../../src/components/ui";
import { colors } from "../../src/theme/colors";

export default function DealerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = Number(id);
  const query = useQuery({
    queryKey: ["dealer", userId],
    queryFn: () => api.getDealerProfile(userId),
  });

  if (query.isLoading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  const profile = query.data;
  if (!profile) return null;

  return (
    <Screen>
      <View style={styles.header}>
        <Title>{profile.headline}</Title>
        <Text style={styles.meta}>{profile.listings_total} объявлений</Text>
      </View>
      <FlatList
        data={profile.cars}
        keyExtractor={(c) => String(c.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <CarCard car={item} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: { padding: 16, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  meta: { color: colors.muted, marginTop: 4 },
  list: { padding: 12 },
});
