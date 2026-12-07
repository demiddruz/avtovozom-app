import { Href, router } from "expo-router";

/** Expo typed routes lag until Metro regenerates; cast keeps call sites clean. */
export function go(path: string) {
  router.push(path as Href);
}

export function goReplace(path: string) {
  router.replace(path as Href);
}
