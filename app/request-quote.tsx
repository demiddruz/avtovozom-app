import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Pressable } from "../src/components/HapticPressable";

import { api } from "../src/api/client";
import type { Car } from "../src/api/types";
import { saveTokens } from "../src/auth/storage";
import { useAuth } from "../src/auth/AuthContext";
import { PdConsent } from "../src/components/PdConsent";
import {processingConsentFields} from "../src/lib/processingConsent";
import { Button, ErrorText, Input, Screen } from "../src/components/ui";
import { colors, radius, spacing } from "../src/theme/colors";
import { formatRub, mediaSrc } from "../src/utils/format";
import { formatRuPhoneMask, normalizeRuPhoneDigits, phoneDigitsToApi } from "../src/utils/phone";

const NEXT_STEPS = [
  { n: "01", title: "Расчёт до вашего города", text: "В течение 2 часов в рабочее время" },
  { n: "02", title: "Подходящие варианты", text: "С фото и ключевыми параметрами" },
  { n: "03", title: "Чат с менеджером", text: "Сроки, доставка и условия" },
];

const BENEFITS = [
  "Расчёт стоимости до вашего города",
  "Подходящие варианты под задачу",
  "Чат с менеджером по заявке",
];

function packQuoteComment({ comment, city }: { comment: string; city: string }) {
  const parts: string[] = [];
  if (city.trim()) parts.push(`Город получения: ${city.trim()}`);
  const meta = parts.join("\n");
  const body = comment.trim();
  if (meta && body) return `${meta}\n\n${body}`;
  return meta || body;
}

