import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Manrope_400Regular,
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/manrope";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import "react-native-gesture-handler";
import "react-native-reanimated";

import { AuthProvider } from "../src/auth/AuthContext";
import { AppBootstrap } from "../src/AppBootstrap";
import { AnimatedSplash } from "../src/components/AnimatedSplash";
import { colors } from "../src/theme/colors";

SplashScreen.preventAutoHideAsync();

const FONT_WAIT_MS = 2500;

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 30_000 } },
});

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    ...FontAwesome.font,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });
  const [fontsTimedOut, setFontsTimedOut] = useState(false);
  const [iconsReady, setIconsReady] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    FontAwesome.loadFont()
      .then(() => {
        if (active) setIconsReady(true);
      })
      .catch(() => {
        if (active) setIconsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setFontsTimedOut(true), FONT_WAIT_MS);
    return () => clearTimeout(t);
  }, []);

  const onSplashFinish = useCallback(() => {
    setSplashDone(true);
    SplashScreen.hideAsync().catch(() => undefined);
  }, []);

  const appReady = (fontsLoaded || fontsTimedOut) && iconsReady;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {appReady ? (
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <AppBootstrap />
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.header },
                headerTintColor: colors.headerText,
                headerTitleStyle: { fontFamily: "Manrope_700Bold", color: colors.headerText },
                headerShadowVisible: false,
                headerTitleAlign: "center",
                headerBackground: () => <View style={{ flex: 1, backgroundColor: colors.header }} />,
                contentStyle: { backgroundColor: colors.bg },
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="car/[id]" options={{ headerShown: false }} />
              <Stack.Screen name="auth/login" options={{ title: "Вход" }} />
              <Stack.Screen name="auth/register" options={{ title: "Регистрация" }} />
              <Stack.Screen name="auth/forgot" options={{ title: "Сброс пароля" }} />
              <Stack.Screen name="reset-password" options={{ title: "Новый пароль" }} />
              <Stack.Screen name="request-quote" options={{ title: "Заявка на расчёт" }} />
              <Stack.Screen name="customs-calculator" options={{ title: "Калькулятор" }} />
              <Stack.Screen name="faq" options={{ title: "FAQ" }} />
              <Stack.Screen name="delivery/china" options={{ title: "Доставка из Китая" }} />
              <Stack.Screen name="dealer/[id]" options={{ title: "Дилер" }} />
              <Stack.Screen name="my-requests" options={{ title: "Мои заявки" }} />
              <Stack.Screen name="garage/add" options={{ title: "Добавить автомобиль" }} />
              <Stack.Screen name="garage/vehicle/[id]" options={{ title: "Ваш автомобиль" }} />
              <Stack.Screen name="garage/service" options={{ title: "Обслуживание" }} />
              <Stack.Screen name="garage/staff" options={{ title: "Клиенты и обслуживание" }} />
              <Stack.Screen name="dealer-requests" options={{ title: "Заявки дилера" }} />
              <Stack.Screen name="blog/index" options={{ headerShown: false }} />
              <Stack.Screen name="blog/[slug]" options={{ headerShown: false, title: "Статья" }} />
              <Stack.Screen name="blog/authors/[slug]" options={{ title: "Автор" }} />
              <Stack.Screen name="blog/posts" options={{ title: "Мои публикации" }} />
              <Stack.Screen name="blog/write/[id]" options={{ title: "Редактор" }} />
              <Stack.Screen name="about" options={{ title: "О компании" }} />
              <Stack.Screen name="contacts" options={{ title: "Контакты" }} />
              <Stack.Screen name="privacy" options={{ title: "Политика ПДн" }} />
              <Stack.Screen name="terms" options={{ title: "Соглашение" }} />
            </Stack>
          </AuthProvider>
        </QueryClientProvider>
      ) : null}

      {!splashDone ? <AnimatedSplash ready={appReady} onFinish={onSplashFinish} /> : null}
    </View>
  );
}
