import { getApiBaseUrl } from "./api";

export interface AnalyticsStatus {
  configured: boolean;
  provider: "plausible" | "ga4" | null;
  blockedReason: string | null;
}

export function getAnalyticsStatus(): AnalyticsStatus {
  const plausibleDomain = (import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined)?.trim();
  const gaId = (import.meta.env.VITE_GA_ID as string | undefined)?.trim();
  if (plausibleDomain) {
    return { configured: true, provider: "plausible", blockedReason: null };
  }
  if (gaId) {
    return { configured: true, provider: "ga4", blockedReason: null };
  }
  return {
    configured: false,
    provider: null,
    blockedReason: "BLOQUÉ PAR : clé Analytics (VITE_PLAUSIBLE_DOMAIN / VITE_GA_ID)",
  };
}

export function initAnalytics(): AnalyticsStatus {
  const status = getAnalyticsStatus();
  if (typeof document === "undefined" || !status.configured) {
    return status;
  }

  const plausibleDomain = (import.meta.env.VITE_PLAUSIBLE_DOMAIN as string | undefined)?.trim();
  const gaId = (import.meta.env.VITE_GA_ID as string | undefined)?.trim();

  if (status.provider === "plausible" && plausibleDomain) {
    if (!document.querySelector('script[data-mindora-analytics="plausible"]')) {
      const s = document.createElement("script");
      s.defer = true;
      s.setAttribute("data-domain", plausibleDomain);
      s.setAttribute("data-mindora-analytics", "plausible");
      s.src = "https://plausible.io/js/script.js";
      document.head.appendChild(s);
    }
  } else if (status.provider === "ga4" && gaId) {
    if (!document.querySelector('script[data-mindora-analytics="ga4"]')) {
      const s = document.createElement("script");
      s.async = true;
      s.setAttribute("data-mindora-analytics", "ga4");
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
      document.head.appendChild(s);
    }
  }
  return status;
}

export type SiteEventType =
  | "page_view"
  | "apk_download"
  | "cta_click"
  | "ios_waitlist"
  | "social_click"
  | "review_submit";

export function trackSiteEvent(
  eventType: SiteEventType,
  page: string,
  metadata: Record<string, string | number | boolean> = {}
): void {
  if (typeof window === "undefined") return;
  const locale = localStorage.getItem("mindora_site_locale") === "en" ? "en" : "fr";
  const referrer = typeof document !== "undefined" && document.referrer ? document.referrer : undefined;
  const body = JSON.stringify({
    event_type: eventType,
    page: page || "/",
    referrer,
    locale,
    metadata,
  });

  try {
    const url = `${getApiBaseUrl()}/analytics/site-events`;
    void fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      // ignore offline or test mock errors
    });
  } catch {
    // ignore
  }
}
