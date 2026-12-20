import { Capacitor } from "@capacitor/core";

export const DEFAULT_MOBILE_API_URL = "https://mindora-w3jv.onrender.com";
export const PUBLIC_APP_WEB_URL = "https://mindora.dev";
export const API_FETCH_TIMEOUT_MS = 60_000;

export function isCapacitorNative(): boolean {
  try {
    if (typeof window === "undefined") return false;
    if (typeof Capacitor?.isNativePlatform === "function") {
      return Capacitor.isNativePlatform();
    }
    const winCap = (window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean };
    })?.Capacitor;
    return Boolean(winCap?.isNativePlatform?.());
  } catch {
    return false;
  }
}

export function isStudentWebAppEnabled(): boolean {
  if (isCapacitorNative()) return true;
  const flag = String(import.meta.env?.VITE_ENABLE_WEB_APP || "").trim().toLowerCase();
  if (flag === "true" || flag === "1") return true;
  return false;
}

export function getApiBaseUrl(): string {
  const configured = (import.meta.env?.VITE_API_BASE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  if (isCapacitorNative()) return DEFAULT_MOBILE_API_URL;
  return "";
}

export function getShareBaseUrl(): string {
  const configured = (import.meta.env?.VITE_PUBLIC_WEB_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  if (isCapacitorNative()) return PUBLIC_APP_WEB_URL;
  if (typeof window !== "undefined") {
    const origin = window.location.origin;
    if (origin && !origin.includes("localhost") && !origin.startsWith("capacitor://")) {
      return origin;
    }
  }
  return PUBLIC_APP_WEB_URL;
}

export function resolveApiUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:") || url.startsWith("data:")) {
    return url;
  }
  const base = getApiBaseUrl();
  if (base && (url.startsWith("/api/") || url.startsWith("/uploads/"))) {
    return `${base}${url}`;
  }
  return url;
}

export function resolveWsUrl(path: string): string {
  const base = getApiBaseUrl();
  if (base) {
    const wsBase = base.replace(/^https:\/\//i, "wss://").replace(/^http:\/\//i, "ws://");
    return `${wsBase}${path}`;
  }
  const proto =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = typeof window !== "undefined" ? window.location.host : "localhost";
  return `${proto}//${host}${path}`;
}
