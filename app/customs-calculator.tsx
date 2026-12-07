import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { api } from "../src/api/client";
import { Button, ErrorText, Input } from "../src/components/ui";
import { SegmentedControl } from "../src/components/SegmentedControl";
import { colors, radius, spacing } from "../src/theme/colors";
import { formatRub } from "../src/utils/format";

const ENGINE_TYPES = [
  { value: "gasoline", label: "Бензин" },
  { value: "diesel", label: "Дизель" },
  { value: "electric", label: "Электро" },
  { value: "hybrid", label: "Гибрид" },
] as const;

const AGE_OPTIONS = [
  { value: "new", label: "Новый" },
  { value: "1-3", label: "До 3 лет" },
  { value: "3-5", label: "3–5 лет" },
  { value: "5-7", label: "5–7 лет" },
  { value: "over_7", label: "Старше 7 лет" },
] as const;

const OWNER_OPTIONS = [
  { value: "individual", label: "Физлицо" },
  { value: "company", label: "Юрлицо" },
] as const;

const CURRENCIES = ["USD", "EUR", "CNY", "RUB"] as const;

const DEFAULT_FORM = {
  price: "10 000",
  currency: "USD",
  engine_capacity: "2000",
  engine_type: "gasoline",
  power: "150",
  age: "3-5",
  owner_type: "individual",
};

