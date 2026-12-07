import type { Car } from "../api/types";
import { transmissionLabel } from "./catalogFilters";

export function formatTransmission(raw?: string | null): string {
  if (!raw) return "—";
  const map: Record<string, string> = {
    at: "Автомат",
    amt: "Робот",
    cvt: "Вариатор",
    mt: "Механика",
    auto: "Автомат",
    manual: "Механика",
  };
  const key = raw.toLowerCase();
  return map[key] || transmissionLabel(key) || raw;
}

export function formatFuel(raw?: string | null): string {
  if (!raw) return "—";
  const s = raw.toLowerCase();
  if (s.includes("бенз") || s.includes("gas")) return "Бензин";
  if (s.includes("диз") || s.includes("diesel")) return "Дизель";
  if (s.includes("гибрид") || s.includes("hybrid")) return "Гибрид";
  if (s.includes("электр") || s.includes("electric")) return "Электро";
  return raw;
}

type TrimItem = { name: string; value: string };

function trimItems(car: Car): TrimItem[] {
  const trim = car.trim as { param_sections?: Array<{ items?: TrimItem[] }> } | null;
  if (!trim?.param_sections) return [];
  const out: TrimItem[] = [];
  for (const sec of trim.param_sections) {
    for (const item of sec.items || []) {
      if (item?.name && item?.value) out.push(item);
    }
  }
  return out;
}

export function formatRuMonthYear(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const m = String(iso).match(/^(\d{4})-(\d{2})/);
  if (!m) return iso;
  return `${m[2]}.${m[1]}`;
}

function pickTrimParam(car: Car, name: string): string | null {
  const trim = car.trim as { param_sections?: Array<{ items?: Array<{ name: string; value: string }> }> } | null;
  if (!trim?.param_sections) return null;
  for (const sec of trim.param_sections) {
    for (const item of sec.items || []) {
      if (item?.name === name && item?.value) return item.value;
    }
  }
  return null;
}

export function carKeySpecRows(car: Car): Array<{ label: string; value: string }> {
  const trimEngine = pickTrimParam(car, "Двигатель");
  const trimDrive = pickTrimParam(car, "Привод");
  const driveDisplay = (car.drive_type || "").trim() || trimDrive || "—";
  const engineLabel =
    trimEngine ||
    (car.engine_volume_cc > 0 ? `${car.engine_volume_cc.toLocaleString("ru-RU")} см³` : null) ||
    car.fuel_type ||
    "—";
  const powerLabel =
    car.horsepower != null && car.horsepower > 0
      ? `${car.horsepower.toLocaleString("ru-RU")} л.с.`
      : "—";
  const mileageLabel = car.mileage_km ? `${car.mileage_km.toLocaleString("ru-RU")} км` : "—";
  const registrationLabel = formatRuMonthYear(car.registration_date) || "—";

  return [
    { label: "Двигатель", value: engineLabel },
    { label: "Мощность", value: powerLabel },
    { label: "Дата регистрации", value: registrationLabel },
    { label: "Топливо", value: formatFuel(car.fuel_type) },
    { label: "Пробег", value: mileageLabel },
    { label: "Цвет кузова", value: car.body_color_label || "—" },
    { label: "Привод", value: driveDisplay },
    { label: "КПП", value: car.transmission || "—" },
  ];
}

export function hasTrimConfig(car: Car): boolean {
  const trim = car.trim as { sections?: unknown[]; param_sections?: unknown[] } | null;
  return Boolean(trim?.sections?.length || trim?.param_sections?.length);
}

export function carSpecTiles(car: Car) {
  const engineVol = car.engine_volume_cc > 0 ? `${(car.engine_volume_cc / 1000).toFixed(1)} л` : null;
  const fuel = formatFuel(car.fuel_type);
  const drive = pickTrimParam(car, "Привод") || pickTrimParam(car, "Тип привода");
  return [
    {
      key: "power",
      icon: "bolt" as const,
      value: car.horsepower ? `${car.horsepower} л.с.` : "—",
      label: engineVol && fuel !== "—" ? `${engineVol}, ${fuel}` : fuel,
    },
    {
      key: "trans",
      icon: "cog" as const,
      value: formatTransmission(car.transmission),
      label: "Коробка",
    },
    {
      key: "drive",
      icon: "road" as const,
      value: drive || "—",
      label: "Привод",
    },
    {
      key: "color",
      icon: "tint" as const,
      value: car.body_color_label || "—",
      label: car.mileage_km ? `${car.mileage_km.toLocaleString("ru-RU")} км` : "Цвет",
    },
  ];
}

