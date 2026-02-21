import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ApiResponse } from "../types/auth";

import { API_BASE_URL } from "../config";

const TIMEOUT_MS = 15000; // 15s — Render free tier puede tardar hasta ~30s en el cold start

function fetchWithTimeout(url: string, options: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), TIMEOUT_MS);
  return fetch(url, { ...options, signal: controller.signal }).finally(() =>
    clearTimeout(id)
  );
}
const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";

export const getAccessToken = (): Promise<string | null> =>
  AsyncStorage.getItem(ACCESS_TOKEN_KEY);
export const getRefreshToken = (): Promise<string | null> =>
  AsyncStorage.getItem(REFRESH_TOKEN_KEY);

export const setTokens = async (
  accessToken: string,
  refreshToken: string
): Promise<void> => {
  await AsyncStorage.multiSet([
    [ACCESS_TOKEN_KEY, accessToken],
    [REFRESH_TOKEN_KEY, refreshToken],
  ]);
};

export const removeTokens = async (): Promise<void> => {
  await AsyncStorage.multiRemove([
    ACCESS_TOKEN_KEY,
    REFRESH_TOKEN_KEY,
    "user",
  ]);
};

const apiClient = {
  async request<T>(
    endpoint: string,
    options: RequestInit = {},
    includeAuth = true
  ): Promise<ApiResponse<T>> {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (includeAuth) {
        const accessToken = await getAccessToken();
        const refreshToken = await getRefreshToken();
        if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
        if (refreshToken) headers["x-refresh-token"] = `Bearer ${refreshToken}`;
      }

      const response = await fetchWithTimeout(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: { ...headers, ...(options.headers as Record<string, string>) },
      });

      const newAccessToken = response.headers.get("x-new-access-token");
      if (newAccessToken) {
        const rt = await getRefreshToken();
        await setTokens(newAccessToken, rt ?? "");
      }

      const data: ApiResponse<T> = await response.json();

      if (!response.ok) {
        if (response.status === 401) await removeTokens();
        const err = new Error(data.error || `HTTP ${response.status}`) as Error & {
          errors?: Array<{ path: string; message: string }>;
        };
        if (data.errors) err.errors = data.errors;
        throw err;
      }

      return data;
    } catch (e: any) {
      if (e?.name === "AbortError") {
        throw new Error("El servidor tardó demasiado en responder. Intentá de nuevo en unos segundos.");
      }
      throw e;
    }
  },

  async get<T>(endpoint: string, includeAuth = true): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "GET" }, includeAuth);
  },

  async post<T>(
    endpoint: string,
    body?: unknown,
    includeAuth = true
  ): Promise<ApiResponse<T>> {
    return this.request<T>(
      endpoint,
      { method: "POST", body: body ? JSON.stringify(body) : undefined },
      includeAuth
    );
  },

  async patch<T>(
    endpoint: string,
    body?: unknown,
    includeAuth = true
  ): Promise<ApiResponse<T>> {
    return this.request<T>(
      endpoint,
      { method: "PATCH", body: body ? JSON.stringify(body) : undefined },
      includeAuth
    );
  },

  async delete<T>(
    endpoint: string,
    includeAuth = true
  ): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: "DELETE" }, includeAuth);
  },
};

export { apiClient };
export { API_BASE_URL } from "../config";
