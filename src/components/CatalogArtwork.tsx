import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { mediaSrc } from "../utils/format";
import { colors } from "../theme/colors";
import { brandMarks, modelThumbnails } from "./catalogAssets";
import type { CatalogTreeBrand } from "../api/types";

type Model = CatalogTreeBrand["models"][number];
export function brandOption(b: CatalogTreeBrand) {
  return { value: b.id, label: b.name, brandSlug: b.slug, image: b.logo_storage_url, count: b.listings_count };
}
export function modelOption(m: Model, b?: CatalogTreeBrand | null) {
  return { value: m.id, label: m.name, brandSlug: b?.slug, brandId: b?.id, modelSlug: m.slug, count: m.listings_count };
}

export function BrandMark({ slug, uri, label, compact = false }: {
  slug: string; uri?: string | null; label: string; compact?: boolean;
}) {
  const [failed, setFailed] = useState<string>();
  const local = brandMarks[slug];
  const source = local || (uri && failed !== uri ? { uri: mediaSrc(uri) } : null);
  if (!source) return compact ? null : <Text style={s.initial}>{label.slice(0, 2).toUpperCase()}</Text>;
  return <Image source={source} accessible={false} recyclingKey={slug} onError={() => setFailed(uri ?? "")}
    style={compact ? s.compact : s.mark} contentFit="contain" cachePolicy="memory-disk" />;
}

type ArtworkProps = { value: number; label: string; brandSlug?: string; image?: string | null; modelSlug?: string; count?: number; brandId?: number };
export function CatalogArtwork({ item }: { item: ArtworkProps }) {
  const { brandSlug, modelSlug, brandId, value, count } = item;
  const key = brandSlug + "-" + modelSlug;
  const bundled = modelSlug ? modelThumbnails[key] : undefined;
  // Future models get their own query when visible, including rare variants beyond the first brand page.
  const { data } = useQuery({
    queryKey: ["model-cover", brandId, value],
    enabled: Boolean(modelSlug && brandId && !bundled && count),
    staleTime: 30 * 60_000, retry: 1,
    queryFn: async () => {
      const cars = await api.getCars(new URLSearchParams({
        brand_id: String(brandId), model_id: String(value), limit: "5", photo_limit: "1",
      }));
      return cars.items.find(c => c.brand_id === brandId && c.model_id === value && c.photos?.[0]?.storage_url)?.photos?.[0].storage_url ?? null;
    },
  });
  const [failed, setFailed] = useState<string>();
  if (!brandSlug) return null;
  const photo = bundled || (modelSlug && data && failed !== data ? { uri: mediaSrc(data) } : null);
  if (photo) return <Image source={photo} style={s.model} accessible={false} recyclingKey={key} onError={() => setFailed(data ?? "")} contentFit="cover" />;
  return <View style={s.badge}><BrandMark slug={brandSlug} uri={item.image} label={item.label}/></View>;
}
const s = StyleSheet.create({
  badge: { width: 62, height: 50, alignItems: "center", justifyContent: "center", borderRadius: 15, backgroundColor: colors.surface },
  initial: { color: colors.muted, fontSize: 15, fontFamily: "Manrope_700Bold" },
  mark: { width: 46, height: 34 }, compact: { width: 23, height: 20 },
  model: { width: 90, height: 60, backgroundColor: colors.bg, borderRadius: 13 },
});
