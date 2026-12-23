import { c as createLucideIcon, u as useMindora, A as AppLanguage, s as siteStrings, r as reactExports, t as trackEvent, j as jsxRuntimeExports, M as MotionConfig, m as motion, S as Smartphone, a as ArrowRight, U as UserPlus, b as Sparkles, T as Trophy, C as Check, d as MessageSquarePlus, e as Swords, f as ChartColumn, g as Users, h as Calendar, L as Layers, F as FileText, i as Star, D as Download, Q as QRCodeSVG } from "./index-C-KhVX2a.js";
import { u as usePublicShowcase, a as usePageSeo, P as PublicNavbar, A as AppScreenshot, F as FEATURE_SCREENSHOT_MAP, b as PublicFooter, I as IosNotifyModal, R as ReviewModal, c as ApkUnavailableModal } from "./PublicLayout-BH3jAO3B.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["line", { x1: "10", x2: "14", y1: "2", y2: "2", key: "14vaq8" }],
  ["line", { x1: "12", x2: "15", y1: "14", y2: "11", key: "17fdiu" }],
  ["circle", { cx: "12", cy: "14", r: "8", key: "1e1u0o" }]
];
const Timer = createLucideIcon("timer", __iconNode);
const FEATURE_ICONS = {
  ai_tutor: Sparkles,
  past_papers: FileText,
  flashcards: Layers,
  mock_exams: Timer,
  planner: Calendar,
  study_groups: Users,
  progress: ChartColumn,
  gamification: Swords,
  profile: UserPlus,
  support: MessageSquarePlus
};
const STEP_ICONS = [UserPlus, Sparkles, Trophy];
const PublicHomeView = () => {
  var _a, _b, _c, _d;
  const { state, navigate, refreshPublicSiteData, hasNativeApk } = useMindora();
  const showcase = usePublicShowcase(state.language, true);
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const [iosModalOpen, setIosModalOpen] = reactExports.useState(false);
  const [reviewModalOpen, setReviewModalOpen] = reactExports.useState(false);
  const [apkModalOpen, setApkModalOpen] = reactExports.useState(false);
  const [reviewSort, setReviewSort] = reactExports.useState("recent");
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "home", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);
  const homeFeatures = copy.features.items.slice(0, 8);
  const plans = state.publicPlans.length > 0 ? state.publicPlans : state.settings.subscriptionPlans;
  const reviews = state.publicReviews || [];
  const reviewStats = reactExports.useMemo(() => {
    const totalCount = reviews.length;
    const averageRating = totalCount > 0 ? Math.round(reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / totalCount * 10) / 10 : 0;
    return { totalCount, averageRating };
  }, [reviews]);
  const sortedReviews = reactExports.useMemo(() => {
    const list = [...reviews];
    if (reviewSort === "highest") {
      list.sort((a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt));
    } else if (reviewSort === "lowest") {
      list.sort((a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt));
    } else {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  }, [reviews, reviewSort]);
  const appSchema = reactExports.useMemo(
    () => ({
      averageRating: reviewStats.averageRating,
      ratingCount: reviewStats.totalCount
    }),
    [reviewStats.averageRating, reviewStats.totalCount]
  );
  usePageSeo({
    title: copy.seo.home.title,
    description: copy.seo.home.description,
    path: "/",
    language: state.language,
    image: "/screenshots/screenshot-01-dashboard.webp",
    appSchema
  });
  const qrTargetUrl = typeof window !== "undefined" ? `${window.location.origin}${hasNativeApk ? "/app-release.apk" : "/download"}` : `https://mindora.dev${hasNativeApk ? "/app-release.apk" : "/download"}`;
  const playStoreUrl = ((_b = (_a = showcase.settings) == null ? void 0 : _a.playStoreUrl) == null ? void 0 : _b.trim()) || null;
  const appStoreUrl = ((_d = (_c = showcase.settings) == null ? void 0 : _c.appStoreUrl) == null ? void 0 : _d.trim()) || null;
  const scrollToFeatures = () => {
    const el = document.getElementById("home-features");
    if (el) el.scrollIntoView({ behavior: "smooth" });
    else navigate("/features");
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(MotionConfig, { reducedMotion: "user", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-50", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(PublicNavbar, { heroOverlay: true }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "relative overflow-hidden bg-[#0B1020] text-white", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          "aria-hidden": "true",
          className: "pointer-events-none absolute inset-0",
          style: {
            backgroundImage: "radial-gradient(62% 55% at 72% 40%, rgba(99, 102, 241, 0.24) 0%, rgba(79, 70, 229, 0.08) 45%, transparent 78%), radial-gradient(48% 44% at 15% 85%, rgba(99, 102, 241, 0.14) 0%, transparent 70%)"
          }
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          "aria-hidden": "true",
          className: "pointer-events-none absolute inset-0 opacity-[0.06]",
          style: {
            backgroundImage: "linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "56px 56px"
          }
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 18 },
            animate: { opacity: 1, y: 0 },
            transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
            className: "space-y-6 lg:col-span-7",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300", children: copy.hero.kicker }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "h1",
                {
                  className: "font-display font-extrabold tracking-[-0.03em] text-white text-balance",
                  style: { fontSize: "clamp(2.35rem, 4.4vw, 3.85rem)", lineHeight: 1.07 },
                  children: copy.hero.title
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-[54ch] text-base leading-relaxed text-slate-300 sm:text-lg", children: copy.hero.subtitle }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-3.5 pt-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      trackEvent("apk_download_click", { source: "hero_download_page" });
                      navigate("/download");
                    },
                    className: "inline-flex h-12 w-full shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-white px-6 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-slate-100 sm:w-auto sm:min-w-[196px]",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-4 w-4 text-[#4F46E5]" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.hero.ctaApk })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: scrollToFeatures,
                    className: "inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white transition hover:border-white/35 hover:bg-white/10",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.hero.ctaFeatures }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-1", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => navigate("/reviews"),
                  className: "inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 transition hover:text-white",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Voir les avis d'étudiants" : "Read student reviews" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-3.5 w-3.5" })
                  ]
                }
              ) })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { opacity: 0, y: 24 },
            animate: { opacity: 1, y: 0 },
            transition: { duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] },
            className: "lg:col-span-5",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              AppScreenshot,
              {
                src: "/screenshots/screenshot-01-dashboard.webp",
                alt: isFr ? "Capture réelle du tableau de bord MINDORA sur mobile" : "Real MINDORA mobile dashboard screenshot",
                priority: true,
                variant: "dark",
                className: "max-w-[285px] sm:max-w-[305px]"
              }
            )
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "section",
      {
        id: "how-it-works",
        className: "border-b border-slate-200/80 bg-slate-50/75 py-20 dark:border-slate-800/80 dark:bg-slate-900/35 lg:py-28",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 16 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true, amount: 0.3 },
              transition: { duration: 0.4 },
              className: "mx-auto max-w-2xl text-center",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-3xl font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-4xl text-balance", children: copy.howItWorks.title }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400", children: copy.howItWorks.subtitle })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-14 grid items-stretch gap-6 lg:grid-cols-3", children: copy.howItWorks.steps.map((step, idx) => {
            const StepIcon = STEP_ICONS[idx] || Sparkles;
            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.div,
              {
                initial: { opacity: 0, y: 18 },
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true, amount: 0.2 },
                transition: { duration: 0.4, delay: idx * 0.08 },
                className: "flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-7 transition duration-200 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-400", children: /* @__PURE__ */ jsxRuntimeExports.jsx(StepIcon, { className: "h-5 w-5" }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-xs font-semibold text-slate-400 tabular-nums", children: [
                        step.number,
                        " / 03"
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-6 font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white", children: step.title }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: step.description })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-7 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800", children: [
                    idx === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-slate-700 dark:text-slate-300", children: isFr ? "Système : Francophone · BAC C" : "Track: Anglophone · GCE A-Level" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4 shrink-0 text-emerald-500" })
                    ] }),
                    idx === 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-slate-700 dark:text-slate-300", children: isFr ? "Mode RAG Document + Fiches SM-2" : "Document RAG + SM-2 Cards" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-4 w-4 shrink-0 text-[#4F46E5] dark:text-indigo-400" })
                    ] }),
                    idx === 2 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-medium text-slate-700 dark:text-slate-300", children: isFr ? "Score Examen Blanc · Corrigé" : "Mock Exam Score · Rubric" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Trophy, { className: "h-4 w-4 shrink-0 text-amber-500" })
                    ] })
                  ] })
                ]
              },
              step.number
            );
          }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-12 text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => navigate("/how-it-works"),
              className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-400 dark:hover:text-indigo-300",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.howItWorks.viewAllCta }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
              ]
            }
          ) })
        ] })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { id: "home-features", className: "py-20 lg:py-28", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          initial: { opacity: 0, y: 16 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.3 },
          transition: { duration: 0.4 },
          className: "mx-auto max-w-2xl text-center",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl text-balance", children: copy.features.title }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-base text-slate-600 dark:text-slate-400", children: copy.features.subtitle })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-10 divide-y divide-slate-200/80 dark:divide-slate-800/80", children: homeFeatures.map((feat, idx) => {
        const Icon = FEATURE_ICONS[feat.mockupType] || Sparkles;
        const reverse = idx % 2 === 1;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-16 lg:py-20",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  initial: { opacity: 0, y: 18 },
                  whileInView: { opacity: 1, y: 0 },
                  viewport: { once: true, amount: 0.25 },
                  transition: { duration: 0.4 },
                  className: `space-y-5 lg:col-span-6 ${reverse ? "lg:order-2" : "lg:order-1"}`,
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50/80 text-[#4F46E5] dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-400", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { className: "h-5 w-5" }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-xs font-semibold text-slate-400 tabular-nums", children: [
                        String(idx + 1).padStart(2, "0"),
                        " / 08"
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-3xl", children: feat.title }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-[52ch] text-base leading-relaxed text-slate-600 dark:text-slate-400", children: feat.shortDesc }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300", children: feat.benefits.map((b) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "mt-0.5 h-4 w-4 shrink-0 text-emerald-500" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: b })
                    ] }, b)) })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.div,
                {
                  initial: { opacity: 0, y: 18 },
                  whileInView: { opacity: 1, y: 0 },
                  viewport: { once: true, amount: 0.25 },
                  transition: { duration: 0.4, delay: 0.06 },
                  className: `lg:col-span-6 ${reverse ? "lg:order-1" : "lg:order-2"}`,
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-3xl border border-slate-200/80 bg-slate-50/90 px-6 py-10 sm:px-10 dark:border-slate-800 dark:bg-slate-900/60", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    AppScreenshot,
                    {
                      src: FEATURE_SCREENSHOT_MAP[feat.mockupType].src,
                      alt: isFr ? FEATURE_SCREENSHOT_MAP[feat.mockupType].altFr : FEATURE_SCREENSHOT_MAP[feat.mockupType].altEn,
                      className: "max-w-[270px] sm:max-w-[285px]"
                    }
                  ) })
                }
              )
            ]
          },
          feat.id
        );
      }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-16 text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => navigate("/features"),
          className: "inline-flex h-12 items-center gap-2 rounded-xl border border-[#4F46E5] px-6 text-sm font-semibold text-[#4F46E5] transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.features.viewAllCta }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
          ]
        }
      ) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "section",
      {
        id: "reviews",
        className: "border-y border-slate-200/80 bg-slate-50/75 py-20 dark:border-slate-800/80 dark:bg-slate-900/35 lg:py-28",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-2xl", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl", children: copy.reviews.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-base text-slate-600 dark:text-slate-400", children: copy.reviews.subtitle })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => setReviewModalOpen(true),
                className: "inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition hover:bg-[#4338CA]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquarePlus, { className: "h-4 w-4" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.reviews.leaveReviewCta })
                ]
              }
            )
          ] }),
          reviewStats.totalCount > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "h-5 w-5 fill-amber-400 text-amber-400" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white", children: reviewStats.averageRating.toFixed(1) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-medium text-slate-500 dark:text-slate-400", children: [
                  "/ 5 · ",
                  copy.reviews.averageLabel
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300", children: [
                reviewStats.totalCount,
                " ",
                copy.reviews.countLabel
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", role: "group", "aria-label": "Sort reviews", children: [
              { id: "recent", label: copy.reviews.sortRecent },
              { id: "highest", label: copy.reviews.sortHighest },
              { id: "lowest", label: copy.reviews.sortLowest }
            ].map((opt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: () => setReviewSort(opt.id),
                className: `min-h-[38px] rounded-xl px-3 text-xs font-semibold transition ${reviewSort === opt.id ? "bg-[#4F46E5] text-white" : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"}`,
                children: opt.label
              },
              opt.id
            )) })
          ] }),
          showcase.testimonials.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3", children: showcase.testimonials.slice(0, 6).map((t) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "article",
            {
              className: "flex flex-col justify-between rounded-2xl border border-indigo-200/80 bg-white p-6 shadow-xs dark:border-indigo-900/50 dark:bg-slate-900",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1", "aria-label": `${t.rating} / 5`, children: [1, 2, 3, 4, 5].map((star) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Star,
                    {
                      className: `h-4 w-4 ${star <= t.rating ? "fill-amber-400 text-amber-400" : "text-slate-200 dark:text-slate-700"}`
                    },
                    star
                  )) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300", children: [
                    "“",
                    isFr ? t.quoteFr : t.quoteEn,
                    "”"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs font-bold text-slate-900 dark:text-white", children: t.authorName }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-[11px] text-slate-500", children: [t.roleOrExam, t.school, t.city].filter(Boolean).join(" · ") })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400", children: isFr ? "Sélection" : "Featured" })
                ] })
              ]
            },
            t.id
          )) }),
          sortedReviews.length === 0 && showcase.testimonials.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-10 rounded-2xl border border-slate-200/90 bg-white px-6 py-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/80", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "mx-auto h-7 w-7 text-amber-400" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-4 font-display text-lg font-bold text-slate-900 dark:text-white", children: copy.reviews.emptyTitle }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: copy.reviews.emptyDescription })
          ] }) : sortedReviews.length > 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3", children: sortedReviews.slice(0, 6).map((rev) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "article",
            {
              className: "flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1", "aria-label": `${rev.rating} / 5`, children: [1, 2, 3, 4, 5].map((star) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                    Star,
                    {
                      className: `h-4 w-4 ${star <= rev.rating ? "fill-amber-400 text-amber-400" : "text-slate-200 dark:text-slate-700"}`
                    },
                    star
                  )) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300", children: [
                    "“",
                    rev.comment,
                    "”"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-w-0 items-center gap-2.5", children: [
                    rev.userAvatarUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "img",
                      {
                        src: rev.userAvatarUrl,
                        alt: rev.userName,
                        width: 36,
                        height: 36,
                        referrerPolicy: "no-referrer",
                        loading: "lazy",
                        decoding: "async",
                        className: "h-9 w-9 shrink-0 rounded-full object-cover"
                      }
                    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-display text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300", children: rev.userInitials }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-xs font-bold text-slate-900 dark:text-white", children: rev.userName }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-[11px] text-slate-500", children: [rev.school, rev.city].filter(Boolean).join(" · ") || rev.level })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 font-mono text-[11px] text-slate-400 tabular-nums", children: rev.createdAt })
                ] })
              ]
            },
            rev.id
          )) }) : null
        ] })
      }
    ),
    showcase.news.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16 lg:py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white", children: isFr ? "Actualités & Conseils" : "News & Exam Tips" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-base text-slate-600 dark:text-slate-400", children: isFr ? "Dernières mises à jour MINDORA et conseils pour réussir vos examens." : "Latest MINDORA updates and practical tips to ace your exams." })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => navigate("/news"),
            className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Voir tous les articles" : "View all articles" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3", children: showcase.news.slice(0, 3).map((article) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => navigate(`/news/${article.slug}`),
          className: "flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 text-left transition duration-200 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400", children: article.category }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mx-2 text-slate-300 dark:text-slate-700", children: "·" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: article.publishedAt })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-lg font-bold leading-snug text-slate-900 dark:text-white", children: isFr ? article.titleFr : article.titleEn }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: isFr ? article.excerptFr : article.excerptEn })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Lire l'article" : "Read article" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-3.5 w-3.5" })
            ] })
          ]
        },
        article.id
      )) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { id: "pricing", className: "py-20 lg:py-28", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-2xl text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl text-balance", children: copy.pricing.title }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-base text-slate-600 dark:text-slate-400", children: copy.pricing.subtitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400", children: copy.pricing.betaNotice })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-14 grid items-stretch gap-6 lg:grid-cols-3", children: plans.map((plan) => {
        const isPopular = Boolean(plan.badge);
        const featList = isFr ? plan.featuresFr : plan.featuresEn;
        const priceDisplay = plan.priceMonthlyXaf === 0 ? copy.pricing.freeLabel : `${plan.priceMonthlyXaf.toLocaleString(isFr ? "fr-FR" : "en-US")} XAF`;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: `flex flex-col justify-between rounded-2xl border p-7 transition duration-200 ${isPopular ? "border-slate-950 bg-slate-950 text-white shadow-xl dark:border-indigo-500/80 dark:bg-indigo-950/35" : "border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "h3",
                    {
                      className: `font-display text-xl font-bold ${isPopular ? "text-white" : "text-slate-900 dark:text-white"}`,
                      children: isFr ? plan.nameFr : plan.name
                    }
                  ),
                  isPopular && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-300", children: copy.pricing.popularLabel })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-5 flex items-baseline gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: `font-display text-3xl font-extrabold tabular-nums ${isPopular ? "text-white" : "text-slate-900 dark:text-white"}`,
                      children: priceDisplay
                    }
                  ),
                  plan.priceMonthlyXaf > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `text-sm ${isPopular ? "text-slate-300" : "text-slate-500"}`, children: copy.pricing.perMonth })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "p",
                  {
                    className: `mt-1 font-mono text-xs tabular-nums ${isPopular ? "text-slate-300" : "text-slate-500"}`,
                    children: [
                      plan.creditsMonthly,
                      " ",
                      copy.pricing.creditsLabel
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "ul",
                  {
                    className: `mt-6 space-y-3 border-t pt-6 text-sm ${isPopular ? "border-white/15 text-slate-200" : "border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-300"}`,
                    children: featList.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Check,
                        {
                          className: `mt-0.5 h-4 w-4 shrink-0 ${isPopular ? "text-emerald-400" : "text-emerald-500"}`
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: f })
                    ] }, f))
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => navigate("/download"),
                  className: `mt-8 h-12 w-full rounded-xl text-sm font-semibold transition ${isPopular ? "bg-white text-slate-950 hover:bg-slate-100" : "border border-slate-300 text-slate-800 hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-slate-700 dark:text-slate-100 dark:hover:border-indigo-400 dark:hover:text-indigo-300"}`,
                  children: copy.nav.download
                }
              )
            ]
          },
          plan.id
        );
      }) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "px-4 pb-20 pt-4 sm:px-6 lg:px-8 lg:pb-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-slate-800/80 bg-[#0B1020] px-6 py-14 text-white sm:px-10 lg:px-14 lg:py-16", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          "aria-hidden": "true",
          className: "pointer-events-none absolute inset-0",
          style: {
            backgroundImage: "radial-gradient(58% 68% at 85% 50%, rgba(99, 102, 241, 0.22) 0%, transparent 72%)"
          }
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative grid items-center gap-12 lg:grid-cols-12", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6 lg:col-span-7", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-3xl font-extrabold tracking-[-0.02em] text-white sm:text-4xl text-balance", children: copy.download.title }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-[52ch] text-base leading-relaxed text-slate-300", children: copy.download.subtitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-3 pt-2", children: [
            playStoreUrl ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: playStoreUrl,
                target: "_blank",
                rel: "noopener noreferrer",
                onClick: () => trackEvent("apk_download_click", { store: "google_play", source: "home_cta" }),
                className: "inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-white px-6 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-slate-100 sm:w-auto sm:min-w-[200px]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-4 w-4 text-[#4F46E5]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.download.playStoreLabel })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: "/app-release.apk",
                download: "mindora-app-release.apk",
                onClick: (e) => {
                  trackEvent("apk_download_click", { source: "download_section", hasNativeApk });
                  if (!hasNativeApk) {
                    e.preventDefault();
                    setApkModalOpen(true);
                  }
                },
                className: "inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-white px-6 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-slate-100 sm:w-auto sm:min-w-[200px]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-4 w-4 text-[#4F46E5]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.download.androidCta })
                ]
              }
            ),
            appStoreUrl ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: appStoreUrl,
                target: "_blank",
                rel: "noopener noreferrer",
                onClick: () => trackEvent("apk_download_click", { store: "app_store", source: "home_cta" }),
                className: "inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/15",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-4 w-4" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.download.appStoreLabel })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  disabled: true,
                  className: "inline-flex h-12 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 text-sm font-semibold text-slate-300",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-4 w-4" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.download.iosCta })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setIosModalOpen(true),
                  className: "inline-flex h-12 items-center justify-center whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/15",
                  children: copy.download.iosNotifyCta
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "inline-flex flex-col items-start gap-4 rounded-2xl border border-white/15 bg-white/[0.04] p-4 sm:flex-row sm:items-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "shrink-0 rounded-xl bg-white p-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx(QRCodeSVG, { value: qrTargetUrl, size: 92, level: "M" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-xs space-y-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-sm font-bold text-white", children: copy.download.qrTitle }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed text-slate-300", children: copy.download.qrDesc }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  onClick: () => navigate("/download"),
                  className: "inline-flex items-center gap-1 pt-1 text-xs font-semibold text-indigo-300 transition hover:text-white",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Voir la page /download" : "Open /download page" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-3.5 w-3.5" })
                  ]
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          AppScreenshot,
          {
            src: "/screenshots/screenshot-02-ai-tutor.webp",
            alt: isFr ? "Capture réelle du Tuteur IA MINDORA sur mobile" : "Real MINDORA AI Tutor mobile screenshot",
            variant: "dark",
            className: "max-w-[270px]"
          }
        ) })
      ] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(PublicFooter, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(IosNotifyModal, { open: iosModalOpen, onClose: () => setIosModalOpen(false) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ReviewModal, { open: reviewModalOpen, onClose: () => setReviewModalOpen(false) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ApkUnavailableModal, { open: apkModalOpen, onClose: () => setApkModalOpen(false) })
  ] }) });
};
export {
  PublicHomeView
};
