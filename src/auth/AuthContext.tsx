import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AppState, AppStateStatus } from "react-native";

import { api } from "../api/client";
import { disconnectPush } from "../notifications/registration";
import type { Me } from "../api/types";
import { authenticateBiometric, canUseBiometric } from "./biometric";
import {
  clearTokens,
  getRefreshToken,
  isBiometricEnabled,
  isSessionUnlocked,
  lockSession,
  markUnlocked,
  saveTokens,
  setBiometricEnabled,
  shouldRequireBiometric,
} from "./storage";

type AuthContextValue = {
  me: Me | null;
  loading: boolean;
  isAuthenticated: boolean;
  locked: boolean;
  biometricAvailable: boolean;
  biometricEnabled: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  unlock: () => Promise<boolean>;
  enableBiometric: (enabled: boolean) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricEnabled, setBiometricEnabledState] = useState(false);

  const refreshMe = useCallback(async () => {
    try {
      const profile = await api.me();
      setMe(profile);
    } catch {
      setMe(null);
    }
  }, []);

  const checkLock = useCallback(async () => {
    const need = await shouldRequireBiometric();
    setLocked(need);
    return need;
  }, []);

  useEffect(() => {
    (async () => {
      setBiometricAvailable(await canUseBiometric());
      setBiometricEnabledState(await isBiometricEnabled());
      try {
        await refreshMe();
        await checkLock();
      } finally {
        setLoading(false);
      }
    })();
  }, [checkLock, refreshMe]);

  useEffect(() => {
    const onChange = async (state: AppStateStatus) => {
      if (state === "background" || state === "inactive") {
        if (await isBiometricEnabled()) await lockSession();
      }
      if (state === "active") await checkLock();
    };
    const sub = AppState.addEventListener("change", onChange);
    return () => sub.remove();
  }, [checkLock]);

  const login = useCallback(async (email: string, password: string) => {
    const tokens = await api.login(email, password);
    queryClient.clear();
    await saveTokens(tokens.access_token, tokens.refresh_token);
    await markUnlocked();
    setLocked(false);
    await refreshMe();
  }, [refreshMe, queryClient]);

  const logout = useCallback(async () => {
    if (me) await disconnectPush(me.id);
    const refresh = await clearTokens();
    queryClient.clear();
    if (refresh) {
      try {
        await api.logoutSession(refresh);
      } catch {
        /* ignore */
      }
    }
    setMe(null);
    setLocked(false);
  }, [queryClient, me]);

  const unlock = useCallback(async () => {
    const ok = await authenticateBiometric("Войдите в профиль и сообщения");
    if (ok) {
      await markUnlocked();
      setLocked(false);
      return true;
    }
    return false;
  }, []);

  const enableBiometric = useCallback(async (enabled: boolean) => {
    await setBiometricEnabled(enabled);
    setBiometricEnabledState(enabled);
    if (enabled) await markUnlocked();
  }, []);

  const value = useMemo(
    () => ({
      me,
      loading,
      isAuthenticated: Boolean(me),
      locked,
      biometricAvailable,
      biometricEnabled,
      login,
      logout,
      refreshMe,
      unlock,
      enableBiometric,
    }),
    [me, loading, locked, biometricAvailable, biometricEnabled, login, logout, refreshMe, unlock, enableBiometric]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}

export async function requireUnlocked(auth: AuthContextValue): Promise<boolean> {
  if (!(await shouldRequireBiometric())) return true;
  if (await isSessionUnlocked()) return true;
  return auth.unlock();
}
