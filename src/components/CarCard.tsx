import { InterfaceIcon } from "./InterfaceIcon";
import { Image } from "expo-image";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import { Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  View } from "react-native";
import { Pressable } from "./HapticPressable";

import type { Car, CarPhoto } from "../api/types";
import { formatRubShort, mediaSrc } from "../utils/format";
import { colors, radius } from "../theme/colors";

const COL_GAP = 10;
const H_PAD = 12;
const CARD_W = (Dimensions.get("window").width - H_PAD * 2 - COL_GAP) / 2;

export function CarCard({
  car,
  favorited,
  onToggleFavorite,
  width = CARD_W,
}: {
  car: Car;
  favorited?: boolean;
  onToggleFavorite?: () => void;
  width?: number;
}) {
  const photos = [...(car.photos || [])].sort((a, b) => a.sort_order - b.sort_order);
  const [photoIndex, setPhotoIndex] = useState(0);
  const swipingRef = useRef(false);
  const price = car.estimated_total_rub ?? car.rub_china;
  const metaParts = [
    String(car.year),
    car.mileage_km ? `${car.mileage_km.toLocaleString("ru-RU")} км` : null,
    car.horsepower ? `${car.horsepower} л.с.` : null,
  ].filter(Boolean);

  const openCar = () => {
    if (swipingRef.current) return;
    router.push(`/car/${car.id}`);
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    setPhotoIndex(next);
    // allow press shortly after swipe settles
    setTimeout(() => {
      swipingRef.current = false;
    }, 80);
  };

  return (
    <View style={[styles.card, { width }]}>
      <View style={[styles.imageWrap, { width }]}>
        {photos.length > 1 ? (
          <FlatList
            data={photos}
            keyExtractor={(p) => String(p.id)}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            onScrollBeginDrag={() => {
              swipingRef.current = true;
            }}
            onMomentumScrollEnd={onScrollEnd}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            renderItem={({ item }: { item: CarPhoto }) => (
              <Pressable onPress={openCar}>
                <Image
                  source={{ uri: mediaSrc(item.storage_url) }}
                  style={{ width, aspectRatio: 4 / 3 }}
                  contentFit="cover"
                />
              </Pressable>
            )}
          />
        ) : (
          <Pressable onPress={openCar} style={styles.imagePress}>
            <Image
              source={{ uri: mediaSrc(photos[0]?.storage_url) }}
              style={styles.image}
              contentFit="cover"
            />
          </Pressable>
        )}
        {photos.length > 1 ? (
          <View style={[styles.dots, { pointerEvents: "none" }]}>
            {photos.slice(0, 5).map((_, i) => (
              <View key={i} style={[styles.dot, i === photoIndex && styles.dotActive]} />
            ))}
          </View>
        ) : null}
        {onToggleFavorite ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation?.();
              onToggleFavorite();
            }}
            style={styles.favBtn}
            hitSlop={8}
          >
            <InterfaceIcon name={favorited ? "favoritesFill" : "favorites"} size={18} color={favorited ? colors.danger : "#fff"} />
          </Pressable>
        ) : null}
      </View>
      <Pressable onPress={openCar} style={styles.body}>
        <View style={styles.priceRow}>
          <Text style={styles.price}>
            {price ? formatRubShort(price) : `${Math.round(car.price_cny).toLocaleString("ru-RU")} ¥`}
          </Text>
          {car.estimated_total_rub ? <Text style={styles.priceHint}>под ключ</Text> : null}
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {car.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {metaParts.join(" · ")}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: COL_GAP,
  },
  imageWrap: {
    borderRadius: radius.card,
    overflow: "hidden",
    backgroundColor: colors.border,
    aspectRatio: 4 / 3,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  imagePress: { width: "100%", height: "100%" },
  image: { width: "100%", height: "100%" },
  dots: {
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
  },
  dot: { width: 5, height: 5, borderRadius: 2.5, backgroundColor: "rgba(255,255,255,0.45)" },
  dotActive: { backgroundColor: "#fff", width: 12 },
  favBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.overlay,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { paddingTop: 8, paddingHorizontal: 2, gap: 3 },
  priceRow: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", gap: 6 },
  price: { fontSize: 16, fontWeight: "800", color: colors.text },
  priceHint: { fontSize: 12, fontWeight: "600", color: colors.muted },
  title: { fontSize: 13, fontWeight: "600", color: colors.text, lineHeight: 17 },
  meta: { fontSize: 12, color: colors.muted },
});
