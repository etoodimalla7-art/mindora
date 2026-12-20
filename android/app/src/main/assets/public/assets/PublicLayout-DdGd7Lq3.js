import { r as reactExports, A as AppLanguage, j as jsxRuntimeExports, n as resolveApiUrl, u as useMindora, s as siteStrings, K as MindoraLogo, G as Globe, D as Download, X, N as Menu, O as AnimatePresence, m as motion, k as MessageCircle, B as CircleCheck, R as ResponsiveModal, i as Star, S as Smartphone, V as CircleAlert, t as trackEvent, q as getCookieConsent, v as COOKIE_CONSENT_EVENT, J as setCookieConsent } from "./index-RU-5t2Nq.js";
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
const AppScreenshot = ({ src, alt, priority = false, className = "", caption }) => /* @__PURE__ */ jsxRuntimeExports.jsxs("figure", { className: `mx-auto flex max-w-[300px] flex-col items-center ${className}`, children: [
  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-[28px] border border-slate-200/80 bg-slate-950 shadow-2xl ring-1 ring-white/15 dark:border-slate-800", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
    "img",
    {
      src,
      alt,
      width: 540,
      height: 960,
      loading: priority ? "eager" : "lazy",
      decoding: priority ? "sync" : "async",
      fetchPriority: priority ? "high" : void 0,
      className: "block h-auto w-full object-cover"
    }
  ) }),
  caption && /* @__PURE__ */ jsxRuntimeExports.jsx("figcaption", { className: "mt-3 text-center text-xs font-medium text-slate-600 dark:text-slate-400", children: caption })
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
      className: `sticky top-0 z-40 w-full transition-colors duration-200 ${isTransparent ? "border-b border-white/10 bg-indigo-950/30 text-white backdrop-blur-md" : "border-b border-slate-200 bg-white/95 text-slate-900 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95 dark:text-slate-100"}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => handleNav("/"),
              className: "flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg",
              "aria-label": "MINDORA Home",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(MindoraLogo, { size: "sm", lightText: isTransparent })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "nav",
            {
              "aria-label": "Primary",
              className: "hidden items-center gap-7 lg:flex",
              children: navLinks.map((link) => {
                const active = currentPath.split("?")[0] === link.path;
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleNav(link.path),
                    className: `whitespace-nowrap shrink-0 text-sm font-medium transition-colors hover:underline underline-offset-4 ${isTransparent ? active ? "text-white underline" : "text-indigo-100 hover:text-white" : active ? "text-indigo-600 underline dark:text-indigo-400" : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"}`,
                    children: link.label
                  },
                  link.path
                );
              })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0 items-center gap-2.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN),
                "aria-label": state.language === AppLanguage.FR ? "Switch to English" : "Passer en français",
                className: `inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition ${isTransparent ? "border-white/25 bg-white/10 text-white hover:bg-white/20" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"}`,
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
                className: `hidden h-10 items-center px-3 text-xs font-semibold whitespace-nowrap shrink-0 sm:inline-flex ${isTransparent ? "text-indigo-100 hover:text-white" : "text-slate-700 hover:text-indigo-600 dark:text-slate-200"}`,
                children: "Admin"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => handleNav("/download"),
                className: `hidden h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition sm:inline-flex ${isTransparent ? "bg-white text-indigo-700 hover:bg-indigo-50" : "bg-[#4F46E5] text-white hover:bg-[#4338CA]"}`,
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
                className: "inline-flex h-10 w-10 items-center justify-center rounded-xl border border-current/15 lg:hidden",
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
            className: "border-t border-slate-200 bg-white px-4 py-4 text-slate-900 shadow-lg dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 lg:hidden",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1", children: [
              navLinks.map((link) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => handleNav(link.path),
                  className: "flex h-11 items-center rounded-xl px-3 text-left text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-900",
                  children: link.label
                },
                link.path
              )),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleNav("/admin"),
                    className: "h-11 rounded-xl border border-slate-300 text-xs font-semibold dark:border-slate-700",
                    children: "Admin"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => handleNav("/download"),
                    className: "flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#4F46E5] text-xs font-semibold text-white",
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
  var _a;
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
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("footer", { className: "border-t border-slate-800 bg-slate-950 text-slate-300", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col justify-between gap-8 border-b border-slate-800 pb-12 lg:flex-row lg:items-center", children: [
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
            className: `inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 transition ${item.hoverClass}`,
            children: item.svg
          },
          item.name
        )) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.columns.product }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "space-y-2.5 text-sm text-slate-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/features"), className: "hover:text-white", children: copy.footer.links.features }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/pricing"), className: "hover:text-white", children: copy.footer.links.pricing }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/download"), className: "hover:text-white", children: copy.footer.links.download }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/how-it-works"), className: "hover:text-white", children: copy.nav.howItWorks }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/about"), className: "hover:text-white", children: copy.footer.links.roadmap }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/news"), className: "hover:text-white", children: isFr ? "Actualités" : "News" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/about"), className: "hover:text-white", children: copy.footer.links.changelog }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.columns.resources }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "space-y-2.5 text-sm text-slate-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/help"), className: "hover:text-white", children: copy.footer.links.help }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/faq"), className: "hover:text-white", children: copy.footer.links.faq }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/features"), className: "hover:text-white", children: copy.footer.links.documentation }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/login"), className: "hover:text-white", children: copy.nav.signIn }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.columns.legal }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "space-y-2.5 text-sm text-slate-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/privacy"), className: "hover:text-white", children: copy.footer.links.privacy }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/terms"), className: "hover:text-white", children: copy.footer.links.terms }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/cookies"), className: "hover:text-white", children: copy.footer.links.cookies }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/about"), className: "hover:text-white", children: copy.footer.links.legalNotice }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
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
                className: "hover:text-white",
                children: (primaryContact == null ? void 0 : primaryContact.email) || "support@mindora.cm"
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "a",
              {
                href: `tel:${((primaryContact == null ? void 0 : primaryContact.phone) || "+237655001122").replace(/\s+/g, "")}`,
                className: "hover:text-white",
                children: (primaryContact == null ? void 0 : primaryContact.phone) || "+237 655 00 11 22"
              }
            ) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4 sm:col-span-2", children: [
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
                className: "h-11 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "submit",
                disabled: submitting,
                className: "h-11 rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition hover:bg-[#4338CA] disabled:opacity-60",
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
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => navigate("/download"),
                className: "rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-left transition hover:border-indigo-500/60",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-white", children: copy.footer.storePlayLabel }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-slate-400", children: copy.footer.storePlaySub })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => navigate("/download"),
                className: "rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-left opacity-80 transition hover:border-slate-600",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-slate-200", children: copy.footer.storeIosLabel }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-slate-400", children: copy.footer.storeIosSub })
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
