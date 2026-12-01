import { useEffect } from "react";
import { AppLanguage } from "../types/mindora";

export interface SeoConfig {
  title: string;
  description: string;
  path: string;
  language: AppLanguage;
  faqSchema?: Array<{ question: string; answer: string }>;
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

export function usePageSeo({ title, description, path, language, faqSchema }: SeoConfig): void {
  useEffect(() => {
    document.documentElement.lang = language === AppLanguage.FR ? "fr" : "en";
    document.title = title;

    const canonicalUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`
        : `https://mindora.dev${path}`;

    upsertMeta("name", "description", description);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:type", "website");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertCanonical(canonicalUrl);

    const existingFaq = document.head.querySelector<HTMLScriptElement>(
      'script[data-mindora-faq-ld="true"]'
    );
    if (faqSchema && faqSchema.length > 0) {
      const ld = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqSchema.slice(0, 15).map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      };
      const script = existingFaq || document.createElement("script");
      script.type = "application/ld+json";
      script.setAttribute("data-mindora-faq-ld", "true");
      script.textContent = JSON.stringify(ld);
      if (!existingFaq) document.head.appendChild(script);
    } else if (existingFaq) {
      existingFaq.remove();
    }
  }, [description, faqSchema, language, path, title]);
}
