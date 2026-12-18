import posthog from "posthog-js";
import { ANALYTICS_EVENT_NAMES, AnalyticsEventName } from "../types/mindora";
import { getAccessToken } from "./authStorage";
import { getApiBaseUrl, isCapacitorNative, resolveApiUrl } from "./apiBase";

export const COOKIE_CONSENT_KEY = "mindora_cookie_consent_v1";
export const COOKIE_CONSENT_EVENT = "mindora:cookie-consent";
export type CookieConsentValue = "accepted" | "essential_only";

const ALLOWED_EVENTS = new Set<string>(ANALYTICS_EVENT_NAMES);

let posthogBootstrapped = false;
let posthogEnabled = false;
let consoleFallbackLogged = false;
let sessionIdMemory = "";

export function getCookieConsent(): CookieConsentValue | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (val === "accepted" || val === "essential_only") return val;
    return null;
  } catch {
    return null;
  }
}

export function hasAnalyticsConsent(): boolean {
  return getCookieConsent() === "accepted";
}

export function setCookieConsent(value: CookieConsentValue): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COOKIE_CONSENT_KEY, value);
  } catch {
    // Ignore storage error
  }
  if (value === "accepted") {
    initAnalytics();
  } else if (posthogEnabled) {
    try {
      posthog.opt_out_capturing();
    } catch {
      // Ignore opt-out error
    }
  }
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: value }));
}

export function resetCookieConsent(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(COOKIE_CONSENT_KEY);
  } catch {
    // Ignore storage error
  }
  if (posthogEnabled) {
    try {
      posthog.opt_out_capturing();
    } catch {
      // Ignore opt-out error
    }
  }
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: null }));
}

function getOrCreateSessionId(): string {
  if (sessionIdMemory) return sessionIdMemory;
  try {
    const existing = window.sessionStorage.getItem("mindora_analytics_sid");
    if (existing) {
      sessionIdMemory = existing;
      return existing;
    }
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `sess-${crypto.randomUUID().slice(0, 12)}`
        : `sess-${Date.now().toString(36)}`;
    window.sessionStorage.setItem("mindora_analytics_sid", created);
    sessionIdMemory = created;
    return created;
  } catch {
    sessionIdMemory = `sess-${Date.now().toString(36)}`;
    return sessionIdMemory;
  }
}

function getOrCreateAnonymousId(): string {
  try {
    const existing = window.localStorage.getItem("mindora_analytics_anon_id");
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `anon-${crypto.randomUUID().slice(0, 12)}`
        : `anon-${Date.now().toString(36)}`;
    window.localStorage.setItem("mindora_analytics_anon_id", created);
    return created;
  } catch {
    return getOrCreateSessionId();
  }
}

export function isPostHogConfigured(): boolean {
  return posthogEnabled;
}

export function initAnalytics(): void {
  if (typeof window === "undefined") return;
  if (!hasAnalyticsConsent()) return;

  if (posthogBootstrapped) {
    if (posthogEnabled) {
      try {
        posthog.opt_in_capturing();
      } catch {
        // Ignore opt-in error
      }
    }
    return;
  }
  posthogBootstrapped = true;

  const key = (import.meta.env?.VITE_POSTHOG_KEY || "").trim();
  const host = (import.meta.env?.VITE_POSTHOG_HOST || "https://app.posthog.com").trim();

  if (!key) {
    posthogEnabled = false;
    if (!consoleFallbackLogged) {
      consoleFallbackLogged = true;
      console.info(
        "[Analytics] Consentement actif — événements anonymisés envoyés via POST /api/analytics/events."
      );
    }
    return;
  }

  posthog.init(key, {
    api_host: host,
    autocapture: false,
    capture_pageview: false,
    respect_dnt: true,
    persistence: "localStorage",
    loaded: (ph) => {
      if (import.meta.env?.DEV) ph.debug();
    },
  });
  posthogEnabled = true;
}

function sanitizeProps(
  props?: Record<string, unknown>
): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  if (!props || typeof props !== "object") return out;
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null) continue;
    const cleanKey = String(k).slice(0, 64);
    if (typeof v === "string") {
      out[cleanKey] = v.slice(0, 200);
    } else if (typeof v === "number" && Number.isFinite(v)) {
      out[cleanKey] = v;
    } else if (typeof v === "boolean") {
      out[cleanKey] = v;
    }
  }
  return out;
}

export function trackEvent(
  eventName: AnalyticsEventName,
  properties?: Record<string, unknown>
): void {
  if (typeof window === "undefined") return;
  if (!ALLOWED_EVENTS.has(eventName)) return;
  // Strictly honor cookie consent before firing analytics
  if (!hasAnalyticsConsent()) return;

  initAnalytics();
  const cleanProps = sanitizeProps(properties);
  const sessionId = getOrCreateSessionId();
  const anonymousId = getOrCreateAnonymousId();

  if (posthogEnabled) {
    posthog.capture(eventName, { ...cleanProps, sessionId });
  }

  const token = getAccessToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (isCapacitorNative() && !getApiBaseUrl()) {
    return;
  }

  fetch(resolveApiUrl("/api/analytics/events"), {
    method: "POST",
    headers,
    keepalive: true,
    body: JSON.stringify({
      event: eventName,
      properties: cleanProps,
      sessionId,
      anonymousId,
    }),
  }).catch(() => {
    // Non-blocking analytics delivery
  });
}

export function identifyUser(
  userId: string,
  traits?: Record<string, unknown>
): void {
  if (typeof window === "undefined" || !userId) return;
  if (!hasAnalyticsConsent()) return;
  initAnalytics();
  const cleanTraits = sanitizeProps(traits);
  if (posthogEnabled) {
    posthog.identify(userId, cleanTraits);
  }
}

export function resetAnalytics(): void {
  if (typeof window === "undefined") return;
  if (posthogEnabled) {
    posthog.reset();
  }
}