function formatGroupedNumber(raw: string) {
  const s = String(raw ?? "").replace(/\s/g, "").replace(",", ".");
  if (!s) return "";
  const neg = s.startsWith("-");
  const body = neg ? s.slice(1) : s;
  const [intPart, fracPart] = body.split(".");
  if (!/^\d*$/.test(intPart || "")) return String(raw ?? "");
  const grouped = (intPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const withFrac = fracPart != null && fracPart !== "" ? `${grouped}.${fracPart}` : grouped;
  return neg ? `-${withFrac}` : withFrac;
}

function parseGroupedNumber(raw: string) {
  const s = String(raw ?? "").replace(/\s/g, "").replace(",", ".").trim();
  if (!s) return "";
  if (!/^-?\d+(\.\d*)?$/.test(s)) return null;
  return s.replace(/\.$/, "");
}

type CalcSummary = {
  clearance_fee_rub?: number;
  duty_rub?: number;
  utilization_fee_rub?: number;
  total_rub?: number;
};

export default function CustomsCalculatorScreen() {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isElectric = form.engine_type === "electric";

  const submit = async () => {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const priceRaw = parseGroupedNumber(form.price);
      if (!priceRaw || !(Number(priceRaw) > 0)) {
        setError("Укажите стоимость авто.");
        return;
      }
      const res = await api.customsEstimate({
        price: Number(priceRaw),
        currency: form.currency,
        engine_capacity: Number(form.engine_capacity),
        engine_type: form.engine_type,
        power: Number(form.power),
        age: form.age,
        owner_type: form.owner_type,
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ошибка");
    } finally {
      setBusy(false);
    }
  };

  const resetForm = () => {
    setForm(DEFAULT_FORM);
    setResult(null);
    setError("");
  };

  const summary = (result?.summary as CalcSummary | undefined) ?? null;
  const isCompany = result?.primary_mode === "ctp";
  const disclaimer = result?.disclaimer ? String(result.disclaimer) : "";

  const heroLead = useMemo(
    () => "Пошлина, акциз и утильсбор по ставкам ФТС. Оценка за минуту — точная сумма в договоре.",
    []
  );

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Калькулятор растаможки</Text>
      <Text style={styles.lead}>{heroLead}</Text>

      <View style={styles.card}>
        <Text style={styles.label}>Стоимость авто</Text>
        <Input
          value={form.price}
          onChangeText={(v) => {
            const next = parseGroupedNumber(v);
            if (next === null) return;
            setForm((p) => ({ ...p, price: formatGroupedNumber(next) }));
          }}
          placeholder="Стоимость"
          keyboardType="decimal-pad"
        />

        <Text style={styles.label}>Валюта</Text>
        <View style={styles.chipRow}>
          {CURRENCIES.map((c) => (
            <Pressable
              key={c}
              style={[styles.chip, form.currency === c && styles.chipOn]}
              onPress={() => setForm((p) => ({ ...p, currency: c }))}
            >
              <Text style={[styles.chipText, form.currency === c && styles.chipTextOn]}>{c}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>{isElectric ? "Объём ДВС, см³" : "Объём двигателя, см³"}</Text>
        <Input
          value={form.engine_capacity}
          onChangeText={(v) => setForm((p) => ({ ...p, engine_capacity: v }))}
          placeholder="Объём"
          keyboardType="numeric"
        />
        {isElectric ? (
          <Text style={styles.hint}>Для электромобиля укажите 0 — рабочего объёма ДВС нет.</Text>
        ) : null}

        <Text style={styles.label}>Мощность, л.с.</Text>
        <Input
          value={form.power}
          onChangeText={(v) => setForm((p) => ({ ...p, power: v }))}
          placeholder="Мощность"
          keyboardType="numeric"
        />

        <SegmentedControl
          label="Тип двигателя"
          value={form.engine_type}
          options={[...ENGINE_TYPES]}
          onChange={(t) =>
            setForm((p) => {
              if (t === "electric") return { ...p, engine_type: t, engine_capacity: "0" };
              if (p.engine_type === "electric" && (p.engine_capacity === "0" || p.engine_capacity === "")) {
                return { ...p, engine_type: t, engine_capacity: "2000" };
              }
              return { ...p, engine_type: t };
            })
          }
        />

        <SegmentedControl
          label="Возраст"
          value={form.age}
          options={[...AGE_OPTIONS]}
          onChange={(v) => setForm((p) => ({ ...p, age: v }))}
        />

        <SegmentedControl
          label="Кто ввозит"
          value={form.owner_type}
          options={[...OWNER_OPTIONS]}
          onChange={(v) => setForm((p) => ({ ...p, owner_type: v }))}
        />

        <View style={styles.actions}>
          <Button title="Сбросить" variant="secondary" onPress={resetForm} />
          <Button title={busy ? "Считаем…" : "Рассчитать"} onPress={submit} loading={busy} />
        </View>
      </View>

      <ErrorText>{error}</ErrorText>

      {summary ? (
        <View style={styles.resultCard}>
          <Text style={styles.resultEyebrow}>Платежи при ввозе</Text>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Таможенное оформление</Text>
            <Text style={styles.resultVal}>{formatRub(summary.clearance_fee_rub as number)}</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>
              {isCompany ? "Пошлина, акциз и НДС (оценка)" : "Таможенная пошлина"}
            </Text>
            <Text style={styles.resultVal}>{formatRub(summary.duty_rub as number)}</Text>
          </View>
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>Утилизационный сбор</Text>
            <Text style={styles.resultVal}>{formatRub(summary.utilization_fee_rub as number)}</Text>
          </View>
          <View style={[styles.resultRow, styles.resultTotal]}>
            <Text style={styles.resultTotalLabel}>Итого</Text>
            <Text style={styles.resultTotalVal}>{formatRub(summary.total_rub as number)}</Text>
          </View>
          {disclaimer ? <Text style={styles.disclaimer}>{disclaimer}</Text> : null}
          <View style={styles.next}>
            <Button title="Показать авто" onPress={() => router.push("/(tabs)/catalog")} />
            <Button title="В заявку" variant="secondary" onPress={() => router.push("/request-quote")} />
          </View>
        </View>
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.resultEyebrow}>Платежи при ввозе</Text>
          <Text style={styles.lead}>
            Заполните параметры и нажмите «Рассчитать» — здесь появится оценка пошлин и утильсбора.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: "800", color: colors.text },
  lead: { fontSize: 14, color: colors.muted, lineHeight: 20, marginBottom: 4 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  label: { fontSize: 13, fontWeight: "600", color: colors.muted, marginBottom: 8, marginTop: 8 },
  hint: { fontSize: 12, color: colors.muted, marginTop: -4, marginBottom: 8 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: "700", color: colors.text },
  chipTextOn: { color: colors.textOnDark },
  actions: { gap: 8, marginTop: spacing.md },
  resultCard: {
    backgroundColor: colors.ink,
    borderRadius: radius.card,
    padding: spacing.lg,
    gap: 10,
  },
  resultEyebrow: { fontSize: 12, fontWeight: "700", color: colors.accent, textTransform: "uppercase" },
  resultRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  resultLabel: { flex: 1, fontSize: 14, color: colors.mutedOnDark },
  resultVal: { fontSize: 14, fontWeight: "700", color: colors.textOnDark },
  resultTotal: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderDark,
    paddingTop: 10,
    marginTop: 4,
  },
  resultTotalLabel: { fontSize: 16, fontWeight: "800", color: colors.textOnDark },
  resultTotalVal: { fontSize: 18, fontWeight: "800", color: colors.textOnDark },
  disclaimer: { fontSize: 12, color: colors.mutedOnDark, lineHeight: 18, marginTop: 4 },
  next: { gap: 8, marginTop: 8 },
  placeholder: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 8,
  },
});
