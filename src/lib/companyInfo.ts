/** Публичные данные компании — синхрон с web/lib/companyInfo.js */

export const COMPANY = {
  brandName: "Автовозом",
  legalName: "ООО «АВТОВОЗОМ»",
  inn: "7751397465",
  ogrn: "1267700278416",
  kpp: "775101001",
  address: "г. Москва, Прокшинский пр. 11",
  city: "Москва",
  phone: "+7 (910) 008-47-04",
  email: "noreply@avtovozom.com",
  telegramUrl: "https://t.me/avtovozom",
  telegramHandle: "@avtovozom",
  maxUrl: "https://max.ru/channel_avtovozom",
  maxHandle: "@channel_avtovozom",
  privacyUrl: "https://avtovozom.com/privacy",
  termsUrl: "https://avtovozom.com/terms",
};

/** tel:+7... для Linking.openURL */
export function phoneHref(phone = COMPANY.phone): string {
  const raw = String(phone || "").trim();
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 11 && digits.startsWith("7")) return `tel:+${digits}`;
  if (digits.length === 10) return `tel:+7${digits}`;
  return raw.startsWith("+") ? `tel:${raw}` : `tel:+${digits}`;
}
