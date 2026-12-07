import { Redirect } from "expo-router";

/** Stack entry keeps deep links; UI lives under tabs so the bottom bar stays visible. */
export default function AuthLoginRedirect() {
  return <Redirect href="/(tabs)/login" />;
}
