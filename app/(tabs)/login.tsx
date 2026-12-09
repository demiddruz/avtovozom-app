import { router } from "expo-router";
import React, { useState } from "react";
import { KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../../src/auth/AuthContext";
import { AppLogo } from "../../src/components/AppLogo";
import { Button, ErrorText, Input, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await auth.login(email.trim(), password);
      router.replace("/(tabs)/profile");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка входа");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 12 : 0}
      >
        <ScrollView
          contentContainerStyle={[
            styles.container,
            { paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxl },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <AppLogo size="md" />
          <Text style={styles.title}>Вход</Text>
          <Text style={styles.lead}>Избранное, заказ отчетов, чаты по сделке и личный кабинет</Text>
          <View style={styles.card}>
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="Email или телефон"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="username"
              returnKeyType="next"
              importantForAutofill="yes"
            />
            <Input
              value={password}
              onChangeText={setPassword}
              placeholder="Пароль"
              secureTextEntry
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={submit}
              importantForAutofill="yes"
            />
            <ErrorText>{error}</ErrorText>
            <Button title="Войти" onPress={submit} loading={busy} />
          </View>
          <Pressable onPress={() => router.push("/auth/forgot")}>
            <Text style={styles.link}>Забыли пароль? Восстановить</Text>
          </Pressable>
          <Pressable onPress={() => router.push("/auth/register")}>
            <Text style={styles.linkMuted}>
              Нет аккаунта? <Text style={styles.linkInline}>Зарегистрироваться</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    paddingHorizontal: spacing.xxl,
    gap: spacing.sm,
  },
  title: { fontSize: 28, fontWeight: "800", color: colors.text, marginTop: spacing.md },
  lead: { fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  link: { color: colors.accent, fontWeight: "700", fontSize: 14, textAlign: "center", marginTop: 12 },
  linkInline: { color: colors.accent, fontWeight: "700" },
  linkMuted: { color: colors.muted, fontSize: 14, textAlign: "center", marginTop: 8 },
});
