import AsyncStorage from "@react-native-async-storage/async-storage";

const GUEST_CHAT_TOKEN_KEY = "avt_guest_chat_token";

export async function getGuestChatToken(): Promise<string> {
  return ((await AsyncStorage.getItem(GUEST_CHAT_TOKEN_KEY)) || "").trim();
}

export async function setGuestChatToken(token: string): Promise<void> {
  const value = (token || "").trim();
  if (value) await AsyncStorage.setItem(GUEST_CHAT_TOKEN_KEY, value);
  else await AsyncStorage.removeItem(GUEST_CHAT_TOKEN_KEY);
}
