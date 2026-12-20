import { useEffect, useState } from "react";
import {
  AboutMetadata,
  AppLanguage,
  FaqEntry,
  NewsArticle,
  ShowcaseSettings,
  TestimonialEntry,
} from "../types/mindora";
import { resolveApiUrl } from "../utils/apiBase";

export interface PublicShowcasePayload {
  settings: ShowcaseSettings | null;
  about: AboutMetadata | null;
  faqs: FaqEntry[];
  testimonials: TestimonialEntry[];
  news: NewsArticle[];
  reviewsSummary: {
    totalCount: number;
    averageRating: number;
  };
}

const EMPTY_PAYLOAD: PublicShowcasePayload = {
  settings: null,
  about: null,
  faqs: [],
  testimonials: [],
  news: [],
  reviewsSummary: { totalCount: 0, averageRating: 0 },
};

let cachedShowcase: PublicShowcasePayload | null = null;
let cachedAt = 0;
let inflight: Promise<PublicShowcasePayload> | null = null;
const CACHE_TTL_MS = 60_000;

async function fetchPublicShowcase(): Promise<PublicShowcasePayload> {
  if (cachedShowcase && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedShowcase;
  }
  if (inflight) return inflight;
  inflight = fetch(resolveApiUrl("/api/showcase/public"))
    .then(async (res) => {
      if (!res.ok) return cachedShowcase || EMPTY_PAYLOAD;
      const data = (await res.json()) as Partial<PublicShowcasePayload>;
      const next: PublicShowcasePayload = {
        settings: data.settings || null,
        about: data.about || null,
        faqs: Array.isArray(data.faqs) ? data.faqs : [],
        testimonials: Array.isArray(data.testimonials) ? data.testimonials : [],
        news: Array.isArray(data.news) ? data.news : [],
        reviewsSummary: data.reviewsSummary || { totalCount: 0, averageRating: 0 },
      };
      cachedShowcase = next;
      cachedAt = Date.now();
      return next;
    })
    .catch(() => cachedShowcase || EMPTY_PAYLOAD)
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

export function invalidatePublicShowcaseCache(): void {
  cachedShowcase = null;
  cachedAt = 0;
}

export function usePublicShowcase(language?: AppLanguage, applySiteMeta = false) {
  const [data, setData] = useState<PublicShowcasePayload>(cachedShowcase || EMPTY_PAYLOAD);
  const [loaded, setLoaded] = useState<boolean>(Boolean(cachedShowcase));

  useEffect(() => {
    let active = true;
    fetchPublicShowcase().then((payload) => {
      if (!active) return;
      setData(payload);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!applySiteMeta || !data.settings) return;
    const isFr = language === AppLanguage.FR;
    const title = isFr ? data.settings.siteTitleFr : data.settings.siteTitleEn;
    const desc = isFr ? data.settings.siteDescriptionFr : data.settings.siteDescriptionEn;
    if (title) {
      document.title = title;
      const ogTitle = document.querySelector('meta[property="og:title"]');
      if (ogTitle) ogTitle.setAttribute("content", title);
    }
    if (desc) {
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) metaDesc.setAttribute("content", desc);
      const ogDesc = document.querySelector('meta[property="og:description"]');
      if (ogDesc) ogDesc.setAttribute("content", desc);
    }
    // Apply showcase defaultTheme only if user hasn't stored an explicit theme preference
    try {
      const savedTheme = localStorage.getItem("mindora_theme");
      if (!savedTheme && data.settings.defaultTheme) {
        if (data.settings.defaultTheme === "dark") {
          document.documentElement.classList.add("dark");
        } else if (data.settings.defaultTheme === "light") {
          document.documentElement.classList.remove("dark");
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [applySiteMeta, data.settings, language]);

  return { ...data, loaded };
}
