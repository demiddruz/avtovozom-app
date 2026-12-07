import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import { StyleSheet } from "react-native";

import { api } from "../src/api/client";
import { Button, ErrorText, Input, Screen, Title } from "../src/components/ui";
import { colors } from "../src/theme/colors";

export default function ResetPasswordScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!token) {
      setError("Нет токена в ссылке");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.passwordResetConfirm(String(token), password);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen style={styles.container}>
      <Title>Новый пароль</Title>
      {done ? (
        <Button title="Войти" onPress={() => router.replace("/(tabs)/login")} />
      ) : (
        <>
          <Input value={password} onChangeText={setPassword} placeholder="Новый пароль" secureTextEntry />
          <Button title="Сохранить" onPress={submit} loading={busy} />
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, justifyContent: "center", backgroundColor: colors.bg },
});
