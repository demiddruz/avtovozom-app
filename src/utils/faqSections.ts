export const FAQ_SECTIONS = [
  { id: "all", label: "Все вопросы", mobileLabel: "Все" },
  { id: "general", label: "Общие вопросы", mobileLabel: "Общее" },
  { id: "china", label: "Доставка из Китая", mobileLabel: "Китай" },
  { id: "korea", label: "Доставка из Кореи", mobileLabel: "Корея" },
  { id: "customs", label: "Растаможка и платежи", mobileLabel: "Таможня" },
  { id: "payment", label: "Оплата и договор", mobileLabel: "Оплата" },
  { id: "warranty", label: "Гарантия и сервис", mobileLabel: "Гарантия" },
] as const;

export const FAQ_SECTION_DEFAULT = "general";

export function faqSectionTabLabel(section: { mobileLabel?: string; label?: string }) {
  return section.mobileLabel || section.label || "";
}

export function normalizeFaqSection(value: string | null | undefined): string {
  const raw = String(value || "").trim().toLowerCase();
  const ids = FAQ_SECTIONS.map((s) => s.id).filter((id) => id !== "all");
  return ids.includes(raw as typeof ids[number]) ? raw : FAQ_SECTION_DEFAULT;
}
