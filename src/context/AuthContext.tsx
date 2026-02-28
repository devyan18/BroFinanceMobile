import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiClient } from "../utils/api";
import { getAccessToken } from "../utils/api";
import { removeTokens, setTokens } from "../utils/api";
import type {
  User,
  LoginCredentials,
  RegisterCredentials,
} from "../types/auth";
import { authApi } from "../services/api.service";
import { registerForPushNotifications } from "../utils/notifications";

type AuthContextType = {
  user: User | null | undefined;
  isLoading: boolean;
  login: (c: LoginCredentials) => Promise<void>;
  register: (c: RegisterCredentials) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: undefined,
  isLoading: true,
  login: () => Promise.resolve(),
  register: () => Promise.resolve(),
  logout: () => Promise.resolve(),
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  const verifyAuth = async () => {
    const token = await getAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await apiClient.get<{ user: User }>("/auth/me");
      if (res.success && res.data) {
        setUser(res.data.user);
        // Re-register push token in case it changed
        registerForPushNotifications().catch(() => {});
      } else {
        await removeTokens();
        setUser(null);
      }
    } catch {
      await removeTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    verifyAuth();
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const res = await authApi.signIn(credentials);
    if (!res.success || !res.data) throw new Error(res.error || "Correo/usuario o contraseña incorrectos.");
    const { user: u, tokens } = res.data;
    await setTokens(tokens.accessToken, tokens.refreshToken);
    await AsyncStorage.setItem("user", JSON.stringify(u));
    setUser(u);
    // Register push token after login (fire and forget)
    registerForPushNotifications().catch(() => {});
  };

  const register = async (credentials: RegisterCredentials) => {
    const res = await authApi.signUp(credentials);
    if (!res.success || !res.data) throw new Error(res.error || "Error");
    const { user: u, tokens } = res.data;
    await setTokens(tokens.accessToken, tokens.refreshToken);
    await AsyncStorage.setItem("user", JSON.stringify(u));
    setUser(u);
    // Register push token after register (fire and forget)
    registerForPushNotifications().catch(() => {});
  };

  const logout = async () => {
    try {
      await authApi.signOut();
    } catch {}
    await removeTokens();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth within AuthProvider");
  return ctx;
};