export function carDetailRows(car: Car): Array<{ label: string; value: string }> {
  const rows: Array<{ label: string; value: string }> = [];
  if (car.generation) rows.push({ label: "Поколение", value: car.generation });
  if (car.engine_volume_cc > 0) rows.push({ label: "Объём двигателя", value: `${car.engine_volume_cc} см³` });
  if (car.location_city) rows.push({ label: "Город", value: car.location_city });
  if (car.rub_china) rows.push({ label: "Цена в Китае", value: `${Math.round(car.rub_china).toLocaleString("ru-RU")} ₽` });

  const skip = new Set(["Двигатель", "Мощность", "Объём двигателя"]);
  for (const item of trimItems(car)) {
    if (skip.has(item.name)) continue;
    rows.push({ label: item.name, value: item.value });
  }
  return rows;
}

const CUSTOMS_BREAKDOWN_KEYS = ["clearance_fee", "duty", "utilization_fee"] as const;

export type BreakdownDisplayRow =
  | { type: "row"; key: string; label: string; amount: number }
  | {
      type: "group";
      key: string;
      label: string;
      amount: number;
      children: Array<{ key: string; label: string; amount: number }>;
    };

function sumBreakdownKeys(
  components: Array<{ key: string; amount_rub: number }>,
  keys: readonly string[]
): number {
  const set = new Set(keys);
  return components.reduce((sum, c) => (set.has(c.key) ? sum + Number(c.amount_rub || 0) : sum), 0);
}

/** Строки детализации как на сайте: таможенные платежи группой. */
export function priceBreakdownDisplayRows(car: Car): BreakdownDisplayRow[] {
  const components = car.price_breakdown?.components;
  if (!components?.length) return [];
  const customsKeys = new Set<string>(CUSTOMS_BREAKDOWN_KEYS);
  const rows: BreakdownDisplayRow[] = [];
  let customsInserted = false;
  for (const item of components) {
    if (customsKeys.has(item.key)) {
      if (!customsInserted) {
        const children = components
          .filter((c) => customsKeys.has(c.key))
          .map((c) => ({
            key: c.key,
            label: c.label,
            amount: Number(c.amount_rub),
          }));
        rows.push({
          type: "group",
          key: "customs",
          label: "Таможенные платежи",
          amount: sumBreakdownKeys(components, CUSTOMS_BREAKDOWN_KEYS),
          children,
        });
        customsInserted = true;
      }
      continue;
    }
    rows.push({
      type: "row",
      key: item.key,
      label: item.label,
      amount: Number(item.amount_rub),
    });
  }
  return rows;
}

/** @deprecated use priceBreakdownDisplayRows */
export function priceBreakdownRows(car: Car): Array<{ label: string; amount: number }> {
  return priceBreakdownDisplayRows(car).map((row) => ({ label: row.label, amount: row.amount }));
}

export function priceCourseLine(car: Car): string {
  if (car.price_cny == null) return "";
  const cny = `${Math.round(Number(car.price_cny)).toLocaleString("ru-RU")} ¥`;
  const guide = car.pricing_guide;
  if (!guide?.cbr_date || guide.cbr_rub_per_cny == null) return cny;
  const dateMatch = String(guide.cbr_date).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const dateLabel = dateMatch ? `${dateMatch[3]}.${dateMatch[2]}.${dateMatch[1]}` : guide.cbr_date;
  const rate = Number(guide.cbr_rub_per_cny);
  const rateLabel = Number.isFinite(rate)
    ? rate.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : String(guide.cbr_rub_per_cny);
  return `${cny} · курс ВТБ Онлайн на ${dateLabel}: 1 ¥ = ${rateLabel} ₽`;
}
