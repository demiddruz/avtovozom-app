import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

export function getApiBase(): string {
  let url =
    process.env.EXPO_PUBLIC_API_URL ??
    (Constants.expoConfig?.extra?.apiUrl as string | undefined) ??
    "https://api.avtovozom.com";
  url = url.replace(/\/$/, "");

  // Android-эмулятор: localhost — это сам эмулятор, не Mac. 10.0.2.2 = хост-машина.
  if (Platform.OS === "android" && !Device.isDevice && /localhost|127\.0\.0\.1/.test(url)) {
    url = url.replace("localhost", "10.0.2.2").replace("127.0.0.1", "10.0.2.2");
  }

  return url;
}

export function mediaSrc(u: string | null | undefined): string {
  if (!u) return "";
  const base = getApiBase();
  if (u.startsWith("http://") || u.startsWith("https://")) {
    return `${base}/media-proxy?url=${encodeURIComponent(u)}`;
  }
  return `${base}${u.startsWith("/") ? u : `/${u}`}`;
}

export function parseApiDetail(body: unknown): string {
  if (!body || typeof body !== "object") return "Ошибка запроса";
  const d = (body as { detail?: unknown }).detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) {
    return d
      .map((x) =>
        typeof x === "object" && x && "msg" in x ? String((x as { msg: string }).msg) : JSON.stringify(x)
      )
      .join("; ");
  }
  return "Ошибка запроса";
}

export function formatRub(n: number | null | undefined): string {
  if (n == null || Number.isNaN(Number(n))) return "—";
  return `${Number(n).toLocaleString("ru-RU", { maximumFractionDigits: 0 })} ₽`;
}

export function formatRubShort(n: number | null | undefined): string {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return "";
  if (v >= 1_000_000) {
    const mln = v / 1_000_000;
    return mln % 1 === 0 ? `${mln} млн ₽` : `${mln.toFixed(1).replace(".", ",")} млн ₽`;
  }
  return `${Math.round(v).toLocaleString("ru-RU")} ₽`;
}

export function carShareUrl(car: { id: number; brand_slug?: string; model_slug?: string }): string {
  const brand = car.brand_slug || "car";
  const model = car.model_slug || "model";
  return `https://avtovozom.com/catalog/${brand}/${model}/${car.id}`;
}
