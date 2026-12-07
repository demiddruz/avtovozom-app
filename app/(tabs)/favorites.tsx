import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { api } from "../../src/api/client";
import { useAuth } from "../../src/auth/AuthContext";
import { CarCard } from "../../src/components/CarCard";
import { Button, EmptyState, Screen } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme/colors";

export default function FavoritesScreen() {
  const { isAuthenticated } = useAuth();
  const query = useQuery({
    queryKey: ["favorites"],
    enabled: isAuthenticated,
    queryFn: () => api.getFavorites(1),
  });

  if (!isAuthenticated) {
    return (
      <Screen style={styles.center}>
        <EmptyState title="Войдите, чтобы видеть избранное" subtitle="Сохраняйте авто из каталога в один тап" />
        <Button title="Войти" onPress={() => router.push("/(tabs)/login")} />
        <Button title="В каталог" variant="secondary" onPress={() => router.push("/(tabs)/catalog")} />
      </Screen>
    );
  }

  return (
    <Screen>
      <FlatList
        data={query.data?.items ?? []}
        keyExtractor={(c) => String(c.id)}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={query.isFetching} onRefresh={() => query.refetch()} />}
        renderItem={({ item }) => <CarCard car={item} favorited />}
        ListEmptyComponent={
          query.isLoading ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
          ) : (
            <View style={styles.emptyWrap}>
              <EmptyState title="Пока пусто" subtitle="Добавляйте авто в избранное из каталога" />
              <Button title="Открыть каталог" onPress={() => router.push("/(tabs)/catalog")} />
              <Button title="Заявка на подбор" variant="secondary" onPress={() => router.push("/request-quote")} />
            </View>
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", padding: 24, gap: 12 },
  list: { padding: 12, paddingBottom: 28 },
  column: { justifyContent: "space-between" },
  emptyWrap: { paddingTop: spacing.xl, gap: 12, paddingHorizontal: spacing.lg },
});
