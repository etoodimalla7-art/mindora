import { useEffect } from "react";
import { AppLanguage } from "../types/mindora";

export interface SeoConfig {
  title: string;
  description: string;
  path: string;
  language: AppLanguage;
  image?: string;
  noIndex?: boolean;
  faqSchema?: Array<{ question: string; answer: string }>;
  howToSchema?: {
    name: string;
    description: string;
    steps: Array<{ name: string; text: string }>;
  };
  appSchema?: {
    averageRating?: number;
    ratingCount?: number;
  };
}

function upsertMeta(attr: "name" | "property", key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function upsertJsonLd(dataAttr: string, payload: Record<string, unknown> | null): void {
  const existing = document.head.querySelector<HTMLScriptElement>(
    `script[data-mindora-ld="${dataAttr}"]`
  );
  if (payload) {
    const script = existing || document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-mindora-ld", dataAttr);
    script.textContent = JSON.stringify(payload);
    if (!existing) document.head.appendChild(script);
  } else if (existing) {
    existing.remove();
  }
}

export function usePageSeo({
  title,
  description,
  path,
  language,
  image,
  noIndex,
  faqSchema,
  howToSchema,
  appSchema,
}: SeoConfig): void {
  useEffect(() => {
    document.documentElement.lang = language === AppLanguage.FR ? "fr" : "en";
    document.title = title;

    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "https://mindora.dev";
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const canonicalUrl = `${origin}${normalizedPath}`;
    const ogImageUrl = image
      ? image.startsWith("http")
        ? image
        : `${origin}${image.startsWith("/") ? image : `/${image}`}`
      : `${origin}/mindora_logo.png`;

    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", noIndex ? "noindex,nofollow" : "index,follow");
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:image", ogImageUrl);
    upsertMeta("property", "og:locale", language === AppLanguage.FR ? "fr_CM" : "en_CM");
    upsertMeta("property", "og:type", "website");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", ogImageUrl);
    upsertCanonical(canonicalUrl);

    if (faqSchema && faqSchema.length > 0) {
      upsertJsonLd("faq", {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqSchema.slice(0, 20).map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      });
    } else {
      upsertJsonLd("faq", null);
    }

    if (howToSchema && howToSchema.steps.length > 0) {
      upsertJsonLd("howto", {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: howToSchema.name,
        description: howToSchema.description,
        step: howToSchema.steps.map((step, idx) => ({
          "@type": "HowToStep",
          position: idx + 1,
          name: step.name,
          text: step.text,
        })),
      });
    } else {
      upsertJsonLd("howto", null);
    }

    if (appSchema) {
      const mobileApp: Record<string, unknown> = {
        "@context": "https://schema.org",
        "@type": "MobileApplication",
        name: "MINDORA",
        applicationCategory: "EducationalApplication",
        operatingSystem: "Android 8.0+, iOS 15.0+, Web",
        description,
        url: canonicalUrl,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "XAF",
        },
      };
      if (
        typeof appSchema.ratingCount === "number" &&
        appSchema.ratingCount > 0 &&
        typeof appSchema.averageRating === "number" &&
        appSchema.averageRating > 0
      ) {
        mobileApp.aggregateRating = {
          "@type": "AggregateRating",
          ratingValue: appSchema.averageRating,
          reviewCount: appSchema.ratingCount,
          bestRating: 5,
          worstRating: 1,
        };
      }
      upsertJsonLd("app", mobileApp);
    } else {
      upsertJsonLd("app", null);
    }
  }, [appSchema, description, faqSchema, howToSchema, image, language, noIndex, path, title]);
}
