import { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Avtovozom",
  slug: "avtovozom-app",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "avtovozom",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  splash: {
    image: "./assets/images/logo-white.png",
    resizeMode: "contain",
    backgroundColor: "#0f172a",
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.avtovozom.app",
    associatedDomains: ["applinks:avtovozom.com"],
    infoPlist: {
      NSFaceIDUsageDescription: "Для быстрого входа в профиль и сообщения.",
      NSCameraUsageDescription: "Для отправки фото в чат.",
      NSPhotoLibraryUsageDescription: "Для отправки фото в чат.",
    },
  },
  android: {
    package: "com.avtovozom.app",
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#0f172a",
    },
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: [
          { scheme: "https", host: "avtovozom.com", pathPrefix: "/reset-password" },
          { scheme: "https", host: "avtovozom.com", pathPrefix: "/catalog" },
          { scheme: "avtovozom" },
          // Expo dev launcher redirect (used by `npx expo run:android`).
          // Expected intent: com.avtovozom.app://expo-development-client/?url=...
          { scheme: "com.avtovozom.app", host: "expo-development-client" },
          // Allow the same scheme for general deep links.
          { scheme: "com.avtovozom.app" },
        ],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  plugins: [
    "expo-router",
    "expo-asset",
    [
      "expo-font",
      {
        fonts: [
          "./node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/FontAwesome.ttf",
        ],
      },
    ],
    "expo-secure-store",
    [
      "expo-notifications",
      { icon: "./assets/images/icon.png", color: "#0ea5e9" },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "Разрешите доступ к фото для отправки в чат.",
        cameraPermission: "Разрешите доступ к камере для отправки фото в чат.",
      },
    ],
  ],
  experiments: { typedRoutes: true },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000",
    eas: { projectId: process.env.EAS_PROJECT_ID ?? "" },
  },
});