export default function RequestQuoteScreen() {
  const { car_id } = useLocalSearchParams<{ car_id?: string }>();
  const carIdRaw = Array.isArray(car_id) ? car_id[0] : car_id;
  const carId = carIdRaw && /^\d+$/.test(carIdRaw) ? Number(carIdRaw) : null;
  const auth = useAuth();
  const [car, setCar] = useState<Car | null>(null);
  const [loadError, setLoadError] = useState("");
  const [step, setStep] = useState<"form" | "code" | "done">("form");
  const [fullName, setFullName] = useState(auth.me?.full_name ?? "");
  const [email, setEmail] = useState(auth.me?.email ?? "");
  const [phoneDigits, setPhoneDigits] = useState(normalizeRuPhoneDigits(auth.me?.phone ?? "7"));
  const [city, setCity] = useState("");
  const [comment, setComment] = useState(
    "Нужен расчёт под ключ до РФ. Прошу уточнить сроки и стоимость доставки."
  );
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingChatId, setPendingChatId] = useState<number | null>(null);
  const [pdConsent, setPdConsent] = useState(false);
  const [termsAccepted,setTermsAccepted]=useState(false);
  const needsConsent=!auth.isAuthenticated||!carId;

  useEffect(() => {
    if (!carId) return;
    setLoadError("");
    api
      .getCar(carId)
      .then(setCar)
      .catch(() => {
        setCar(null);
        setLoadError("Объявление не найдено или снято с публикации.");
      });
  }, [carId]);

  useEffect(() => {
    if (!auth.me) return;
    setFullName(auth.me.full_name || "");
    setEmail(auth.me.email || "");
    setPhoneDigits(normalizeRuPhoneDigits(auth.me.phone ?? "7"));
  }, [auth.me]);

  const submitAuthRequest = async () => {
    setBusy(true);
    setError("");
    try {
      const packed = packQuoteComment({ comment, city });
      if (carId) {
        const res = await api.createRequest(carId, packed);
        if (res.platform_chat_id) {
          router.replace(`/(tabs)/messages/${res.platform_chat_id}`);
        } else {
          router.replace("/my-requests");
        }
        return;
      }
      await api.createFreeformLead({
        ...processingConsentFields(pdConsent,termsAccepted),
        email: (auth.me?.email || email).trim().toLowerCase(),
        phone: phoneDigitsToApi(phoneDigits),
        full_name: (auth.me?.full_name || fullName).trim(),
        comment: packed,
      });
      setMessage("Заявка принята.");
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  const submitLead = async () => {
    if (needsConsent && (!pdConsent||!termsAccepted)) {
      setError("Подтвердите согласие с политикой и пользовательским соглашением.");
      return;
    }
    if (auth.isAuthenticated) {
      await submitAuthRequest();
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    try {
      const packed = packQuoteComment({ comment, city });
      if (carId) {
        const res = await api.createLead({
          ...processingConsentFields(pdConsent,termsAccepted),
          email: email.trim().toLowerCase(),
          phone: phoneDigitsToApi(phoneDigits),
          full_name: fullName.trim(),
          car_id: carId,
          comment: packed,
        });
        setMessage(res.message || "Заявка принята.");
        if (res.platform_chat_id != null) setPendingChatId(res.platform_chat_id);
        setStep("code");
      } else {
        const res = await api.createFreeformLead({
          ...processingConsentFields(pdConsent,termsAccepted),
          email: email.trim().toLowerCase(),
          phone: phoneDigitsToApi(phoneDigits),
          full_name: fullName.trim(),
          comment: packed,
        });
        setMessage(res.message || "Заявка принята.");
        setStep("done");
      }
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
      const res = await api.registerVerify(email.trim().toLowerCase(), code.trim());
      if (res.access_token) {
        await saveTokens(res.access_token, res.refresh_token);
        await auth.refreshMe();
      }
      setMessage(res.message || "Email подтверждён.");
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  const photo = car?.photos?.[0]?.storage_url;
  const price = car?.estimated_total_rub ?? car?.rub_china;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.heroTitle}>{carId ? "Расчёт под ключ" : "Заявка на подбор"}</Text>
        <Text style={styles.heroLead}>
          {carId
            ? "Оставьте контакты — пришлём смету до вашего города в течение 2 часов."
            : "Опишите, что ищете — вернёмся со сметой и вариантами в течение 2 часов."}
        </Text>

        {loadError ? <Text style={styles.alertDanger}>{loadError}</Text> : null}
        {error ? <ErrorText>{error}</ErrorText> : null}
        {message && step !== "form" ? <Text style={styles.alertOk}>{message}</Text> : null}

        {car && !loadError ? (
          <View style={styles.carPanel}>
            {photo ? (
              <Image source={{ uri: mediaSrc(photo) }} style={styles.carImg} contentFit="cover" />
            ) : (
              <View style={[styles.carImg, styles.carImgPlaceholder]} />
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.carTitle} numberOfLines={2}>
                {car.title}
              </Text>
              <Text style={styles.carPrice}>
                {price
                  ? `~${formatRub(price)}${car.estimated_total_rub ? " под ключ" : ""}`
                  : `${Math.round(car.price_cny).toLocaleString("ru-RU")} ¥`}
              </Text>
            </View>
          </View>
        ) : null}

        {step === "form" ? (
          <>
            <View style={styles.card}>
              {!auth.isAuthenticated ? (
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
                </>
              ) : (
                <Text style={styles.authedHint}>
                  Заявка от {auth.me?.full_name || auth.me?.email}. Ответ придёт в чат.
                </Text>
              )}
              <Input value={city} onChangeText={setCity} placeholder="Город получения" />
              <Input
                value={comment}
                onChangeText={setComment}
                placeholder="Комментарий"
                multiline
                style={styles.comment}
              />
              {needsConsent ? <PdConsent checked={pdConsent} onChange={setPdConsent} termsChecked={termsAccepted} onTermsChange={setTermsAccepted}/> : null}
              <Button
                title={carId ? "Получить расчёт" : "Отправить заявку"}
                onPress={submitLead}
                loading={busy}
                disabled={needsConsent && (!pdConsent||!termsAccepted)}
              />
              {!auth.isAuthenticated ? (
                <Pressable onPress={() => router.push("/(tabs)/login")} style={styles.loginLink}>
                  <Text style={styles.loginLinkText}>Уже есть аккаунт? Войти</Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.sideCard}>
              <Text style={styles.sideTitle}>Что будет дальше</Text>
              {NEXT_STEPS.map((s) => (
                <View key={s.n} style={styles.stepRow}>
                  <Text style={styles.stepN}>{s.n}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.stepTitle}>{s.title}</Text>
                    <Text style={styles.stepText}>{s.text}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.sideCard}>
              {BENEFITS.map((b) => (
                <Text key={b} style={styles.benefit}>
                  · {b}
                </Text>
              ))}
            </View>
          </>
        ) : null}

        {step === "code" ? (
          <View style={styles.card}>
            <Text style={styles.sideTitle}>Код из email</Text>
            <Text style={styles.heroLead}>Мы отправили код на {email.trim()}</Text>
            <Input value={code} onChangeText={setCode} placeholder="Код" keyboardType="number-pad" />
            <Button title="Подтвердить" onPress={verify} loading={busy} />
          </View>
        ) : null}

        {step === "done" ? (
          <View style={styles.card}>
            <Text style={styles.sideTitle}>Готово</Text>
            <Text style={styles.heroLead}>{message || "Заявка принята."}</Text>
            {pendingChatId ? (
              <Button title="Открыть чат" onPress={() => router.replace(`/(tabs)/messages/${pendingChatId}`)} />
            ) : null}
            <Button
              title={auth.isAuthenticated ? "Мои заявки" : "В каталог"}
              variant="secondary"
              onPress={() => router.replace(auth.isAuthenticated ? "/my-requests" : "/(tabs)/catalog")}
            />
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  heroTitle: { fontSize: 26, fontWeight: "800", color: colors.text },
  heroLead: { fontSize: 14, lineHeight: 20, color: colors.muted },
  alertDanger: {
    backgroundColor: colors.dangerBg,
    color: colors.danger,
    padding: 12,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  alertOk: {
    backgroundColor: colors.successBg,
    color: colors.success,
    padding: 12,
    borderRadius: radius.md,
    overflow: "hidden",
    fontWeight: "600",
  },
  carPanel: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    alignItems: "center",
  },
  carImg: { width: 96, height: 72, borderRadius: radius.sm, backgroundColor: colors.border },
  carImgPlaceholder: { backgroundColor: colors.chip },
  carTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  carPrice: { fontSize: 14, fontWeight: "700", color: colors.accent, marginTop: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  comment: { minHeight: 96, textAlignVertical: "top" },
  authedHint: { fontSize: 14, color: colors.muted, marginBottom: 12, lineHeight: 20 },
  loginLink: { marginTop: 12, alignItems: "center" },
  loginLinkText: { color: colors.accent, fontWeight: "700", fontSize: 14 },
  sideCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 10,
  },
  sideTitle: { fontSize: 16, fontWeight: "800", color: colors.text, marginBottom: 4 },
  stepRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  stepN: { fontSize: 14, fontWeight: "800", color: colors.accent, width: 28 },
  stepTitle: { fontSize: 14, fontWeight: "700", color: colors.text },
  stepText: { fontSize: 13, color: colors.muted, marginTop: 2 },
  benefit: { fontSize: 14, color: colors.text, lineHeight: 20 },
});
