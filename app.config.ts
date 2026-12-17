import { ExpoConfig, ConfigContext } from "expo/config";

function pushProjectId(config: Partial<ExpoConfig>) {
  if (process.env.EAS_PROJECT_ID?.trim() && process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim()
      && process.env.EAS_PROJECT_ID.trim() !== process.env.EXPO_PUBLIC_EAS_PROJECT_ID.trim()) {
    throw new Error("Conflicting Avtovozom Expo project IDs.");
  }
  const id = [process.env.EAS_PROJECT_ID, process.env.EXPO_PUBLIC_EAS_PROJECT_ID, config.extra?.eas?.projectId]
    .find((value) => typeof value === "string" && value.trim())?.trim();
  if (id && !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) {
    throw new Error("EAS_PROJECT_ID must be the Avtovozom Expo project UUID.");
  }
  if (!id && process.env.AVTOVOZOM_REQUIRE_PUSH === "1") {
    throw new Error("Missing EAS_PROJECT_ID for the Avtovozom push build.");
  }
  return id;
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "Avtovozom",
  slug: "avtovozom-app",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon-winter-2026-v4.png",
  scheme: "avtovozom",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  splash: {
    resizeMode: "contain",
    backgroundColor: "#f1f5f9",
  },
  ios: {
    appleTeamId: "RQ8WGC785X",
    supportsTablet: true,
    buildNumber: "5",
    bundleIdentifier: "com.avtovozom.app",
    entitlements: { "aps-environment": process.env.AVTOVOZOM_APNS_MODE === "development" ? "development" : "production" },
    associatedDomains: ["applinks:avtovozom.com"],
    infoPlist: {
      NSFaceIDUsageDescription: "Для быстрого входа в профиль и сообщения.",
      NSCameraUsageDescription: "Для отправки фото в чат.",
      NSPhotoLibraryUsageDescription: "Выберите фото автомобиля, аватар или вложение в чат.",
      ITSAppUsesNonExemptEncryption: false,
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
    "./plugins/withXcodeFmtCompat",
    "./plugins/withDriveFeedback",
    ["expo-splash-screen", { backgroundColor: "#f1f5f9" }],
    "expo-router",
    "expo-asset",
    "expo-font",
    "expo-secure-store",
    [
      "expo-notifications",
      { icon: "./assets/images/icon.png", color: "#0ea5e9", mode: process.env.AVTOVOZOM_APNS_MODE === "development" ? "development" : "production" },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "Выберите фото автомобиля, аватар или вложение в чат.",
        cameraPermission: "Разрешите доступ к камере для отправки фото в чат.",
      },
    ],
  ],
  experiments: { typedRoutes: true },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "https://api.avtovozom.com",
    eas: { projectId: pushProjectId(config) },
  },
});
