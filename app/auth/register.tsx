import { router } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";

import { api } from "../../src/api/client";
import { saveTokens } from "../../src/auth/storage";
import { useAuth } from "../../src/auth/AuthContext";
import { PdConsent } from "../../src/components/PdConsent";
import {processingConsentFields} from "../../src/lib/processingConsent";
import { Button, ErrorText, Input, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";
import { formatRuPhoneMask, normalizeRuPhoneDigits, phoneDigitsToApi } from "../../src/utils/phone";

export default function RegisterScreen() {
  const auth = useAuth();
  const [step, setStep] = useState<"form" | "code">("form");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("7");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pdConsent, setPdConsent] = useState(false);
  const [termsAccepted,setTermsAccepted]=useState(false);

  const start = async () => {
    if (!pdConsent || !termsAccepted) {
      setError("Подтвердите согласие с политикой и пользовательским соглашением.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api.registerStart(email.trim(), phoneDigitsToApi(phoneDigits), fullName.trim(),processingConsentFields(pdConsent,termsAccepted));
      setStep("code");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.registerVerify(email.trim(), code.trim());
      if (res.access_token) {
        await saveTokens(res.access_token, res.refresh_token);
        await auth.refreshMe();
        router.replace("/(tabs)");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen><ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.brand}>Avtovozom</Text>
      <Text style={styles.title}>{step === "form" ? "Регистрация" : "Код из email"}</Text>
      <Text style={styles.lead}>
        {step === "form"
          ? "Создайте аккаунт, чтобы сохранять избранное и общаться с менеджером"
          : `Код отправлен на ${email.trim()}`}
      </Text>
      <View style={styles.card}>
        {step === "form" ? (
          <>
            <Input value={fullName} onChangeText={setFullName} placeholder="Имя" />
            <Input
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <Input
              value={formatRuPhoneMask(phoneDigits)}
              onChangeText={(v) => setPhoneDigits(normalizeRuPhoneDigits(v))}
              placeholder="Телефон"
              keyboardType="phone-pad"
            />
            <PdConsent checked={pdConsent} onChange={setPdConsent} termsChecked={termsAccepted} onTermsChange={setTermsAccepted}/>
            <Button title="Получить код" onPress={start} loading={busy} disabled={!pdConsent||!termsAccepted} />
          </>
        ) : (
          <>
            <Input value={code} onChangeText={setCode} placeholder="Код" keyboardType="number-pad" />
            <Button title="Подтвердить" onPress={verify} loading={busy} />
          </>
        )}
        <ErrorText>{error}</ErrorText>
      </View>
      <Pressable onPress={() => router.push("/(tabs)/login")}>
        <Text style={styles.linkMuted}>
          Уже есть аккаунт? <Text style={styles.link}>Войти</Text>
        </Text>
      </Pressable>
    </ScrollView></Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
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
  link: { color: colors.accent, fontWeight: "700" },
  linkMuted: { color: colors.muted, fontSize: 14, textAlign: "center", marginTop: 12 },
});
