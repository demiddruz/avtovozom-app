import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { api } from "../api/client";
import { PdConsent } from "./PdConsent";
import {processingConsentFields} from "../lib/processingConsent";
import { Button, ErrorText, Input } from "./ui";
import { colors, radius, spacing } from "../theme/colors";
import { formatRuPhoneMask, normalizeRuPhoneDigits, phoneDigitsToApi } from "../utils/phone";

export function DeliveryLeadForm({ source }: { source: string }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("7");
  const [comment, setComment] = useState(`Заявка: ${source}`);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pdConsent, setPdConsent] = useState(false);
  const [termsAccepted,setTermsAccepted]=useState(false);

  const submit = async () => {
    if (!pdConsent||!termsAccepted) {
      setError("Подтвердите согласие с политикой и пользовательским соглашением.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await api.createFreeformLead({
        ...processingConsentFields(pdConsent,termsAccepted),
        email: email.trim(),
        phone: phoneDigitsToApi(phoneDigits),
        full_name: fullName.trim(),
        comment: comment.trim(),
      });
      setMessage(res.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.formTitle}>Оставить заявку</Text>
      <Text style={styles.formLead}>Менеджер свяжется в чате приложения</Text>
      <Input value={fullName} onChangeText={setFullName} placeholder="Имя" />
      <Input value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" />
      <Input
        value={formatRuPhoneMask(phoneDigits)}
        onChangeText={(v) => setPhoneDigits(normalizeRuPhoneDigits(v))}
        placeholder="Телефон"
        keyboardType="phone-pad"
      />
      <Input value={comment} onChangeText={setComment} placeholder="Комментарий" multiline />
      <PdConsent checked={pdConsent} onChange={setPdConsent} termsChecked={termsAccepted} onTermsChange={setTermsAccepted}/>
      <Button title="Отправить" onPress={submit} loading={busy} disabled={!pdConsent||!termsAccepted} />
      <ErrorText>{error}</ErrorText>
      {message ? <Text style={styles.ok}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  formTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  formLead: { fontSize: 13, color: colors.muted, marginBottom: 8, marginTop: 4 },
  ok: { marginTop: 8, color: colors.success, fontWeight: "600" },
});
