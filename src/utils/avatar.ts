import { API_BASE_URL } from "../config";

/**
 * Resolves avatar URL for display.
 * External URLs (http/https) are used as-is.
 * Internal paths (avatars/xxx) are resolved to the backend upload URL.
 */
export function getAvatarUrl(url?: string | null): string | undefined {
  if (!url?.trim()) return undefined;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const base = API_BASE_URL.replace(/\/api\/v1\/?$/, "") || "http://localhost:4000";
  return `${base}/api/v1/uploads/${url}`;
}
