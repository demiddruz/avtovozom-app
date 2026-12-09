import { useQuery } from "@tanstack/react-query";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Image } from "expo-image";
import { useLocalSearchParams, router, Stack } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { ActivityIndicator,
  useWindowDimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
  ViewToken } from "react-native";
import { Pressable } from "../../src/components/HapticPressable";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { go, goReplace } from "../../src/utils/nav";

import { api } from "../../src/api/client";
import type { BlogPostCard } from "../../src/api/blogTypes";
import type { CarPhoto } from "../../src/api/types";
import { useAuth } from "../../src/auth/AuthContext";
import { BlogCard } from "../../src/components/blog/BlogCard";
import { CarCard } from "../../src/components/CarCard";
import { PhotoViewer } from "../../src/components/PhotoViewer";
import { Button } from "../../src/components/ui";
import { TrimConfigSheet } from "../../src/components/TrimConfigSheet";
import { Card, Screen } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme/colors";
import {
  carKeySpecRows,
  hasTrimConfig,
  priceBreakdownDisplayRows,
  priceCourseLine,
} from "../../src/utils/carSpecs";
import { carShareUrl, formatRub, mediaSrc } from "../../src/utils/format";

const HERO_H = 280;

export default function CarDetailScreen() {
  const insets = useSafeAreaInsets();
  const {width} = useWindowDimensions();
  const galleryWidth = width - 24;
  const [viewerOpen,setViewerOpen] = useState(false);
  const { id } = useLocalSearchParams<{ id: string }>();
  const carId = Number(id);
  const { isAuthenticated } = useAuth();
  const [photoIndex, setPhotoIndex] = useState(0);
  const [favorited, setFavorited] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [trimOpen, setTrimOpen] = useState(false);
  const [breakdownExpanded, setBreakdownExpanded] = useState(false);
  const galleryRef = useRef<FlatList<CarPhoto>>(null);

  const query = useQuery({
    queryKey: ["car", carId],
    queryFn: () => api.getCar(carId),
  });

  const similarQuery = useQuery({
    queryKey: ["similar", carId, query.data?.brand_id, query.data?.model_id],
    enabled: Boolean(query.data),
    queryFn: () => {
      const p = new URLSearchParams();
      p.set("brand_id", String(query.data!.brand_id));
      p.set("model_id", String(query.data!.model_id));
      p.set("exclude_id", String(carId));
      p.set("limit", "6");
      p.set("photo_limit", "3");
      return api.getCars(p);
    },
  });

  const relatedBlogQuery = useQuery({
    queryKey: ["blog-related", query.data?.brand_id, query.data?.model_id],
    enabled: Boolean(query.data?.brand_id || query.data?.model_id),
    queryFn: () => api.getBlogRelated(query.data?.brand_id, query.data?.model_id, 3),
  });

  React.useEffect(() => {
    if (!isAuthenticated) return;
    api.getFavoriteIds().then((r) => setFavorited(r.car_ids.includes(carId))).catch(() => null);
  }, [carId, isAuthenticated]);

  const car = query.data;

  const share = async () => {
    if (!car) return;
    const url = carShareUrl(car);
    await Share.share({ title: car.title, message: `${car.title}\n${url}`, url });
  };

  const toggleFavorite = async () => {
    if (!isAuthenticated) {
      router.push("/(tabs)/login");
      return;
    }
    if (favorited) {
      await api.removeFavorite(carId);
      setFavorited(false);
    } else {
      await api.addFavorite(carId);
      setFavorited(true);
    }
  };

  const requestQuote = () => {
    // Единый экран заявки: город + комментарий; для гостя ещё контакты и согласие.
    router.push(`/request-quote?car_id=${carId}`);
  };

  const askQuestion = () => {
    const draft = `Здравствуйте! Вопрос по объявлению #${carId}: ${car?.title || ""}`.trim();
    if (isAuthenticated) {
      api
        .createRequest(carId, draft)
        .then((r) => {
          if (r.platform_chat_id) router.push(`/(tabs)/messages/${r.platform_chat_id}`);
          else router.push("/my-requests");
        })
        .catch((e) => alert(e.message));
    } else {
      router.push({
        pathname: "/(tabs)/messages/guest",
        params: { draft },
      });
    }
  };

  const specRows = useMemo(() => (car ? carKeySpecRows(car) : []), [car]);
  const breakdownRows = useMemo(() => (car ? priceBreakdownDisplayRows(car) : []), [car]);
  const courseLine = useMemo(() => (car ? priceCourseLine(car) : ""), [car]);

  const onGalleryScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const next = Math.round(x / galleryWidth);
    if (next !== photoIndex) setPhotoIndex(next);
  };

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const idx = viewableItems[0]?.index;
    if (typeof idx === "number") setPhotoIndex(idx);
  }).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 60 }).current;

  if (query.isError) return <Screen style={styles.center}><Text style={{padding:20,color:colors.muted}}>Не удалось загрузить автомобиль.</Text><Button title="Повторить" onPress={()=>query.refetch()}/></Screen>;
  if (query.isLoading || !car) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  const photos = [...(car.photos || [])].sort((a, b) => a.sort_order - b.sort_order);
  const price = car.estimated_total_rub ?? car.price_breakdown?.total_rub ?? car.rub_china;
  const desc = car.description?.trim() || "";
  const descLong = desc.length > 180;
  const totalRub = car.price_breakdown?.total_rub ?? car.estimated_total_rub;

  return (
    <View style={[styles.root, {paddingTop:insets.top}]}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>
        <View style={styles.heroWrap}>
          {photos.length ? (
            <FlatList
              ref={galleryRef}
              data={photos}
              keyExtractor={(p) => String(p.id)}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={onGalleryScroll}
              onViewableItemsChanged={onViewableItemsChanged}
              viewabilityConfig={viewabilityConfig}
              getItemLayout={(_, index) => ({ length: galleryWidth, offset: galleryWidth * index, index })}
              renderItem={({ item }) => (
                <Pressable accessibilityRole="button" accessibilityLabel="Открыть фото на весь экран" onPress={()=>setViewerOpen(true)}><Image source={{ uri: mediaSrc(item.storage_url) }} style={[styles.hero,{width:galleryWidth}]} contentFit="cover" /></Pressable>
              )}
            />
          ) : (
            <View style={[styles.hero, styles.heroEmpty,{width:galleryWidth}]} />
          )}
          {photos.length > 1 ? (
            <View style={styles.dots}>
              {photos.slice(0, 10).map((_: CarPhoto, i: number) => (
                <View key={i} style={[styles.dot, i === Math.min(photoIndex, 9) && styles.dotActive]} />
              ))}
              {photos.length > 10 ? (
                <Text style={styles.photoCount}>
                  {photoIndex + 1}/{photos.length}
                </Text>
              ) : null}
            </View>
          ) : null}
          <View style={[styles.heroBar, { paddingTop: spacing.sm }]}>
            <Pressable style={styles.iconBtn} onPress={() => router.back()} hitSlop={6}>
              <FontAwesome name="chevron-left" size={16} color="#fff" style={styles.backIcon} />
            </Pressable>
            <View style={styles.heroActions}>
              <Pressable style={styles.iconBtn} onPress={toggleFavorite}>
                <FontAwesome name={favorited ? "heart" : "heart-o"} size={18} color={favorited ? colors.danger : "#fff"} />
              </Pressable>
              <Pressable style={styles.iconBtn} onPress={share}>
                <FontAwesome name="share" size={18} color="#fff" />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.priceRow}>
            <Text style={styles.priceMain}>
              {price ? formatRub(price) : `${Math.round(car.price_cny).toLocaleString("ru-RU")} ¥`}
            </Text>
            <View style={styles.badgeNew}>
              <Text style={styles.badgeNewText}>
                {car.location_city ? `Под заказ · ${car.location_city}` : "Под заказ"}
              </Text>
            </View>
          </View>
          {car.estimated_total_rub || car.price_breakdown?.total_rub ? (
            <Text style={styles.priceHint}>Под ключ до Москвы, с растаможкой</Text>
          ) : null}

          <Text style={styles.title}>{car.title}</Text>
          <Text style={styles.subtitle}>
            {car.brand} {car.model}
            {car.generation ? ` · ${car.generation}` : ""}
          </Text>

          <Card style={styles.block}>
            <Text style={styles.blockTitle}>Характеристики</Text>
            {specRows.map((row) => (
              <View key={row.label} style={styles.factRow}>
                <Text style={styles.factLabel}>{row.label}</Text>
                <Text style={styles.factValue}>{row.value}</Text>
              </View>
            ))}
            {hasTrimConfig(car) ? (
              <Pressable style={styles.trimBtn} onPress={() => setTrimOpen(true)}>
                <Text style={styles.trimBtnText}>Полная комплектация</Text>
              </Pressable>
            ) : null}
          </Card>

          {breakdownRows.length ? (
            <Card style={styles.block}>
              <Pressable
                style={styles.breakdownToggle}
                onPress={() => setBreakdownExpanded((v) => !v)}
                accessibilityRole="button"
                accessibilityState={{ expanded: breakdownExpanded }}
              >
                <View style={styles.breakdownToggleText}>
                  <Text style={styles.blockTitleNoMargin}>Детализация цены в России</Text>
                  {!breakdownExpanded && courseLine ? (
                    <Text style={styles.courseLine} numberOfLines={2}>
                      {courseLine}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.breakdownChevron}>{breakdownExpanded ? "Свернуть" : "Показать"}</Text>
              </Pressable>

              {breakdownExpanded ? (
                <View style={styles.breakdownBody}>
                  {courseLine ? <Text style={styles.courseLine}>{courseLine}</Text> : null}
                  {breakdownRows.map((row) =>
                    row.type === "group" ? (
                      <View key={row.key} style={styles.breakGroup}>
                        <View style={styles.breakRow}>
                          <Text style={styles.breakLabel}>{row.label}</Text>
                          <Text style={styles.breakAmount}>{formatRub(row.amount)}</Text>
                        </View>
                        {row.children.map((child) => (
                          <View key={child.key} style={styles.breakSub}>
                            <Text style={styles.breakSubLabel}>{child.label}</Text>
                            <Text style={styles.breakSubAmount}>{formatRub(child.amount)}</Text>
                          </View>
                        ))}
                      </View>
                    ) : (
                      <View key={row.key} style={styles.breakRow}>
                        <Text style={styles.breakLabel}>{row.label}</Text>
                        <Text style={styles.breakAmount}>{formatRub(row.amount)}</Text>
                      </View>
                    )
                  )}
                  {totalRub != null ? (
                    <View style={styles.breakTotal}>
                      <Text style={styles.breakTotalLabel}>Итого</Text>
                      <Text style={styles.breakTotalAmount}>{formatRub(totalRub)}</Text>
                    </View>
                  ) : null}
                </View>
              ) : totalRub != null ? (
                <View style={styles.breakSummary}>
                  <Text style={styles.breakSummaryLabel}>Итого в Москве</Text>
                  <Text style={styles.breakSummaryAmount}>{formatRub(totalRub)}</Text>
                </View>
              ) : null}
            </Card>
          ) : courseLine ? (
            <Card style={styles.block}>
              <Text style={styles.blockTitle}>Детализация цены в России</Text>
              <Text style={styles.courseLine}>{courseLine}</Text>
            </Card>
          ) : null}

          {desc ? (
            <Card style={styles.block}>
              <Text style={styles.blockTitle}>Комментарий продавца</Text>
              <Text style={styles.desc} numberOfLines={descExpanded ? undefined : 4}>
                {desc}
              </Text>
              {descLong ? (
                <Pressable onPress={() => setDescExpanded((v) => !v)}>
                  <Text style={styles.readMore}>{descExpanded ? "Свернуть" : "Читать дальше"}</Text>
                </Pressable>
              ) : null}
            </Card>
          ) : null}

          {car.has_public_dealer_profile && car.created_by_user_id ? (
            <Pressable style={styles.dealerCard} onPress={() => router.push(`/dealer/${car.created_by_user_id}`)}>
              <View>
                <Text style={styles.dealerLabel}>Дилер</Text>
                <Text style={styles.dealerName}>Профиль продавца</Text>
              </View>
              <FontAwesome name="chevron-right" size={14} color={colors.muted} />
            </Pressable>
          ) : null}

          {relatedBlogQuery.data?.length ? (
            <View style={styles.similarSection}>
              <View style={styles.relatedHead}>
                <Text style={styles.blockTitleNoMargin}>
                  Читайте также{car.brand ? ` о ${car.brand}` : ""}
                </Text>
                <Pressable onPress={() => go("/blog")}>
                  <Text style={styles.relatedLink}>Весь блог</Text>
                </Pressable>
              </View>
              <View style={{ gap: 10, marginTop: spacing.sm }}>
                {relatedBlogQuery.data.map((post: BlogPostCard) => (
                  <BlogCard key={post.id} post={post} compact />
                ))}
              </View>
            </View>
          ) : null}

          {similarQuery.data?.items?.length ? (
            <View style={styles.similarSection}>
              <Text style={styles.blockTitle}>Похожие</Text>
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={similarQuery.data.items}
                keyExtractor={(c) => String(c.id)}
                contentContainerStyle={{ gap: 10, paddingVertical: 4 }}
                renderItem={({ item }) => (
                  <View style={{ width: (width - 44) / 2 }}>
                    <CarCard car={item} width={(width - 44) / 2} />
                  </View>
                )}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.sm }]}>
        <View style={styles.ctaRow}>
          <Pressable style={styles.ctaPrimary} onPress={requestQuote}>
            <Text style={styles.ctaPrimaryTitle}>Получить расчёт</Text>
          </Pressable>
          <Pressable style={styles.ctaSecondary} onPress={askQuestion}>
            <Text style={styles.ctaSecondaryTitle}>В чат</Text>
          </Pressable>
        </View>
        <Text style={styles.ctaNote}>Расчёт под ключ · бесплатная консультация</Text>
      </View>

      <PhotoViewer visible={viewerOpen} photos={photos.map(p=>({uri:mediaSrc(p.storage_url)}))} initialIndex={photoIndex} onClose={()=>setViewerOpen(false)}/>
      <TrimConfigSheet visible={trimOpen} car={car} onClose={() => setTrimOpen(false)} onAsk={askQuestion} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroWrap: { position: "relative", backgroundColor: colors.border, marginHorizontal:12, marginTop:12, borderRadius:20, overflow:"hidden" },
  hero: { height: HERO_H, backgroundColor: colors.border },
  heroEmpty: { backgroundColor: colors.border },
  dots: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.45)" },
  dotActive: { backgroundColor: "#fff", width: 18 },
  photoCount: { marginLeft: 6, color: "#fff", fontSize: 12, fontWeight: "700" },
  heroBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
  },
  heroActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(15,23,42,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
  // FontAwesome chevron-left glyph sits optically left of center in its box.
  backIcon: { transform: [{ translateX: 1.5 }] },
  body: { padding: spacing.lg, gap: spacing.md },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  priceMain: { flexShrink: 1, fontSize: 28, fontWeight: "700", color: colors.text },
  priceHint: { fontSize: 13, color: colors.muted, marginTop: 2 },
  badgeNew: {
    flexShrink: 1,
    maxWidth: "55%",
    backgroundColor: colors.bg,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeNewText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  title: { fontSize: 20, fontWeight: "800", color: colors.text, lineHeight: 26 },
  subtitle: { fontSize: 14, color: colors.muted },
  block: { marginTop: 4 },
  blockTitle: { fontSize: 17, fontWeight: "800", color: colors.text, marginBottom: spacing.sm },
  blockTitleNoMargin: { fontSize: 17, fontWeight: "800", color: colors.text },
  factRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  factLabel: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
  },
  factValue: {
    flexShrink: 0,
    maxWidth: "52%",
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
    textAlign: "right",
    lineHeight: 20,
  },
  trimBtn: {
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: colors.surfaceElevated,
  },
  trimBtnText: { fontSize: 14, fontWeight: "700", color: colors.text },
  breakdownToggle: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  breakdownToggleText: { flex: 1, gap: 4 },
  breakdownChevron: { fontSize: 13, fontWeight: "700", color: colors.accent, marginTop: 2 },
  breakdownBody: { marginTop: spacing.md },
  courseLine: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  breakGroup: { marginBottom: 4 },
  breakRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  breakLabel: { flex: 1, color: colors.muted, fontSize: 14, paddingRight: 8 },
  breakAmount: { color: colors.text, fontWeight: "600", fontSize: 14 },
  breakSub: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
    paddingLeft: 12,
  },
  breakSubLabel: { flex: 1, color: colors.muted, fontSize: 13, paddingRight: 8 },
  breakSubAmount: { color: colors.muted, fontSize: 13, fontWeight: "500" },
  breakTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    marginTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  breakTotalLabel: { fontSize: 15, fontWeight: "700", color: colors.text },
  breakTotalAmount: { fontSize: 16, fontWeight: "800", color: colors.text },
  breakSummary: {
    marginTop: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  breakSummaryLabel: { fontSize: 14, color: colors.muted },
  breakSummaryAmount: { fontSize: 16, fontWeight: "800", color: colors.text },
  desc: { fontSize: 15, lineHeight: 22, color: colors.text },
  readMore: { color: colors.accent, fontWeight: "600", marginTop: 8, fontSize: 14 },
  dealerCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dealerLabel: { fontSize: 12, color: colors.muted },
  dealerName: { fontSize: 16, fontWeight: "700", color: colors.text, marginTop: 2 },
  similarSection: { marginTop: 8 },
  relatedHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  relatedLink: { fontSize: 14, fontWeight: "700", color: colors.accent },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  ctaRow: { flexDirection: "row", gap: 8 },
  ctaPrimary: {
    flex: 1.2,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
  },
  ctaPrimaryTitle: { color: "#fff", fontSize: 15, fontWeight: "800" },
  ctaSecondary: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: "center",
    minHeight: 52,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.accentBorder,
  },
  ctaSecondaryTitle: { color: colors.accentHover, fontSize: 14, fontWeight: "800" },
  ctaNote: { marginTop: 8, fontSize: 12, color: colors.muted, textAlign: "center" },
});
