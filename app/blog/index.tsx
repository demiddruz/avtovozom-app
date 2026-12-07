import { Href, Redirect, useLocalSearchParams } from "expo-router";

/** Deep links /blog → tab so the bottom bar stays highlighted. */
export default function BlogIndexRedirect() {
  const params = useLocalSearchParams<{ section?: string; tag?: string; q?: string }>();
  const qs = new URLSearchParams();
  if (params.section) qs.set("section", String(params.section));
  if (params.tag) qs.set("tag", String(params.tag));
  if (params.q) qs.set("q", String(params.q));
  const suffix = qs.toString();
  return <Redirect href={(suffix ? `/(tabs)/blog?${suffix}` : "/(tabs)/blog") as Href} />;
}
