import * as LocalAuthentication from "expo-local-authentication";

export async function canUseBiometric(): Promise<boolean> {
  const hw = await LocalAuthentication.hasHardwareAsync();
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  return hw && enrolled;
}

export async function authenticateBiometric(reason = "Подтвердите вход"): Promise<boolean> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: reason,
    cancelLabel: "Отмена",
    disableDeviceFallback: false,
  });
  return result.success;
}
