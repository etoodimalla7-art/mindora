import { c as createLucideIcon, r as reactExports, A as AppLanguage, j as jsxRuntimeExports, n as resolveApiUrl, u as useMindora, K as isCapacitorNative, q as getCookieConsent, v as COOKIE_CONSENT_EVENT, X, N as MessageCircleQuestion, O as AnimatePresence, m as motion, R as RotateCcw, V as RefreshCw, x as Search, H as Send, D as Download, l as Mail, W as hasAnalyticsConsent, t as trackEvent, s as siteStrings, Y as MindoraLogo, G as Globe, Z as Menu, k as MessageCircle, B as CircleCheck, _ as ResponsiveModal, i as Star, S as Smartphone, $ as CircleAlert, J as setCookieConsent } from "./index-C-KhVX2a.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["path", { d: "M7 7h10v10", key: "1tivn9" }],
  ["path", { d: "M7 17 17 7", key: "1vkiza" }]
];
const ArrowUpRight = createLucideIcon("arrow-up-right", __iconNode);
function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}
function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}
function upsertJsonLd(dataAttr, payload) {
  const existing = document.head.querySelector(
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
function usePageSeo({
  title,
  description,
  path,
  language,
  image,
  noIndex,
  faqSchema,
  howToSchema,
  appSchema
}) {
  reactExports.useEffect(() => {
    document.documentElement.lang = language === AppLanguage.FR ? "fr" : "en";
    document.title = title;
    const origin = typeof window !== "undefined" && window.location.origin ? window.location.origin : "https://mindora.dev";
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const canonicalUrl = `${origin}${normalizedPath}`;
    const ogImageUrl = image ? image.startsWith("http") ? image : `${origin}${image.startsWith("/") ? image : `/${image}`}` : `${origin}/mindora_logo.png`;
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
            text: item.answer
          }
        }))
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
          text: step.text
        }))
      });
    } else {
      upsertJsonLd("howto", null);
    }
    if (appSchema) {
      const mobileApp = {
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
          priceCurrency: "XAF"
        }
      };
      if (typeof appSchema.ratingCount === "number" && appSchema.ratingCount > 0 && typeof appSchema.averageRating === "number" && appSchema.averageRating > 0) {
        mobileApp.aggregateRating = {
          "@type": "AggregateRating",
          ratingValue: appSchema.averageRating,
          reviewCount: appSchema.ratingCount,
          bestRating: 5,
          worstRating: 1
        };
      }
      upsertJsonLd("app", mobileApp);
    } else {
      upsertJsonLd("app", null);
    }
  }, [appSchema, description, faqSchema, howToSchema, image, language, noIndex, path, title]);
}
const FEATURE_SCREENSHOT_MAP = {
  ai_tutor: {
    src: "/screenshots/screenshot-02-ai-tutor.webp",
    altFr: "Capture réelle du Tuteur IA MINDORA analysant un cours",
    altEn: "Real MINDORA AI Tutor screenshot analyzing study material"
  },
  past_papers: {
    src: "/screenshots/screenshot-04-past-papers.webp",
    altFr: "Capture réelle du catalogue d'annales officielles GCE et BAC",
    altEn: "Real MINDORA official past papers catalog screenshot"
  },
  flashcards: {
    src: "/screenshots/screenshot-05-flashcards.webp",
    altFr: "Capture réelle des flashcards SM-2 MINDORA",
    altEn: "Real MINDORA SM-2 flashcards review screenshot"
  },
  mock_exams: {
    src: "/screenshots/screenshot-03-mock-exam.webp",
    altFr: "Capture réelle d'un examen blanc chronométré MINDORA",
    altEn: "Real MINDORA timed mock exam screenshot"
  },
  planner: {
    src: "/screenshots/screenshot-08-onboarding.webp",
    altFr: "Capture réelle de la configuration du parcours et planning MINDORA",
    altEn: "Real MINDORA onboarding and study setup screenshot"
  },
  study_groups: {
    src: "/screenshots/screenshot-06-study-groups.webp",
    altFr: "Capture réelle des groupes d'étude et discussions MINDORA",
    altEn: "Real MINDORA study groups and chat screenshot"
  },
  progress: {
    src: "/screenshots/screenshot-07-progress.webp",
    altFr: "Capture réelle des statistiques de progression MINDORA",
    altEn: "Real MINDORA progress analytics screenshot"
  },
  gamification: {
    src: "/screenshots/screenshot-07-progress.webp",
    altFr: "Capture réelle de la progression, des séries et badges MINDORA",
    altEn: "Real MINDORA streaks, badges, and progress screenshot"
  },
  profile: {
    src: "/screenshots/screenshot-01-dashboard.webp",
    altFr: "Capture réelle du tableau de bord et profil MINDORA",
    altEn: "Real MINDORA home dashboard and profile screenshot"
  },
  support: {
    src: "/screenshots/screenshot-06-study-groups.webp",
    altFr: "Capture réelle de l'espace entraide et support MINDORA",
    altEn: "Real MINDORA community help and support screenshot"
  }
};
const AppScreenshot = ({ src, alt, priority = false, className = "", caption, variant = "default" }) => /* @__PURE__ */ jsxRuntimeExports.jsxs("figure", { className: `mx-auto flex w-full max-w-[300px] flex-col items-center ${className}`, children: [
  /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: `w-full overflow-hidden rounded-[30px] p-[5px] ${variant === "dark" ? "border border-white/15 bg-slate-900/90 shadow-[0_32px_72px_-20px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/10" : "border border-slate-900/10 bg-slate-950 shadow-[0_28px_64px_-20px_rgba(15,23,42,0.28)] ring-1 ring-inset ring-white/10 dark:border-white/10 dark:shadow-[0_28px_64px_-18px_rgba(0,0,0,0.72)]"}`,
      children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "img",
        {
          src,
          alt,
          width: 540,
          height: 960,
          loading: priority ? "eager" : "lazy",
          decoding: priority ? "sync" : "async",
          fetchPriority: priority ? "high" : void 0,
          className: "block aspect-[9/16] w-full rounded-[25px] object-cover object-top"
        }
      )
    }
  ),
  caption && /* @__PURE__ */ jsxRuntimeExports.jsx(
    "figcaption",
    {
      className: `mt-3 text-center text-xs font-medium tracking-tight ${variant === "dark" ? "text-slate-300" : "text-slate-600 dark:text-slate-400"}`,
      children: caption
    }
  )
] });
const EMPTY_PAYLOAD = {
  settings: null,
  about: null,
  faqs: [],
  testimonials: [],
  news: [],
  reviewsSummary: { totalCount: 0, averageRating: 0 }
};
let cachedShowcase = null;
let cachedAt = 0;
let inflight = null;
const CACHE_TTL_MS = 6e4;
async function fetchPublicShowcase() {
  if (cachedShowcase && Date.now() - cachedAt < CACHE_TTL_MS) {
    return cachedShowcase;
  }
  if (inflight) return inflight;
  inflight = fetch(resolveApiUrl("/api/showcase/public")).then(async (res) => {
    if (!res.ok) return cachedShowcase || EMPTY_PAYLOAD;
    const data = await res.json();
    const next = {
      settings: data.settings || null,
      about: data.about || null,
      faqs: Array.isArray(data.faqs) ? data.faqs : [],
      testimonials: Array.isArray(data.testimonials) ? data.testimonials : [],
      news: Array.isArray(data.news) ? data.news : [],
      reviewsSummary: data.reviewsSummary || { totalCount: 0, averageRating: 0 }
    };
    cachedShowcase = next;
    cachedAt = Date.now();
    return next;
  }).catch(() => cachedShowcase || EMPTY_PAYLOAD).finally(() => {
    inflight = null;
  });
  return inflight;
}
function usePublicShowcase(language, applySiteMeta = false) {
  const [data, setData] = reactExports.useState(cachedShowcase || EMPTY_PAYLOAD);
  const [loaded, setLoaded] = reactExports.useState(Boolean(cachedShowcase));
  reactExports.useEffect(() => {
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
  reactExports.useEffect(() => {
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
    }
  }, [applySiteMeta, data.settings, language]);
  return { ...data, loaded };
}
function normalizeLocal(raw) {
  return String(raw || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s'-]+/g, " ").replace(/\s+/g, " ").trim();
}
const ShowcaseAssistantWidget = () => {
  const { state, navigate, currentPath } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const routePath = (currentPath || "/").split("?")[0];
  const hidden = isCapacitorNative() || routePath === "/admin" || routePath.startsWith("/admin/") || routePath === "/login" || routePath === "/register" || routePath === "/verify-otp";
  const [open, setOpen] = reactExports.useState(false);
  const [cookieBannerVisible, setCookieBannerVisible] = reactExports.useState(
    () => typeof window !== "undefined" && !getCookieConsent()
  );
  const [catalog, setCatalog] = reactExports.useState([]);
  const [rootIds, setRootIds] = reactExports.useState([]);
  const [loading, setLoading] = reactExports.useState(false);
  const [loadError, setLoadError] = reactExports.useState(false);
  const [turns, setTurns] = reactExports.useState([]);
  const [searchQuery, setSearchQuery] = reactExports.useState("");
  const [searching, setSearching] = reactExports.useState(false);
  const triggerRef = reactExports.useRef(null);
  const dialogRef = reactExports.useRef(null);
  const closeBtnRef = reactExports.useRef(null);
  const scrollEndRef = reactExports.useRef(null);
  const fetchedRef = reactExports.useRef(false);
  reactExports.useEffect(() => {
    const syncConsent = () => setCookieBannerVisible(!getCookieConsent());
    window.addEventListener(COOKIE_CONSENT_EVENT, syncConsent);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, syncConsent);
  }, []);
  const entryMap = reactExports.useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const item of catalog) map.set(item.id, item);
    return map;
  }, [catalog]);
  const rootItems = reactExports.useMemo(() => {
    const explicit = rootIds.map((id) => entryMap.get(id)).filter((x) => Boolean(x));
    if (explicit.length > 0) return explicit.slice(0, 6);
    return catalog.filter((e) => e.isRoot).slice(0, 6);
  }, [catalog, entryMap, rootIds]);
  const fetchCatalog = reactExports.useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch(resolveApiUrl("/api/showcase/assistant"), {
        headers: { Accept: "application/json" }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const items = Array.isArray(data.entries) ? data.entries : [];
      const roots = Array.isArray(data.rootIds) ? data.rootIds : [];
      setCatalog(items);
      setRootIds(roots);
      fetchedRef.current = true;
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);
  reactExports.useEffect(() => {
    if (hidden) return;
    if (open && !fetchedRef.current && !loading) {
      void fetchCatalog();
    }
  }, [fetchCatalog, hidden, loading, open]);
  reactExports.useEffect(() => {
    if (turns.length === 0) {
      setTurns([{ id: "welcome-0", role: "welcome" }]);
    }
  }, [turns.length]);
  reactExports.useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      var _a;
      (_a = scrollEndRef.current) == null ? void 0 : _a.scrollIntoView({ behavior: "smooth", block: "end" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, turns]);
  reactExports.useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      var _a;
      (_a = closeBtnRef.current) == null ? void 0 : _a.focus();
    }, 30);
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        window.setTimeout(() => {
          var _a;
          return (_a = triggerRef.current) == null ? void 0 : _a.focus();
        }, 20);
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);
  if (hidden) return null;
  const trackAssistantQuestion = (item) => {
    if (!hasAnalyticsConsent()) return;
    trackEvent("assistant_question_click", {
      qaId: item.id,
      category: item.category,
      lang: state.language
    });
    fetch(resolveApiUrl("/api/showcase/assistant/track"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({ id: item.id, consent: true })
    }).catch(() => {
    });
  };
  const handleToggleOpen = () => {
    if (!open) {
      setOpen(true);
      if (hasAnalyticsConsent()) {
        trackEvent("assistant_widget_open", { path: routePath, lang: state.language });
      }
    } else {
      setOpen(false);
      window.setTimeout(() => {
        var _a;
        return (_a = triggerRef.current) == null ? void 0 : _a.focus();
      }, 20);
    }
  };
  const handleClose = () => {
    setOpen(false);
    window.setTimeout(() => {
      var _a;
      return (_a = triggerRef.current) == null ? void 0 : _a.focus();
    }, 20);
  };
  const handleSelectQuestion = (item) => {
    const qText = isFr ? item.questionFr : item.questionEn;
    const aText = isFr ? item.answerFr : item.answerEn;
    const nextSuggestions = (item.nextQuestionIds || []).map((id) => entryMap.get(id)).filter((x) => Boolean(x)).slice(0, 4);
    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, role: "user", text: qText },
      {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "assistant",
        text: aText,
        category: item.category,
        suggestions: nextSuggestions.length > 0 ? nextSuggestions : rootItems.slice(0, 3)
      }
    ]);
    trackAssistantQuestion(item);
  };
  const handleReset = () => {
    setSearchQuery("");
    setTurns([{ id: `welcome-${Date.now()}`, role: "welcome" }]);
  };
  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setSearchQuery("");
    setSearching(true);
    const pushFallback = () => {
      setTurns((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, role: "user", text: trimmed },
        {
          id: `a-${Date.now()}-fb`,
          role: "assistant",
          text: isFr ? "Je n'ai pas trouvé cette question. Voici les questions fréquentes :" : "I couldn't find an exact match for that question. Here are the most common questions:",
          suggestions: rootItems.slice(0, 4),
          isFallback: true
        }
      ]);
    };
    try {
      const res = await fetch(
        resolveApiUrl(`/api/showcase/assistant/search?q=${encodeURIComponent(trimmed)}`),
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const matches = Array.isArray(data.matches) ? data.matches : [];
      if (matches.length === 0) {
        pushFallback();
      } else if (matches.length === 1) {
        const best = matches[0];
        const nextSuggestions = (best.nextQuestionIds || []).map((id) => entryMap.get(id)).filter((x) => Boolean(x)).slice(0, 4);
        setTurns((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: "user", text: trimmed },
          {
            id: `a-${Date.now()}-hit`,
            role: "assistant",
            text: isFr ? best.answerFr : best.answerEn,
            category: best.category,
            suggestions: nextSuggestions.length > 0 ? nextSuggestions : rootItems.slice(0, 3)
          }
        ]);
        trackAssistantQuestion(best);
      } else {
        setTurns((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: "user", text: trimmed },
          {
            id: `a-${Date.now()}-multi`,
            role: "assistant",
            text: isFr ? "Voici les questions les plus proches de votre recherche :" : "Here are the closest predefined questions matching your search:",
            suggestions: matches.slice(0, 4)
          }
        ]);
      }
    } catch {
      const q = normalizeLocal(trimmed);
      const localMatches = catalog.filter(
        (item) => normalizeLocal(item.questionFr).includes(q) || normalizeLocal(item.questionEn).includes(q) || normalizeLocal(item.answerFr).includes(q) || normalizeLocal(item.answerEn).includes(q)
      );
      if (localMatches.length > 0) {
        const best = localMatches[0];
        setTurns((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: "user", text: trimmed },
          {
            id: `a-${Date.now()}-loc`,
            role: "assistant",
            text: isFr ? best.answerFr : best.answerEn,
            category: best.category,
            suggestions: localMatches.slice(1, 4).length > 0 ? localMatches.slice(1, 4) : rootItems.slice(0, 3)
          }
        ]);
      } else {
        pushFallback();
      }
    } finally {
      setSearching(false);
    }
  };
  const bottomOffsetClass = cookieBannerVisible ? "bottom-[calc(max(1rem,env(safe-area-inset-bottom))+8.5rem)] sm:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+5.5rem)]" : "bottom-[max(1rem,env(safe-area-inset-bottom))]";
  const renderLines = (text) => text.split("\n").map((line, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: idx > 0 ? "mt-1.5" : "", children: line }, idx));
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        ref: triggerRef,
        type: "button",
        onClick: handleToggleOpen,
        "aria-label": open ? isFr ? "Fermer l'assistant MINDORA" : "Close MINDORA Assistant" : isFr ? "Ouvrir l'assistant MINDORA (questions fréquentes)" : "Open MINDORA Assistant (FAQ guide)",
        "aria-expanded": open,
        "aria-controls": "mindora-showcase-assistant-dialog",
        className: `fixed right-[max(1rem,env(safe-area-inset-right))] z-40 inline-flex h-14 items-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white shadow-[0_12px_32px_-8px_rgba(79,70,229,0.55)] ring-1 ring-white/20 transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-slate-950 ${bottomOffsetClass}`,
        children: open ? /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-5 w-5 shrink-0" }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(MessageCircleQuestion, { className: "h-5 w-5 shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden sm:inline", children: isFr ? "Aide" : "Help" })
        ] })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.div,
      {
        ref: dialogRef,
        id: "mindora-showcase-assistant-dialog",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "mindora-assistant-title",
        initial: { opacity: 0, y: 16, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 12, scale: 0.98 },
        transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
        className: "fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex max-h-[min(620px,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl sm:inset-x-auto sm:right-[max(1rem,env(safe-area-inset-right))] sm:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)] sm:w-[390px] dark:border-slate-800 dark:bg-[#0F1629] dark:text-slate-100",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 border-b border-slate-200 bg-[#0B1020] px-4 py-3.5 text-white dark:border-slate-800", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-center gap-2.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30", children: /* @__PURE__ */ jsxRuntimeExports.jsx(MessageCircleQuestion, { className: "h-5 w-5" }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { id: "mindora-assistant-title", className: "truncate font-display text-sm font-bold text-white", children: isFr ? "Assistant MINDORA" : "MINDORA Assistant" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-[11px] text-slate-300", children: isFr ? "Guide Q/R officiel · Sans IA" : "Official Q&A guide · Deterministic" })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: handleReset,
                  "aria-label": isFr ? "Réinitialiser la conversation" : "Reset conversation",
                  title: isFr ? "Réinitialiser" : "Reset",
                  className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { className: "h-4 w-4" })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  ref: closeBtnRef,
                  type: "button",
                  onClick: handleClose,
                  "aria-label": isFr ? "Fermer l'assistant" : "Close assistant",
                  className: "inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 space-y-4 overflow-y-auto px-4 py-4", children: [
            loading && catalog.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 py-6 text-center", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "mx-auto h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-400" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500 dark:text-slate-400", children: isFr ? "Chargement des questions fréquentes..." : "Loading predefined Q&As..." })
            ] }) : loadError && catalog.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold", children: isFr ? "Impossible de charger le guide pour l'instant." : "Unable to load the Q&A guide right now." }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "leading-relaxed opacity-90", children: isFr ? "Le serveur est peut-être en démarrage. Réessayez ou consultez la page FAQ." : "The server may be waking up. Please retry or browse our FAQ page." }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => void fetchCatalog(),
                    className: "inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Réessayer" : "Retry" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      handleClose();
                      navigate("/faq");
                    },
                    className: "inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Voir la FAQ" : "Open FAQ" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpRight, { className: "h-3.5 w-3.5" })
                    ]
                  }
                )
              ] })
            ] }) : turns.map((turn, idx) => {
              if (turn.role === "welcome") {
                return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-w-[92%] rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100", children: isFr ? "Bonjour ! Pose-moi une question sur MINDORA." : "Hi! Ask me a question about MINDORA." }),
                  idx === turns.length - 1 && rootItems.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", "aria-label": isFr ? "Questions fréquentes" : "Frequent questions", children: rootItems.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => handleSelectQuestion(item),
                      className: "min-h-[38px] rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-left text-xs font-semibold text-indigo-800 transition hover:border-indigo-400 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-indigo-800/80 dark:bg-indigo-950/50 dark:text-indigo-200 dark:hover:bg-indigo-900/60",
                      children: isFr ? item.questionFr : item.questionEn
                    },
                    item.id
                  )) })
                ] }, turn.id);
              }
              if (turn.role === "user") {
                return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-white sm:text-[13px]", children: turn.text }) }, turn.id);
              }
              const isLatest = idx === turns.length - 1;
              return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-[94%] rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-800 sm:text-[13px] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100", children: [
                  turn.category && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400", children: turn.category }),
                  renderLines(turn.text)
                ] }),
                isLatest && turn.suggestions.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] font-medium text-slate-500 dark:text-slate-400", children: turn.isFallback ? isFr ? "Choisissez une question fréquente :" : "Choose a frequent question:" : isFr ? "Questions suivantes :" : "Follow-up questions:" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: turn.suggestions.map((sug) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "button",
                      onClick: () => handleSelectQuestion(sug),
                      className: "min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-slate-800 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/60",
                      children: isFr ? sug.questionFr : sug.questionEn
                    },
                    sug.id
                  )) })
                ] })
              ] }, turn.id);
            }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { ref: scrollEndRef })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "form",
            {
              onSubmit: handleSearchSubmit,
              className: "flex items-center gap-2 border-t border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      type: "search",
                      enterKeyHint: "search",
                      value: searchQuery,
                      onChange: (e) => setSearchQuery(e.target.value),
                      placeholder: isFr ? "Rechercher par mot-clé..." : "Search by keyword...",
                      "aria-label": isFr ? "Rechercher une question par mot-clé" : "Search a question by keyword",
                      className: "h-10 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "submit",
                    disabled: searching || !searchQuery.trim(),
                    "aria-label": isFr ? "Rechercher" : "Search",
                    className: "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { className: "h-4 w-4" })
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0F1629]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  handleClose();
                  navigate("/download");
                },
                className: "inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Télécharger l'app" : "Download the app" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => {
                  handleClose();
                  navigate("/contact");
                },
                className: "inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Contact" : "Contact" })
                ]
              }
            )
          ] })
        ]
      }
    ) })
  ] });
};
const ApkUnavailableModal = ({ open, onClose }) => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    ResponsiveModal,
    {
      open,
      onClose,
      title: isFr ? "APK Android en attente de build signé" : "Signed Android APK Pending Build",
      closeLabel: isFr ? "Fermer" : "Close",
      maxWidthClass: "max-w-lg",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-5 w-5" }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm leading-relaxed text-slate-600 dark:text-slate-300", children: isFr ? "Aucun binaire APK Android signé n'est encore compilé sur ce serveur (Android SDK, Gradle et apksigner requis). Par sécurité, le serveur bloque les fichiers ZIP incomplets." : "No signed native Android APK binary is compiled in this server environment yet (Android SDK, Gradle & apksigner required)." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { className: "mt-0.5 h-4 w-4 shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "MINDORA est une application mobile native (Android & iOS). Laissez votre email ou contactez le support pour recevoir le lien de téléchargement dès la publication du binaire signé." : "MINDORA is a native mobile app (Android & iOS). Join the release alert list or contact support to receive the signed binary link as soon as it is published." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap justify-end gap-2 pt-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              className: "min-h-[44px] rounded-xl px-4 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
              children: isFr ? "Fermer" : "Close"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                onClose();
                navigate("/contact");
              },
              className: "min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]",
              children: isFr ? "Nous contacter" : "Contact Us"
            }
          )
        ] })
      ] })
    }
  );
};
const PublicNavbar = ({ heroOverlay = false }) => {
  const { state, navigate, setLanguage, currentPath } = useMindora();
  const copy = siteStrings(state.language);
  const [scrolled, setScrolled] = reactExports.useState(false);
  const [mobileOpen, setMobileOpen] = reactExports.useState(false);
  reactExports.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const isTransparent = heroOverlay && !scrolled && !mobileOpen;
  usePublicShowcase(state.language, true);
  const isFr = state.language === AppLanguage.FR;
  const navLinks = [
    { path: "/features", label: copy.nav.features },
    { path: "/how-it-works", label: copy.nav.howItWorks },
    { path: "/reviews", label: copy.reviews.title },
    { path: "/news", label: isFr ? "Actualités" : "News" },
    { path: "/faq", label: copy.nav.help },
    { path: "/contact", label: copy.nav.contact }
  ];
  const handleNav = (path) => {
    setMobileOpen(false);
    navigate(path);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "header",
    {
      className: `sticky top-0 z-40 w-full transition-colors duration-200 ${isTransparent ? "border-b border-white/10 bg-[#0B1020]/55 text-white backdrop-blur-md" : "border-b border-slate-200/90 bg-white/92 text-slate-900 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0B1020]/92 dark:text-slate-100"}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => handleNav("/"),
              className: "flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
              "aria-label": "MINDORA Home",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(MindoraLogo, { size: "sm", lightText: isTransparent })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "nav",
            {
              "aria-label": "Primary",
              className: "hidden items-center gap-5 lg:flex xl:gap-6",
              children: navLinks.map((link) => {
                const active = currentPath.split("?")[0] === link.path;
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    "aria-current": active ? "page" : void 0,
                    onClick: () => handleNav(link.path),
                    className: `relative inline-flex h-16 shrink-0 items-center whitespace-nowrap text-[13.5px] font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:transition-opacity ${isTransparent ? active ? "text-white after:bg-white after:opacity-100" : "text-slate-300 hover:text-white after:bg-white after:opacity-0 hover:after:opacity-35" : active ? "text-indigo-600 after:bg-indigo-600 after:opacity-100 dark:text-indigo-400 dark:after:bg-indigo-400" : "text-slate-600 hover:text-slate-950 after:bg-slate-400 after:opacity-0 hover:after:opacity-40 dark:text-slate-300 dark:hover:text-white"}`,
                    children: link.label
                  },
                  link.path
                );
              })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN),
                "aria-label": state.language === AppLanguage.FR ? "Switch to English" : "Passer en français",
                className: `inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition ${isTransparent ? "border-white/20 bg-white/8 text-white hover:bg-white/15" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: state.language === AppLanguage.FR ? "FR" : "EN" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => handleNav("/admin"),
                className: `hidden h-9 shrink-0 items-center whitespace-nowrap rounded-lg px-2.5 text-xs font-medium opacity-75 transition hover:opacity-100 sm:inline-flex ${isTransparent ? "text-slate-200 hover:text-white" : "text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"}`,
                children: "Admin"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => handleNav("/download"),
                className: `hidden h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-xs font-semibold shadow-xs transition sm:inline-flex ${isTransparent ? "bg-white text-slate-950 hover:bg-slate-100" : "bg-[#4F46E5] text-white hover:bg-[#4338CA]"}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.nav.download })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setMobileOpen((v) => !v),
                "aria-label": mobileOpen ? copy.nav.closeMenu : copy.nav.openMenu,
                "aria-expanded": mobileOpen,
                className: `inline-flex h-9 w-9 items-center justify-center rounded-lg border transition lg:hidden ${isTransparent ? "border-white/20 text-white hover:bg-white/10" : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"}`,
                children: mobileOpen ? /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-5 w-5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Menu, { className: "h-5 w-5" })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: mobileOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { opacity: 0, y: -8 },
            animate: { opacity: 1, y: 0 },
            exit: { opacity: 0, y: -8 },
            transition: { duration: 0.16 },
            className: "border-t border-slate-200 bg-white px-4 py-4 text-slate-900 shadow-lg dark:border-slate-800 dark:bg-[#0B1020] dark:text-slate-100 lg:hidden",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1", children: [
              navLinks.map((link) => {
                const active = currentPath.split("?")[0] === link.path;
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    "aria-current": active ? "page" : void 0,
                    onClick: () => handleNav(link.path),
                    className: `flex h-11 items-center rounded-xl px-3.5 text-left text-sm font-semibold transition ${active ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300" : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"}`,
                    children: link.label
                  },
                  link.path
                );
              }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2.5 border-t border-slate-200 pt-3 dark:border-slate-800", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleNav("/admin"),
                    className: "h-11 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900",
                    children: "Admin"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleNav("/download"),
                    className: "flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] text-xs font-semibold text-white hover:bg-[#4338CA]",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.nav.download })
                    ]
                  }
                )
              ] })
            ] })
          }
        ) })
      ]
    }
  );
};
const PublicFooter = () => {
  var _a, _b, _c, _d, _e;
  const { state, navigate, setLanguage, subscribeNewsletter } = useMindora();
  const showcase = usePublicShowcase(state.language, false);
  const copy = siteStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const about = showcase.about || state.aboutMetadata;
  const socialCfg = (_a = showcase.settings) == null ? void 0 : _a.socialLinks;
  const primaryContact = state.supportContacts[0];
  const whatsappUrl = (socialCfg == null ? void 0 : socialCfg.whatsapp) || (about == null ? void 0 : about.socialLinks.whatsapp) || ((primaryContact == null ? void 0 : primaryContact.whatsapp) ? `https://wa.me/${primaryContact.whatsapp.replace(/\D/g, "")}` : "https://wa.me/237655001122");
  const [email, setEmail] = reactExports.useState("");
  const [submitting, setSubmitting] = reactExports.useState(false);
  const [statusMsg, setStatusMsg] = reactExports.useState(null);
  const [statusErr, setStatusErr] = reactExports.useState(null);
  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    setStatusMsg(null);
    setStatusErr(null);
    const res = await subscribeNewsletter(email.trim(), "footer");
    setSubmitting(false);
    if (res.ok) {
      trackEvent("newsletter_signup", { source: "footer" });
      setEmail("");
      setStatusMsg(res.alreadySubscribed ? copy.footer.newsletterExists : copy.footer.newsletterSuccess);
    } else {
      setStatusErr(res.error || "Error");
    }
  };
  const socialItems = [
    {
      name: "WhatsApp",
      href: whatsappUrl,
      hoverClass: "hover:text-emerald-400 hover:border-emerald-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.78 14.12c-.24.68-1.4 1.3-1.94 1.38-.49.08-1.12.11-1.81-.11-.42-.13-.96-.31-1.64-.61-2.89-1.25-4.78-4.16-4.92-4.35-.14-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36h.57c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.75 1.24 1.61 2.01 1.11.99 2.04 1.29 2.34 1.44.3.15.47.12.64-.07.17-.19.74-.86.94-1.16.2-.29.4-.24.67-.14.27.1 1.73.81 2.03.96.3.15.49.22.56.34.07.12.07.7-.17 1.38z" }) })
    },
    {
      name: "Instagram",
      href: (socialCfg == null ? void 0 : socialCfg.instagram) || (about == null ? void 0 : about.socialLinks.instagram) || "https://instagram.com/mindora.cm",
      hoverClass: "hover:text-pink-400 hover:border-pink-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" }) })
    },
    {
      name: "YouTube",
      href: (socialCfg == null ? void 0 : socialCfg.youtube) || (about == null ? void 0 : about.socialLinks.youtube) || "https://youtube.com/@mindora_cm",
      hoverClass: "hover:text-red-400 hover:border-red-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4L15.8 12l-6.2 3.6z" }) })
    },
    {
      name: "Facebook",
      href: (socialCfg == null ? void 0 : socialCfg.facebook) || (about == null ? void 0 : about.socialLinks.facebook) || "https://facebook.com/mindora.cm",
      hoverClass: "hover:text-blue-400 hover:border-blue-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M13.5 22v-8.8h2.9l.4-3.4h-3.3V7.6c0-1 .3-1.7 1.7-1.7h1.8V2.8c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.7v2.4H7v3.4h2.8V22h3.7z" }) })
    },
    {
      name: "TikTok",
      href: (socialCfg == null ? void 0 : socialCfg.tiktok) || (about == null ? void 0 : about.socialLinks.tiktok) || "https://tiktok.com/@mindora.cm",
      hoverClass: "hover:text-cyan-400 hover:border-cyan-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V8.96a6.33 6.33 0 0 0-.96-.08 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.81a8.26 8.26 0 0 0 4.81 1.54V6.9c-.35 0-.69-.07-1.04-.21z" }) })
    },
    {
      name: "X",
      href: (socialCfg == null ? void 0 : socialCfg.x) || "https://x.com/mindora_cm",
      hoverClass: "hover:text-white hover:border-white/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" }) })
    }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("footer", { className: "border-t border-slate-800/80 bg-[#0B1020] text-slate-300", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col justify-between gap-8 border-b border-slate-800/80 pb-12 lg:flex-row lg:items-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-md space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(MindoraLogo, { size: "md", lightText: true }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm leading-relaxed text-slate-400", children: copy.footer.tagline })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap items-center gap-2.5", children: socialItems.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "a",
          {
            href: item.href,
            target: "_blank",
            rel: "noopener noreferrer",
            "aria-label": item.name,
            className: `inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/90 text-slate-400 transition ${item.hoverClass}`,
            children: item.svg
          },
          item.name
        )) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 lg:col-span-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.columns.product }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "space-y-2.5 text-sm text-slate-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/features"), className: "hover:text-white", children: copy.footer.links.features }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/pricing"), className: "hover:text-white", children: copy.footer.links.pricing }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/download"), className: "hover:text-white", children: copy.footer.links.download }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/how-it-works"), className: "hover:text-white", children: copy.nav.howItWorks }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/about?section=roadmap"), className: "hover:text-white", children: copy.footer.links.roadmap }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/news"), className: "hover:text-white", children: isFr ? "Actualités" : "News" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/about?section=changelog"), className: "hover:text-white", children: copy.footer.links.changelog }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 lg:col-span-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.columns.resources }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "space-y-2.5 text-sm text-slate-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/help"), className: "hover:text-white", children: copy.footer.links.help }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/faq"), className: "hover:text-white", children: copy.footer.links.faq }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/features"), className: "hover:text-white", children: copy.footer.links.documentation }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/login"), className: "hover:text-white", children: copy.nav.signIn }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 lg:col-span-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.columns.legal }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "space-y-2.5 text-sm text-slate-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/privacy"), className: "hover:text-white", children: copy.footer.links.privacy }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/terms"), className: "hover:text-white", children: copy.footer.links.terms }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/cookies"), className: "hover:text-white", children: copy.footer.links.cookies }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/about"), className: "hover:text-white", children: copy.footer.links.legalNotice }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 lg:col-span-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.columns.contact }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "space-y-2.5 text-sm text-slate-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/contact"), className: "hover:text-white", children: copy.footer.links.contactPage }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: whatsappUrl,
                target: "_blank",
                rel: "noopener noreferrer",
                className: "inline-flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(MessageCircle, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.footer.links.whatsappSupport })
                ]
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "a",
              {
                href: `mailto:${(primaryContact == null ? void 0 : primaryContact.email) || "support@mindora.cm"}`,
                className: "break-all hover:text-white",
                children: (primaryContact == null ? void 0 : primaryContact.email) || "support@mindora.cm"
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "a",
              {
                href: `tel:${((primaryContact == null ? void 0 : primaryContact.phone) || "+237655001122").replace(/\s+/g, "")}`,
                className: "font-mono text-xs tabular-nums hover:text-white",
                children: (primaryContact == null ? void 0 : primaryContact.phone) || "+237 655 00 11 22"
              }
            ) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4 sm:col-span-2 lg:col-span-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.newsletterTitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed text-slate-400", children: copy.footer.newsletterDesc }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleNewsletter, className: "flex flex-col gap-2 sm:flex-row", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "email",
                required: true,
                value: email,
                onChange: (e) => setEmail(e.target.value),
                placeholder: copy.footer.newsletterPlaceholder,
                "aria-label": copy.footer.newsletterPlaceholder,
                className: "h-11 flex-1 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "submit",
                disabled: submitting,
                className: "h-11 shrink-0 whitespace-nowrap rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white transition hover:bg-[#4338CA] disabled:opacity-60",
                children: copy.footer.newsletterSubmit
              }
            )
          ] }),
          statusMsg && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1.5 text-xs text-emerald-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-3.5 w-3.5" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: statusMsg })
          ] }),
          statusErr && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-rose-400", children: statusErr }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2.5 pt-1", children: [
            ((_c = (_b = showcase.settings) == null ? void 0 : _b.playStoreUrl) == null ? void 0 : _c.trim()) ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: showcase.settings.playStoreUrl.trim(),
                target: "_blank",
                rel: "noopener noreferrer",
                onClick: () => trackEvent("apk_download_click", { store: "google_play", source: "footer" }),
                className: "min-h-[52px] rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-left transition hover:border-indigo-400/70 hover:bg-slate-800/90",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-white", children: copy.footer.storePlayLabel }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-emerald-300", children: isFr ? "Disponible" : "Live on Store" })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => navigate("/download"),
                className: "min-h-[52px] rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-left transition hover:border-indigo-400/70 hover:bg-slate-800/90",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-white", children: copy.footer.storePlayLabel }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-slate-300", children: copy.footer.storePlaySub })
                ]
              }
            ),
            ((_e = (_d = showcase.settings) == null ? void 0 : _d.appStoreUrl) == null ? void 0 : _e.trim()) ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: showcase.settings.appStoreUrl.trim(),
                target: "_blank",
                rel: "noopener noreferrer",
                onClick: () => trackEvent("apk_download_click", { store: "app_store", source: "footer" }),
                className: "min-h-[52px] rounded-xl border border-slate-700/80 bg-slate-900 px-3.5 py-2.5 text-left transition hover:border-indigo-400/70 hover:bg-slate-800/90",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-white", children: copy.footer.storeIosLabel }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-emerald-300", children: isFr ? "Disponible" : "Live on Store" })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => navigate("/download"),
                className: "min-h-[52px] rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5 text-left transition hover:border-slate-600 hover:bg-slate-800/80",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-slate-100", children: copy.footer.storeIosLabel }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-slate-300", children: copy.footer.storeIosSub })
                ]
              }
            )
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { children: copy.footer.copyright }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN),
            className: "inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-700",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "h-3.5 w-3.5" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: state.language === AppLanguage.FR ? "Français · Switch to English" : "English · Passer en Français" })
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ShowcaseAssistantWidget, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CookieConsentBanner, {})
  ] });
};
const CookieConsentBanner = () => {
  const { state, navigate, currentPath } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const [choice, setChoice] = reactExports.useState(() => getCookieConsent());
  reactExports.useEffect(() => {
    const onConsentChange = () => setChoice(getCookieConsent());
    window.addEventListener(COOKIE_CONSENT_EVENT, onConsentChange);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onConsentChange);
  }, []);
  if (choice) return null;
  const saveChoice = (value) => {
    setCookieConsent(value);
    setChoice(value);
    if (value === "accepted") {
      trackEvent("pageview", { page: currentPath || "/", lang: state.language });
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "aside",
    {
      "aria-label": isFr ? "Consentement aux cookies" : "Cookie consent",
      className: "fixed inset-x-3 bottom-3 z-40 mx-auto max-w-4xl rounded-2xl border border-slate-700 bg-slate-900/95 p-4 text-slate-100 shadow-2xl backdrop-blur-md sm:inset-x-6 sm:bottom-5",
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 space-y-1 text-xs leading-relaxed text-slate-300", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-sm font-bold text-white", children: isFr ? "Respect de votre vie privée" : "Your privacy matters" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { children: [
            isFr ? "MINDORA utilise uniquement des cookies essentiels pour l'authentification et vos préférences (langue, thème), ainsi que des mesures d'audience anonymisées avec votre accord." : "MINDORA uses essential cookies for session security and preferences (language, theme), plus privacy-friendly analytics if you consent.",
            " ",
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => navigate("/cookies"),
                className: "font-semibold text-indigo-400 underline hover:text-indigo-300",
                children: isFr ? "En savoir plus" : "Learn more"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => saveChoice("essential_only"),
              className: "min-h-[44px] rounded-xl border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700",
              children: isFr ? "Essentiels uniquement" : "Essential only"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => saveChoice("accepted"),
              className: "min-h-[44px] rounded-xl bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA]",
              children: isFr ? "Tout accepter" : "Accept all"
            }
          )
        ] })
      ] })
    }
  );
};
const IosNotifyModal = ({ open, onClose }) => {
  const { state, subscribeNewsletter } = useMindora();
  const copy = siteStrings(state.language);
  const [email, setEmail] = reactExports.useState("");
  const [submitting, setSubmitting] = reactExports.useState(false);
  const [done, setDone] = reactExports.useState(false);
  const [err, setErr] = reactExports.useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErr(null);
    const res = await subscribeNewsletter(email.trim(), "ios-waitlist");
    setSubmitting(false);
    if (res.ok) {
      trackEvent("newsletter_signup", { source: "ios-modal" });
      setDone(true);
    } else {
      setErr(res.error ?? "Could not join waitlist.");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    ResponsiveModal,
    {
      open,
      onClose,
      title: copy.download.iosModalTitle,
      subtitle: copy.download.iosModalDesc,
      closeLabel: copy.nav.closeMenu,
      maxWidthClass: "max-w-lg",
      children: done ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200", children: copy.download.iosSuccess }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: submit, className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: "email",
            required: true,
            value: email,
            onChange: (e) => setEmail(e.target.value),
            placeholder: copy.download.iosEmailPlaceholder,
            className: "h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          }
        ),
        err && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-rose-600", children: err }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-end gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              className: "min-h-[44px] rounded-xl px-4 text-xs font-semibold text-slate-600 dark:text-slate-300",
              children: copy.reviews.cancelCta
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "submit",
              disabled: submitting,
              className: "min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50",
              children: copy.download.iosSubmitCta
            }
          )
        ] })
      ] })
    }
  );
};
const ReviewModal = ({ open, onClose }) => {
  const { state, navigate, submitReview, showToast } = useMindora();
  const copy = siteStrings(state.language);
  const [rating, setRating] = reactExports.useState(5);
  const [comment, setComment] = reactExports.useState("");
  const [submitting, setSubmitting] = reactExports.useState(false);
  const [err, setErr] = reactExports.useState(null);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErr(null);
    const res = await submitReview(rating, comment.trim());
    setSubmitting(false);
    if (res.ok) {
      showToast(copy.reviews.submittedNotice, "success");
      setComment("");
      setRating(5);
      onClose();
    } else {
      setErr(res.error ?? "Failed to submit review.");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    ResponsiveModal,
    {
      open,
      onClose,
      title: copy.reviews.modalTitle,
      closeLabel: copy.nav.closeMenu,
      maxWidthClass: "max-w-lg",
      children: !state.isAuthenticated ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-slate-600 dark:text-slate-400", children: copy.reviews.signInToReview }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-end gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              className: "min-h-[44px] rounded-xl px-4 text-xs font-semibold text-slate-600 dark:text-slate-300",
              children: copy.reviews.cancelCta
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => {
                onClose();
                navigate("/login");
              },
              className: "min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]",
              children: copy.nav.signIn
            }
          )
        ] })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-xs font-semibold text-slate-700 dark:text-slate-300", children: copy.reviews.ratingLabel }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 flex items-center gap-1.5", children: [1, 2, 3, 4, 5].map((star) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => setRating(star),
              "aria-label": `${star} stars`,
              className: "rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                Star,
                {
                  className: `h-6 w-6 ${star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}`
                }
              )
            },
            star
          )) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-xs font-semibold text-slate-700 dark:text-slate-300", children: copy.reviews.commentLabel }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              rows: 4,
              required: true,
              minLength: 10,
              maxLength: 500,
              value: comment,
              onChange: (e) => setComment(e.target.value),
              placeholder: copy.reviews.commentPlaceholder,
              className: "mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            }
          )
        ] }),
        err && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-rose-600", children: err }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-end gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              className: "min-h-[44px] rounded-xl px-4 text-xs font-semibold text-slate-600 dark:text-slate-300",
              children: copy.reviews.cancelCta
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "submit",
              disabled: submitting,
              className: "min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA] disabled:opacity-50",
              children: copy.reviews.submitCta
            }
          )
        ] })
      ] })
    }
  );
};
export {
  AppScreenshot as A,
  FEATURE_SCREENSHOT_MAP as F,
  IosNotifyModal as I,
  PublicNavbar as P,
  ReviewModal as R,
  usePageSeo as a,
  PublicFooter as b,
  ApkUnavailableModal as c,
  usePublicShowcase as u
};
