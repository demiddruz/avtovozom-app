import type { CatalogFilters } from "../api/types";

const CURRENT_YEAR = new Date().getFullYear();

export const EMPTY_CATALOG_FILTERS: CatalogFilters = {
  brandId: null,
  modelId: null,
  generationId: null,
  q: "",
  yearFrom: null,
  yearTo: null,
  hpTo: null,
  mileageTo: null,
  fuelType: null,
  transmission: null,
  rubFrom: null,
  rubTo: null,
  sort: "date_desc",
};

export const SORT_OPTIONS = [
  { value: "date_desc", label: "Сначала новые" },
  { value: "date_asc", label: "Сначала старые" },
  { value: "price_asc", label: "Дешевле" },
  { value: "price_desc", label: "Дороже" },
];

export const TRANSMISSION_OPTIONS = [
  { value: "at", label: "Автомат" },
  { value: "amt", label: "Робот" },
  { value: "cvt", label: "Вариатор" },
  { value: "mt", label: "Механика" },
];

/** Годы «от» — только наступившие (без будущего года из CURRENT_YEAR + 1). */
export const YEAR_FROM_OPTIONS = Array.from({ length: CURRENT_YEAR - 1999 }, (_, i) => {
  const y = CURRENT_YEAR - i;
  return { value: y, label: `от ${y}` };
});

export const HP_TO_OPTIONS = [100, 120, 140, 150, 160, 180, 200, 220, 250, 300, 350, 400].map((hp) => ({
  value: hp,
  label: `до ${hp.toLocaleString("ru-RU")} л.с.`,
}));

export const MILEAGE_TO_OPTIONS = [
  25_000, 30_000, 35_000, 40_000, 50_000, 60_000, 70_000, 80_000, 100_000, 120_000, 150_000,
].map((km) => ({
  value: km,
  label: `до ${km.toLocaleString("ru-RU")} км`,
}));

export const FUEL_TYPE_OPTIONS = [
  { value: "gasoline", label: "Бензин" },
  { value: "hybrid", label: "Гибрид" },
  { value: "electric", label: "Электро" },
];

export const RUB_TO_PRESETS = [
  { value: 1_000_000, label: "до 1 млн ₽" },
  { value: 1_500_000, label: "до 1,5 млн ₽" },
  { value: 2_000_000, label: "до 2 млн ₽" },
  { value: 3_000_000, label: "до 3 млн ₽" },
  { value: 5_000_000, label: "до 5 млн ₽" },
];

export function filtersToSearchParams(filters: CatalogFilters, page = 1, limit = 20): URLSearchParams {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  params.set("photo_limit", "3");
  params.set("sort", filters.sort);
  if (filters.q) params.set("q", filters.q);
  if (filters.brandId) params.set("brand_id", String(filters.brandId));
  if (filters.modelId) params.set("model_id", String(filters.modelId));
  if (filters.generationId) params.set("generation_id", String(filters.generationId));
  if (filters.yearFrom) params.set("year_from", String(filters.yearFrom));
  if (filters.yearTo) params.set("year_to", String(filters.yearTo));
  if (filters.hpTo) params.set("hp_to", String(filters.hpTo));
  if (filters.mileageTo) params.set("mileage_to", String(filters.mileageTo));
  if (filters.fuelType) params.set("fuel_type", filters.fuelType);
  if (filters.transmission) params.set("transmission", filters.transmission);
  if (filters.rubFrom) params.set("rub_from", String(filters.rubFrom));
  if (filters.rubTo) params.set("rub_to", String(filters.rubTo));
  return params;
}

export function transmissionLabel(value: string): string | null {
  return TRANSMISSION_OPTIONS.find((t) => t.value === value)?.label ?? null;
}

export function hasActiveFilters(f: CatalogFilters): boolean {
  return Boolean(
    f.q ||
      f.brandId ||
      f.modelId ||
      f.generationId ||
      f.yearFrom ||
      f.yearTo ||
      f.hpTo ||
      f.mileageTo ||
      f.fuelType ||
      f.transmission ||
      f.rubFrom ||
      f.rubTo
  );
}

export function activeFilterCount(f: CatalogFilters): number {
  return (
    Number(Boolean(f.brandId)) +
    Number(Boolean(f.modelId)) +
    Number(Boolean(f.generationId)) +
    Number(Boolean(f.yearFrom)) +
    Number(Boolean(f.yearTo)) +
    Number(Boolean(f.hpTo)) +
    Number(Boolean(f.mileageTo)) +
    Number(Boolean(f.fuelType)) +
    Number(Boolean(f.transmission)) +
    Number(Boolean(f.rubFrom)) +
    Number(Boolean(f.rubTo))
  );
}
