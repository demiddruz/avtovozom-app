import { useEffect } from "react";
import * as Linking from "expo-linking";
import { router } from "expo-router";

import { usePushNotifications } from "./notifications/push";

export function AppBootstrap() {
  usePushNotifications();

  useEffect(() => {
    const handleUrl = (url: string | null) => {
      if (!url) return;
      const parsed = Linking.parse(url);
      const token = parsed.queryParams?.token;
      if (parsed.path?.includes("reset-password") && token) {
        router.push(`/reset-password?token=${encodeURIComponent(String(token))}`);
        return;
      }
      const carMatch = parsed.path?.match(/catalog\/[^/]+\/[^/]+\/(\d+)/);
      if (carMatch) router.push(`/car/${carMatch[1]}`);
    };

    Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener("url", (e) => handleUrl(e.url));
    return () => sub.remove();
  }, []);

  return null;
}
