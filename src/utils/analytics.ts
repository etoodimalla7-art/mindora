declare global {
  interface ImportMeta {
    readonly env?: Record<string, string | undefined>;
  }
  interface Window {
    plausible?: (
      eventName: string,
      options?: { props?: Record<string, string | number | boolean> }
    ) => void;
  }
}

let plausibleBootstrapped = false;

export function initAnalytics(): void {
  if (typeof window === "undefined" || plausibleBootstrapped) return;
  const domain = import.meta.env?.VITE_PLAUSIBLE_DOMAIN;
  if (!domain || !domain.trim()) {
    plausibleBootstrapped = true;
    return;
  }
  const script = document.createElement("script");
  script.defer = true;
  script.setAttribute("data-domain", domain.trim());
  script.src = "https://plausible.io/js/script.js";
  document.head.appendChild(script);
  plausibleBootstrapped = true;
}

export function trackEvent(
  eventName: "pageview" | "apk_download_click" | "newsletter_signup" | "contact_form_submit",
  props?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;
  initAnalytics();
  if (typeof window.plausible === "function") {
    window.plausible(eventName, props ? { props } : undefined);
  }
}
