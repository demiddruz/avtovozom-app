import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";

import { api } from "../../src/api/client";
import { Button, ErrorText, Input, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await api.passwordResetStart(email.trim());
      setMessage(res.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen style={styles.container}>
      <Text style={styles.brand}>Avtovozom</Text>
      <Text style={styles.title}>Сброс пароля</Text>
      <Text style={styles.lead}>Отправим ссылку на email. Откройте её в приложении или в браузере.</Text>
      <View style={styles.card}>
        <Input
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          autoCapitalize="none"
          keyboardType="email-address"
        />
        <Button title="Отправить ссылку" onPress={submit} loading={busy} />
        <ErrorText>{error}</ErrorText>
        {message ? <Text style={styles.ok}>{message}</Text> : null}
      </View>
      <Pressable onPress={() => router.push("/(tabs)/login")}>
        <Text style={styles.link}>Вернуться ко входу</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.xxl,
    gap: spacing.sm,
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  brand: { fontSize: 13, fontWeight: "800", color: colors.accent, letterSpacing: 0.4, textTransform: "uppercase" },
  title: { fontSize: 28, fontWeight: "800", color: colors.text },
  lead: { fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  ok: { color: colors.success, marginTop: 12, fontWeight: "600", lineHeight: 20 },
  link: { color: colors.accent, fontWeight: "700", fontSize: 14, textAlign: "center", marginTop: 12 },
});
