export function getApiBaseUrl(): string {
  const raw = (import.meta.env?.VITE_API_BASE_URL || "").trim();
  return raw.replace(/\/+$/, "");
}

export function resolveApiUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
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

export function isCapacitorNative(): boolean {
  try {
    if (typeof window === "undefined") return false;
    const cap = (window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean };
    })?.Capacitor;
    return Boolean(cap?.isNativePlatform?.());
  } catch {
    return false;
  }
}
