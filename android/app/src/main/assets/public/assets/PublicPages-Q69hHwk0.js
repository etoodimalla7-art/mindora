import { c as createLucideIcon, u as useMindora, A as AppLanguage, s as siteStrings, r as reactExports, t as trackEvent, j as jsxRuntimeExports, k as MessageCircle, l as Mail, n as resolveApiUrl, E as ExternalLink, Q as QRCodeSVG, D as Download, G as Globe, o as Copy, S as Smartphone, C as Check, p as ChevronDown, m as motion, a as ArrowRight, q as getCookieConsent, v as COOKIE_CONSENT_EVENT, w as ArrowLeft, x as Search, y as ShieldCheck, z as MapPin, P as Phone, M as MotionConfig, B as CircleCheck, H as Send, I as resetCookieConsent, J as setCookieConsent } from "./index-C-KhVX2a.js";
import { a as usePageSeo, u as usePublicShowcase, A as AppScreenshot, I as IosNotifyModal, c as ApkUnavailableModal, F as FEATURE_SCREENSHOT_MAP, P as PublicNavbar, b as PublicFooter } from "./PublicLayout-BH3jAO3B.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  ["path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", key: "1rqfz7" }],
  ["path", { d: "M14 2v4a2 2 0 0 0 2 2h4", key: "tnqrlb" }],
  ["path", { d: "M12 18v-6", key: "17g6i2" }],
  ["path", { d: "m9 15 3 3 3-3", key: "1npd3o" }]
];
const FileDown = createLucideIcon("file-down", __iconNode);
const PublicShell = ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx(MotionConfig, { reducedMotion: "user", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-screen flex-col bg-white text-slate-900 dark:bg-[#0B1020] dark:text-slate-50", children: [
  /* @__PURE__ */ jsxRuntimeExports.jsx(PublicNavbar, {}),
  /* @__PURE__ */ jsxRuntimeExports.jsx("main", { className: "flex-1", children }),
  /* @__PURE__ */ jsxRuntimeExports.jsx(PublicFooter, {})
] }) });
const ContactFormCard = ({ compact = false }) => {
  const { state, submitContactMessage } = useMindora();
  const copy = siteStrings(state.language);
  const [name, setName] = reactExports.useState(state.user.name || "");
  const [email, setEmail] = reactExports.useState(state.user.email || "");
  const [subject, setSubject] = reactExports.useState("");
  const [message, setMessage] = reactExports.useState("");
  const [submitting, setSubmitting] = reactExports.useState(false);
  const [success, setSuccess] = reactExports.useState(false);
  const [errorMsg, setErrorMsg] = reactExports.useState(null);
  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccess(false);
    const res = await submitContactMessage({ name, email, subject, message });
    setSubmitting(false);
    if (res.ok) {
      trackEvent("contact_form_submit");
      setSuccess(true);
      setSubject("");
      setMessage("");
    } else {
      setErrorMsg(res.error || "Error");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      className: `rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${compact ? "p-6" : "p-7 sm:p-8"}`,
      children: success ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-5 w-5 shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.contact.successMsg })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setSuccess(false),
            className: "mt-4 text-xs font-semibold underline",
            children: copy.contact.submitCta
          }
        )
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit, className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-4 sm:grid-cols-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-xs font-semibold text-slate-700 dark:text-slate-300", children: copy.contact.nameLabel }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                required: true,
                minLength: 2,
                maxLength: 100,
                value: name,
                onChange: (e) => setName(e.target.value),
                placeholder: copy.contact.namePlaceholder,
                className: "mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-xs font-semibold text-slate-700 dark:text-slate-300", children: copy.contact.emailLabel }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "email",
                required: true,
                value: email,
                onChange: (e) => setEmail(e.target.value),
                placeholder: copy.contact.emailPlaceholder,
                className: "mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-xs font-semibold text-slate-700 dark:text-slate-300", children: copy.contact.subjectLabel }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "text",
              required: true,
              minLength: 2,
              maxLength: 140,
              value: subject,
              onChange: (e) => setSubject(e.target.value),
              placeholder: copy.contact.subjectPlaceholder,
              className: "mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-xs font-semibold text-slate-700 dark:text-slate-300", children: copy.contact.messageLabel }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              rows: compact ? 4 : 5,
              required: true,
              minLength: 10,
              maxLength: 2e3,
              value: message,
              onChange: (e) => setMessage(e.target.value),
              placeholder: copy.contact.messagePlaceholder,
              className: "mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            }
          )
        ] }),
        errorMsg && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-medium text-rose-600", children: errorMsg }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "submit",
            disabled: submitting,
            className: "inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-sm font-semibold text-white transition hover:bg-[#4338CA] disabled:opacity-50",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: submitting ? copy.contact.sending : copy.contact.submitCta })
            ]
          }
        )
      ] })
    }
  );
};
const FeaturesPage = () => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  usePageSeo({
    title: copy.seo.features.title,
    description: copy.seo.features.description,
    path: "/features",
    language: state.language,
    image: "/screenshots/screenshot-01-dashboard.webp"
  });
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "features", lang: state.language });
  }, [state.language]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-4xl px-4 text-center sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance", children: copy.features.pageTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg", children: copy.features.pageSubtitle })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "py-12 lg:py-16", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-7xl divide-y divide-slate-200/80 px-4 sm:px-6 lg:px-8 dark:divide-slate-800/80", children: copy.features.items.map((item, idx) => {
        const reverse = idx % 2 === 1;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 18 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.4 },
            className: "grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-16 lg:py-20",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `space-y-4 lg:col-span-6 ${reverse ? "lg:order-2" : "lg:order-1"}`, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-xs font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400", children: [
                  String(idx + 1).padStart(2, "0"),
                  " / ",
                  String(copy.features.items.length).padStart(2, "0")
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-3xl", children: item.title }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-[52ch] text-base leading-relaxed text-slate-600 dark:text-slate-400", children: item.longDesc }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-2.5 pt-2 text-sm text-slate-700 dark:text-slate-300", children: item.benefits.map((b) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "mt-0.5 h-4 w-4 shrink-0 text-emerald-500" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: b })
                ] }, b)) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `lg:col-span-6 ${reverse ? "lg:order-1" : "lg:order-2"}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-3xl border border-slate-200/80 bg-slate-50/90 px-6 py-10 sm:px-10 dark:border-slate-800 dark:bg-slate-900/60", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                AppScreenshot,
                {
                  src: FEATURE_SCREENSHOT_MAP[item.mockupType].src,
                  alt: isFr ? FEATURE_SCREENSHOT_MAP[item.mockupType].altFr : FEATURE_SCREENSHOT_MAP[item.mockupType].altEn,
                  className: "max-w-[270px] sm:max-w-[285px]"
                }
              ) }) })
            ]
          },
          item.id
        );
      }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto mt-20 flex max-w-3xl flex-wrap justify-center gap-3 px-4 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => navigate("/download"),
            className: "inline-flex h-12 items-center gap-2 rounded-xl bg-[#4F46E5] px-7 text-sm font-semibold text-white transition hover:bg-[#4338CA]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.nav.download })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => navigate("/reviews"),
            className: "inline-flex h-12 items-center gap-2 rounded-xl border border-[#4F46E5] px-7 text-sm font-semibold text-[#4F46E5] transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.reviews.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
            ]
          }
        )
      ] })
    ] })
  ] });
};
const formatBytesMb = (bytes) => {
  if (!bytes || !Number.isFinite(bytes)) return null;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
const DownloadPage = () => {
  var _a, _b, _c, _d, _e, _f;
  const { state, navigate, hasNativeApk, showToast } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const [iosModalOpen, setIosModalOpen] = reactExports.useState(false);
  const [apkModalOpen, setApkModalOpen] = reactExports.useState(false);
  const [openFaq, setOpenFaq] = reactExports.useState(0);
  const [versionInfo, setVersionInfo] = reactExports.useState(null);
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "download", lang: state.language });
    fetch(resolveApiUrl("/api/app/version")).then((res) => res.ok ? res.json() : null).then((data) => {
      if (data) setVersionInfo(data);
    }).catch(() => {
    });
  }, [state.language]);
  const faqSchema = reactExports.useMemo(() => copy.download.faqItems, [copy.download.faqItems]);
  usePageSeo({
    title: copy.seo.download.title,
    description: copy.seo.download.description,
    path: "/download",
    language: state.language,
    image: "/screenshots/screenshot-01-dashboard.webp",
    faqSchema,
    appSchema: {}
  });
  const showcase = usePublicShowcase(state.language, false);
  const customApkUrl = ((_b = (_a = showcase.settings) == null ? void 0 : _a.apkDownloadUrl) == null ? void 0 : _b.trim()) || "";
  const binaryReady = Boolean(customApkUrl || (versionInfo == null ? void 0 : versionInfo.hasNativeBinary) || hasNativeApk);
  const playStoreUrl = ((_d = (_c = showcase.settings) == null ? void 0 : _c.playStoreUrl) == null ? void 0 : _d.trim()) || (versionInfo == null ? void 0 : versionInfo.playStoreUrl) || null;
  const appStoreUrl = ((_f = (_e = showcase.settings) == null ? void 0 : _e.appStoreUrl) == null ? void 0 : _f.trim()) || (versionInfo == null ? void 0 : versionInfo.appStoreUrl) || null;
  const apkHref = customApkUrl || "/app-release.apk";
  const sizeLabel = formatBytesMb((versionInfo == null ? void 0 : versionInfo.apkSizeBytes) ?? null);
  const qrUrl = customApkUrl ? customApkUrl : typeof window !== "undefined" ? `${window.location.origin}${binaryReady ? "/app-release.apk" : "/download"}` : `https://mindora.dev${binaryReady ? "/app-release.apk" : "/download"}`;
  const screenshots = reactExports.useMemo(
    () => [
      {
        src: "/screenshots/screenshot-01-dashboard.webp",
        label: isFr ? "Accueil" : "Home",
        alt: isFr ? "Capture réelle de l'écran d'accueil MINDORA" : "Real MINDORA home screen"
      },
      {
        src: "/screenshots/screenshot-02-ai-tutor.webp",
        label: isFr ? "Tuteur IA" : "AI Tutor",
        alt: isFr ? "Capture réelle du Tuteur IA MINDORA" : "Real MINDORA AI Tutor screen"
      },
      {
        src: "/screenshots/screenshot-05-flashcards.webp",
        label: "Flashcards SM-2",
        alt: isFr ? "Capture réelle des flashcards SM-2" : "Real MINDORA SM-2 flashcards screen"
      },
      {
        src: "/screenshots/screenshot-03-mock-exam.webp",
        label: isFr ? "Quiz & Examens" : "Quiz & Mock Exams",
        alt: isFr ? "Capture réelle d'un examen blanc MINDORA" : "Real MINDORA mock exam screen"
      },
      {
        src: "/screenshots/screenshot-06-study-groups.webp",
        label: isFr ? "Chat & Groupes" : "Chat & Groups",
        alt: isFr ? "Capture réelle des groupes d'étude MINDORA" : "Real MINDORA study groups screen"
      },
      {
        src: "/screenshots/screenshot-07-progress.webp",
        label: isFr ? "Profil & Progression" : "Profile & Progress",
        alt: isFr ? "Capture réelle du suivi de progression" : "Real MINDORA progress screen"
      }
    ],
    [isFr]
  );
  const copySha = async () => {
    if (!(versionInfo == null ? void 0 : versionInfo.apkSha256)) return;
    try {
      await navigator.clipboard.writeText(versionInfo.apkSha256);
      showToast(isFr ? "Empreinte SHA-256 copiée" : "SHA-256 checksum copied", "success");
    } catch {
      showToast(isFr ? "Copie impossible" : "Copy failed", "error");
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "relative overflow-hidden bg-[#0B1020] py-16 text-white lg:py-24", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          "aria-hidden": "true",
          className: "pointer-events-none absolute inset-0",
          style: {
            backgroundImage: "radial-gradient(58% 60% at 78% 36%, rgba(99, 102, 241, 0.24) 0%, transparent 74%)"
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
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6 lg:col-span-7", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300", children: isFr ? "Android 8+ · iOS 15+ · Web App" : "Android 8+ · iOS 15+ · Web App" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl text-balance", children: copy.download.pageTitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-[56ch] text-base leading-relaxed text-slate-300 sm:text-lg", children: copy.download.pageSubtitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-3 pt-2 sm:grid-cols-2", children: [
            playStoreUrl ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: playStoreUrl,
                target: "_blank",
                rel: "noopener noreferrer",
                onClick: () => trackEvent("apk_download_click", { store: "google_play" }),
                className: "flex min-h-[64px] items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 text-slate-900 shadow-lg transition hover:bg-indigo-50",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-slate-500", children: copy.download.playStoreSub }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-base font-extrabold text-[#4F46E5]", children: copy.download.playStoreLabel })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "h-4 w-4 shrink-0 text-[#4F46E5]" })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-[64px] flex-col justify-center rounded-2xl border border-white/25 bg-white/10 px-5 py-3 backdrop-blur-xs", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-base font-bold text-white", children: copy.download.playStoreLabel }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-indigo-100", children: copy.download.playStoreSoon })
            ] }),
            appStoreUrl ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: appStoreUrl,
                target: "_blank",
                rel: "noopener noreferrer",
                onClick: () => trackEvent("apk_download_click", { store: "app_store" }),
                className: "flex min-h-[64px] items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 text-slate-900 shadow-lg transition hover:bg-indigo-50",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-slate-500", children: copy.download.appStoreSub }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-base font-extrabold text-[#4F46E5]", children: copy.download.appStoreLabel })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "h-4 w-4 shrink-0 text-[#4F46E5]" })
                ]
              }
            ) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-[64px] items-center justify-between gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3 backdrop-blur-xs", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block font-display text-base font-bold text-white", children: copy.download.appStoreLabel }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-xs text-indigo-100", children: copy.download.appStoreSoon })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => setIosModalOpen(true),
                  className: "min-h-[38px] shrink-0 rounded-xl bg-white/20 px-3 text-xs font-semibold text-white transition hover:bg-white/30",
                  children: copy.download.iosNotifyCta
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-4 rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm sm:flex-row sm:items-center", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "shrink-0 self-start rounded-xl bg-white p-2.5 sm:self-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(QRCodeSVG, { value: qrUrl, size: 104, level: "M" }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 flex-1 space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-base font-bold text-white", children: copy.download.androidTitle }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed text-indigo-100", children: binaryReady ? copy.download.qrDesc : copy.download.apkPendingNote }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2 pt-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "a",
                  {
                    href: apkHref,
                    download: customApkUrl ? void 0 : "mindora-app-release.apk",
                    target: customApkUrl ? "_blank" : void 0,
                    rel: customApkUrl ? "noopener noreferrer" : void 0,
                    onClick: (e) => {
                      trackEvent("apk_download_click", {
                        source: "download_page",
                        hasNativeApk: binaryReady
                      });
                      if (!binaryReady) {
                        e.preventDefault();
                        setApkModalOpen(true);
                      }
                    },
                    className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 text-xs font-bold text-[#4F46E5] shadow-md transition hover:bg-indigo-50",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-4 w-4" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.download.androidCta })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: () => navigate("/features"),
                    className: "inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/35 bg-indigo-950/30 px-4 text-xs font-semibold text-white transition hover:bg-indigo-950/50",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "h-4 w-4" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.nav.features })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 font-mono text-[11px] text-indigo-100 tabular-nums", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                  copy.download.versionLabel,
                  ": v",
                  (versionInfo == null ? void 0 : versionInfo.latestVersion) || "1.0.1"
                ] }),
                sizeLabel && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                  copy.download.sizeLabel,
                  ": ",
                  sizeLabel
                ] }),
                (versionInfo == null ? void 0 : versionInfo.apkSha256) && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    type: "button",
                    onClick: copySha,
                    className: "inline-flex items-center gap-1 underline hover:text-white",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-3 w-3" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                        copy.download.shaLabel,
                        ": ",
                        versionInfo.apkSha256.slice(0, 12),
                        "…"
                      ] })
                    ]
                  }
                )
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          AppScreenshot,
          {
            src: "/screenshots/screenshot-01-dashboard.webp",
            alt: isFr ? "Capture réelle de MINDORA sur Android" : "Real MINDORA Android screenshot",
            priority: true,
            variant: "dark",
            className: "max-w-[285px]"
          }
        ) })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-center font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl", children: copy.download.stepsTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-10 grid gap-6 md:grid-cols-3", children: copy.download.steps.map((step) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-sm font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400", children: step.number }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-3 font-display text-lg font-bold text-slate-900 dark:text-white", children: step.title }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: step.description })
          ]
        },
        step.number
      )) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16 lg:py-20", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-2xl text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl", children: copy.download.screenshotsTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-400 sm:text-base", children: copy.download.screenshotsSubtitle })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-6", children: screenshots.map((shot) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/50",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            AppScreenshot,
            {
              src: shot.src,
              alt: shot.alt,
              caption: shot.label,
              className: "max-w-[190px]"
            }
          )
        },
        shot.src
      )) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-t border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-5xl px-4 sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-center font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl", children: copy.download.requirementsTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-8 grid gap-6 md:grid-cols-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-5 w-5 text-emerald-600" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: "Android" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300", children: copy.download.requirementsAndroid.map((req) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "mt-0.5 h-4 w-4 shrink-0 text-emerald-500" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: req })
          ] }, req)) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-5 w-5 text-[#4F46E5]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: "iOS & Web" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300", children: copy.download.requirementsIos.map((req) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: req })
          ] }, req)) })
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16 lg:py-20", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-3xl px-4 sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl", children: copy.download.faqTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/80", children: copy.download.faqItems.map((item, idx) => {
        const isOpen = openFaq === idx;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "aria-expanded": isOpen,
              onClick: () => setOpenFaq(isOpen ? null : idx),
              className: "flex min-h-[54px] w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50/70 dark:text-white dark:hover:bg-slate-800/40",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: item.question }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  ChevronDown,
                  {
                    className: `h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`
                  }
                )
              ]
            }
          ),
          isOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: item.answer })
        ] }, item.question);
      }) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(IosNotifyModal, { open: iosModalOpen, onClose: () => setIosModalOpen(false) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(ApkUnavailableModal, { open: apkModalOpen, onClose: () => setApkModalOpen(false) })
  ] });
};
const HowItWorksPage = () => {
  const { state, navigate } = useMindora();
  const copy = siteStrings(state.language);
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "how_it_works", lang: state.language });
  }, [state.language]);
  const howToSchema = reactExports.useMemo(
    () => ({
      name: copy.howItWorks.pageTitle,
      description: copy.howItWorks.pageSubtitle,
      steps: copy.howItWorks.fullSteps.map((s) => ({
        name: s.title,
        text: `${s.description} ${s.detail}`
      }))
    }),
    [copy.howItWorks.fullSteps, copy.howItWorks.pageSubtitle, copy.howItWorks.pageTitle]
  );
  usePageSeo({
    title: copy.seo.howItWorks.title,
    description: copy.seo.howItWorks.description,
    path: "/how-it-works",
    language: state.language,
    image: "/screenshots/screenshot-01-dashboard.webp",
    howToSchema
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-3xl px-4 text-center sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance", children: copy.howItWorks.pageTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg", children: copy.howItWorks.pageSubtitle })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "py-12 lg:py-16", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-6xl divide-y divide-slate-200/80 px-4 sm:px-6 lg:px-8 dark:divide-slate-800/80", children: copy.howItWorks.fullSteps.map((step, idx) => {
        const reverse = idx % 2 === 1;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 18 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.4 },
            className: "grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-16 lg:py-20",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `space-y-4 lg:col-span-6 ${reverse ? "lg:order-2" : "lg:order-1"}`, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-xs font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400", children: [
                  step.number,
                  " / ",
                  String(copy.howItWorks.fullSteps.length).padStart(2, "0")
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-3xl", children: step.title }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-[52ch] text-base leading-relaxed text-slate-700 dark:text-slate-300", children: step.description }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "max-w-[52ch] text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: step.detail })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `lg:col-span-6 ${reverse ? "lg:order-1" : "lg:order-2"}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-3xl border border-slate-200/80 bg-slate-50/90 px-6 py-10 sm:px-10 dark:border-slate-800 dark:bg-slate-900/60", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                AppScreenshot,
                {
                  src: step.screenshot,
                  alt: step.alt,
                  priority: idx === 0,
                  className: "max-w-[270px] sm:max-w-[285px]"
                }
              ) }) })
            ]
          },
          step.number
        );
      }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto mt-20 flex max-w-3xl flex-wrap justify-center gap-3 px-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => navigate("/download"),
            className: "inline-flex h-12 items-center gap-2 rounded-xl bg-[#4F46E5] px-7 text-sm font-semibold text-white transition hover:bg-[#4338CA]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.nav.download })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => navigate("/faq"),
            className: "inline-flex h-12 items-center gap-2 rounded-xl border border-[#4F46E5] px-7 text-sm font-semibold text-[#4F46E5] transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.nav.help }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
            ]
          }
        )
      ] })
    ] })
  ] });
};
const PricingPage = () => {
  const { state, navigate, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const [openFaq, setOpenFaq] = reactExports.useState(0);
  usePageSeo({
    title: copy.seo.pricing.title,
    description: copy.seo.pricing.description,
    path: "/pricing",
    language: state.language,
    faqSchema: copy.pricing.faqItems
  });
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "pricing", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);
  const plans = state.publicPlans.length > 0 ? state.publicPlans : state.settings.subscriptionPlans;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-3xl px-4 text-center sm:px-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance", children: copy.pricing.title }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 text-base text-slate-600 dark:text-slate-400 sm:text-lg", children: copy.pricing.subtitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400", children: copy.pricing.betaNotice })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto mt-12 grid max-w-6xl items-stretch gap-6 px-4 sm:px-6 lg:grid-cols-3", children: plans.map((plan) => {
        const isPopular = Boolean(plan.badge);
        const featList = isFr ? plan.featuresFr : plan.featuresEn;
        const priceDisplay = plan.priceMonthlyXaf === 0 ? copy.pricing.freeLabel : `${plan.priceMonthlyXaf.toLocaleString(isFr ? "fr-FR" : "en-US")} XAF`;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: `flex flex-col justify-between rounded-2xl border p-7 ${isPopular ? "border-slate-950 bg-slate-950 text-white shadow-xl dark:border-indigo-500/80 dark:bg-indigo-950/35" : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/80"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "h2",
                    {
                      className: `font-display text-xl font-bold ${isPopular ? "text-white" : "text-slate-900 dark:text-white"}`,
                      children: isFr ? plan.nameFr : plan.name
                    }
                  ),
                  isPopular && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-300", children: copy.pricing.popularLabel })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex items-baseline gap-1.5", children: [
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
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16 lg:py-20", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-5xl px-4 sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl", children: copy.pricing.compareTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full min-w-[600px] border-collapse text-left text-sm", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { className: "bg-slate-50 text-xs font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "sticky left-0 bg-slate-50 p-4 dark:bg-slate-900", children: isFr ? "Fonctionnalité" : "Feature" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "p-4", children: isFr ? "Découverte" : "Starter" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "p-4 text-[#4F46E5] dark:text-indigo-400", children: "Scholar Plus" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "p-4", children: isFr ? "Mention Pro" : "Distinction Pro" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { className: "divide-y divide-slate-200 dark:divide-slate-800", children: copy.pricing.compareRows.map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "bg-white dark:bg-[#0B1020]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "sticky left-0 bg-white p-4 font-medium text-slate-900 dark:bg-[#0B1020] dark:text-white", children: row.feature }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "p-4 text-slate-600 dark:text-slate-400", children: row.starter }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "p-4 font-medium text-slate-900 dark:text-slate-200", children: row.scholar }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "p-4 text-slate-600 dark:text-slate-400", children: row.pro })
        ] }, row.feature)) })
      ] }) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-t border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-20", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-3xl px-4 sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl", children: copy.pricing.faqTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/80", children: copy.pricing.faqItems.map((item, idx) => {
        const isOpen = openFaq === idx;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "aria-expanded": isOpen,
              onClick: () => setOpenFaq(isOpen ? null : idx),
              className: "flex min-h-[54px] w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50/70 dark:text-white dark:hover:bg-slate-800/40",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: item.question }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  ChevronDown,
                  {
                    className: `h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`
                  }
                )
              ]
            }
          ),
          isOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: item.answer })
        ] }, item.question);
      }) })
    ] }) })
  ] });
};
const PublicHelpPage = () => {
  const { state, navigate, currentPath, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const cleanPath = currentPath.split("?")[0];
  const isFaqRoute = cleanPath === "/faq";
  const initialQuery = reactExports.useMemo(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  }, []);
  const [query, setQuery] = reactExports.useState(initialQuery);
  const [category, setCategory] = reactExports.useState("All");
  const [openId, setOpenId] = reactExports.useState(null);
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: isFaqRoute ? "faq" : "help", lang: state.language });
    refreshPublicSiteData();
  }, [isFaqRoute, refreshPublicSiteData, state.language]);
  const showcase = usePublicShowcase(state.language, false);
  const effectiveFaqs = showcase.faqs.length > 0 ? showcase.faqs : state.faqEntries || [];
  const faqs = reactExports.useMemo(() => {
    return effectiveFaqs.filter((f) => {
      if (!f.isPublished) return false;
      if (category !== "All" && f.category !== category) return false;
      if (query.trim()) {
        const hay = `${f.questionEn} ${f.questionFr} ${f.answerEn} ${f.answerFr}`.toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [category, effectiveFaqs, query]);
  const faqSchema = reactExports.useMemo(
    () => effectiveFaqs.filter((f) => f.isPublished).map((f) => ({
      question: isFr ? f.questionFr : f.questionEn,
      answer: isFr ? f.answerFr : f.answerEn
    })),
    [effectiveFaqs, isFr]
  );
  usePageSeo({
    title: isFaqRoute ? copy.seo.faq.title : copy.seo.help.title,
    description: isFaqRoute ? copy.seo.faq.description : copy.seo.help.description,
    path: isFaqRoute ? "/faq" : "/help",
    language: state.language,
    faqSchema
  });
  const categories = [
    "All",
    "GCE",
    "Bac",
    "Payments",
    "Technical",
    "Account",
    "AI",
    "Offline"
  ];
  const getCategoryLabel = (cat) => {
    if (cat === "All") return copy.help.allCategories;
    if (isFr) {
      if (cat === "Payments") return "Paiement";
      if (cat === "Technical") return "Technique";
      if (cat === "Account") return "Compte";
      if (cat === "Offline") return "Hors-ligne";
    }
    return cat;
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-3xl px-4 text-center sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl", children: copy.help.title }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-base text-slate-600 dark:text-slate-400", children: copy.help.subtitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative mx-auto mt-8 max-w-xl", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: "text",
            value: query,
            onChange: (e) => setQuery(e.target.value),
            placeholder: copy.help.searchPlaceholder,
            className: "h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 flex flex-wrap justify-center gap-2", children: categories.map((cat) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => setCategory(cat),
          className: `min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition ${category === cat ? "bg-[#4F46E5] text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`,
          children: getCategoryLabel(cat)
        },
        cat
      )) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => navigate(state.isAuthenticated ? "/support" : "/contact"),
          className: "inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#4F46E5] underline underline-offset-4 hover:text-[#4338CA] dark:text-indigo-400",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Tu ne trouves pas ta réponse ? Contacter le support" : "Still need help? Contact support" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-3.5 w-3.5" })
          ]
        }
      ) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-7", children: faqs.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/70", children: copy.help.emptyFaq }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/80", children: faqs.map((faq) => {
        const isOpen = openId === faq.id;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              "aria-expanded": isOpen,
              onClick: () => setOpenId(isOpen ? null : faq.id),
              className: "flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50/70 dark:text-white dark:hover:bg-slate-800/40",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? faq.questionFr : faq.questionEn }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  ChevronDown,
                  {
                    className: `h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`
                  }
                )
              ]
            }
          ),
          isOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: isFr ? faq.answerFr : faq.answerEn })
        ] }, faq.id);
      }) }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6 lg:sticky lg:top-24 lg:col-span-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: copy.help.directContactsTitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 space-y-4", children: (state.supportContacts || []).map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "space-y-2.5 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-bold text-slate-900 dark:text-white", children: c.name }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500", children: isFr ? c.roleFr : c.role })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
                  c.whatsapp && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "a",
                    {
                      href: `https://wa.me/${c.whatsapp.replace(/\D/g, "")}`,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      className: "inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(MessageCircle, { className: "h-3.5 w-3.5" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.help.whatsappBtn })
                      ]
                    }
                  ),
                  c.email && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "a",
                    {
                      href: `mailto:${c.email}`,
                      className: "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "h-3.5 w-3.5" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.help.emailBtn })
                      ]
                    }
                  ),
                  c.phone && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "a",
                    {
                      href: `tel:${c.phone.replace(/\s+/g, "")}`,
                      className: "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Phone, { className: "h-3.5 w-3.5" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.help.phoneBtn })
                      ]
                    }
                  )
                ] })
              ]
            },
            c.id
          )) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "mb-3 font-display text-lg font-bold text-slate-900 dark:text-white", children: copy.help.contactFormTitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ContactFormCard, { compact: true })
        ] })
      ] })
    ] }) })
  ] });
};
const PublicAboutPage = () => {
  const { state, currentPath, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const showcase = usePublicShowcase(state.language, false);
  const about = showcase.about || state.aboutMetadata;
  usePageSeo({
    title: copy.seo.about.title,
    description: copy.seo.about.description,
    path: "/about",
    language: state.language
  });
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "about", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);
  reactExports.useEffect(() => {
    const query = currentPath.split("?")[1] || "";
    const section = new URLSearchParams(query).get("section");
    if (section === "roadmap" || section === "changelog") {
      const timer = window.setTimeout(() => {
        var _a;
        (_a = document.getElementById(section)) == null ? void 0 : _a.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return () => window.clearTimeout(timer);
    }
    return void 0;
  }, [currentPath, about]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-4xl px-4 text-center sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance", children: copy.about.title }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 text-base text-slate-600 dark:text-slate-400 sm:text-lg", children: copy.about.subtitle })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16 lg:py-20", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-5xl space-y-16 px-4 sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid gap-10 md:grid-cols-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-xl font-bold text-slate-900 dark:text-white", children: copy.about.storyTitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: copy.about.storyBody })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-xl font-bold text-slate-900 dark:text-white", children: copy.about.missionTitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: copy.about.missionBody })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white", children: copy.about.valuesTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 grid gap-6 md:grid-cols-3", children: copy.about.values.map((val) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-5 w-5 text-[#4F46E5]" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-4 font-display text-base font-bold text-slate-900 dark:text-white", children: val.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm text-slate-600 dark:text-slate-400", children: val.description })
            ]
          },
          val.title
        )) })
      ] }),
      about && about.team.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white", children: copy.about.teamTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 grid gap-6 md:grid-cols-3", children: about.team.map((member) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 font-display text-sm font-bold text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300", children: member.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-4 font-display text-base font-bold text-slate-900 dark:text-white", children: member.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs font-medium text-[#4F46E5] dark:text-indigo-400", children: isFr ? member.roleFr : member.roleEn }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-2 flex items-center gap-1 text-xs text-slate-500", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(MapPin, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: member.location })
              ] })
            ]
          },
          member.id
        )) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { id: "roadmap", className: "scroll-mt-24", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white", children: copy.about.roadmapTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("ol", { className: "relative mt-6 space-y-5 pl-6 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-slate-200 dark:before:bg-slate-800", children: copy.about.roadmap.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "li",
          {
            className: "relative rounded-2xl border border-slate-200/90 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/80",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "span",
                {
                  "aria-hidden": "true",
                  className: "absolute -left-[22px] top-7 h-3 w-3 rounded-full border-2 border-white bg-[#4F46E5] ring-1 ring-indigo-200 dark:border-[#0B1020] dark:ring-indigo-900"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400", children: [
                item.phase,
                " · ",
                item.status
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-1.5 font-display text-base font-bold text-slate-900 dark:text-white", children: item.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: item.description })
            ]
          },
          item.phase
        )) })
      ] }),
      about && about.changelog.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { id: "changelog", className: "scroll-mt-24", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white", children: copy.about.changelogTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/80", children: about.changelog.map((rel) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-6", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "font-mono text-xs font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400", children: [
            "v",
            rel.version,
            " · ",
            rel.date
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-3 space-y-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: (isFr ? rel.notesFr : rel.notesEn).map((note) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: note })
          ] }, note)) })
        ] }, rel.version)) })
      ] })
    ] }) })
  ] });
};
const ContactPage = () => {
  const { state, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  usePageSeo({
    title: copy.seo.contact.title,
    description: copy.seo.contact.description,
    path: "/contact",
    language: state.language
  });
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "contact", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-3xl px-4 text-center sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl", children: copy.contact.title }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-base text-slate-600 dark:text-slate-400", children: copy.contact.subtitle })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-7", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ContactFormCard, {}) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6 lg:sticky lg:top-24 lg:col-span-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/80", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: copy.contact.directTitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 space-y-4", children: (state.supportContacts || []).map((c) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "space-y-2 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-bold text-slate-900 dark:text-white", children: c.name }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-slate-500", children: isFr ? c.roleFr : c.role }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2 pt-1", children: [
                  c.whatsapp && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "a",
                    {
                      href: `https://wa.me/${c.whatsapp.replace(/\D/g, "")}`,
                      target: "_blank",
                      rel: "noopener noreferrer",
                      className: "inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(MessageCircle, { className: "h-3.5 w-3.5" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "WhatsApp" })
                      ]
                    }
                  ),
                  c.email && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "a",
                    {
                      href: `mailto:${c.email}`,
                      className: "inline-flex min-h-[36px] max-w-full items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "h-3.5 w-3.5 shrink-0" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "break-all", children: c.email })
                      ]
                    }
                  )
                ] })
              ]
            },
            c.id
          )) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900/50", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-base font-bold text-slate-900 dark:text-white", children: copy.contact.coverageTitle }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: copy.contact.coverageBody })
        ] })
      ] })
    ] }) })
  ] });
};
const LegalPage = ({ variant }) => {
  var _a, _b;
  const { state, goBack, navigate, showToast } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const showcase = usePublicShowcase(state.language, false);
  const aboutLegal = ((_a = showcase.about) == null ? void 0 : _a.legal) || ((_b = state.aboutMetadata) == null ? void 0 : _b.legal);
  const [consent, setConsent] = reactExports.useState(() => getCookieConsent());
  reactExports.useEffect(() => {
    const onChange = () => setConsent(getCookieConsent());
    window.addEventListener(COOKIE_CONSENT_EVENT, onChange);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onChange);
  }, []);
  const meta = variant === "privacy" ? {
    seo: copy.seo.privacy,
    path: "/privacy",
    title: copy.legal.privacyTitle,
    sections: copy.legal.privacySections,
    backendSummary: aboutLegal ? isFr ? aboutLegal.privacyPolicyFr : aboutLegal.privacyPolicyEn : ""
  } : variant === "terms" ? {
    seo: copy.seo.terms,
    path: "/terms",
    title: copy.legal.termsTitle,
    sections: copy.legal.termsSections,
    backendSummary: aboutLegal ? isFr ? aboutLegal.termsOfServiceFr : aboutLegal.termsOfServiceEn : ""
  } : {
    seo: copy.seo.cookies,
    path: "/cookies",
    title: copy.legal.cookiesTitle,
    sections: copy.legal.cookiesSections,
    backendSummary: aboutLegal ? isFr ? aboutLegal.cookiesNoticeFr : aboutLegal.cookiesNoticeEn : ""
  };
  usePageSeo({
    title: meta.seo.title,
    description: meta.seo.description,
    path: meta.path,
    language: state.language
  });
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: variant, lang: state.language });
  }, [state.language, variant]);
  const applyConsent = (value) => {
    if (value === "reset") {
      resetCookieConsent();
      setConsent(null);
      showToast(isFr ? "Préférences réinitialisées" : "Preferences reset", "info");
      return;
    }
    setCookieConsent(value);
    setConsent(value);
    showToast(
      value === "accepted" ? isFr ? "Mesure d'audience anonymisée activée" : "Privacy-friendly analytics enabled" : isFr ? "Cookies essentiels uniquement" : "Essential cookies only",
      "success"
    );
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(PublicShell, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("article", { className: "mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 flex flex-wrap items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => state.isAuthenticated ? goBack() : navigate("/"),
          className: "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-3.5 w-3.5" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: state.isAuthenticated ? isFr ? "Retour à l'application" : "Back to App" : isFr ? "Retour à l'accueil" : "Back to Home" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-slate-500 dark:text-slate-400", children: isFr ? "Document légal MINDORA · Support : support@mindora.dev" : "MINDORA Legal Notice · Support: support@mindora.dev" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl", children: meta.title }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 text-xs text-slate-500", children: copy.legal.lastUpdated })
      ] }),
      variant !== "cookies" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => window.print(),
          className: "inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 print:hidden dark:border-slate-700 dark:text-slate-200",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(FileDown, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.legal.downloadPdf })
          ]
        }
      )
    ] }),
    variant === "cookies" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-900 dark:bg-indigo-950/30", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-sm font-bold text-slate-900 dark:text-white", children: isFr ? "Gérer mes préférences de cookies" : "Manage your cookie preferences" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1 text-xs text-slate-600 dark:text-slate-300", children: [
        isFr ? "Statut actuel : " : "Current status: ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold", children: consent === "accepted" ? isFr ? "Essentiels + mesure d'audience anonymisée" : "Essential + privacy-friendly analytics" : consent === "essential_only" ? isFr ? "Essentiels uniquement" : "Essential only" : isFr ? "En attente de choix" : "Not set yet" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex flex-wrap gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => applyConsent("accepted"),
            className: `min-h-[44px] rounded-xl px-4 text-xs font-semibold transition ${consent === "accepted" ? "bg-[#4F46E5] text-white" : "border border-indigo-300 bg-white text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"}`,
            children: isFr ? "Accepter la mesure d'audience" : "Accept analytics"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => applyConsent("essential_only"),
            className: `min-h-[44px] rounded-xl px-4 text-xs font-semibold transition ${consent === "essential_only" ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"}`,
            children: isFr ? "Essentiels uniquement" : "Essential only"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => applyConsent("reset"),
            className: "min-h-[44px] rounded-xl px-3 text-xs font-semibold text-slate-600 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-white",
            children: isFr ? "Réafficher la bannière" : "Show banner again"
          }
        )
      ] })
    ] }),
    meta.backendSummary && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300", children: meta.backendSummary }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 space-y-8", children: meta.sections.map((sec) => /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: sec.heading }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: sec.body })
    ] }, sec.heading)) })
  ] }) });
};
const ReviewsPage = () => {
  const { state, navigate, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const reviews = state.publicReviews || [];
  usePageSeo({
    title: `${copy.reviews.title} — MINDORA`,
    description: copy.reviews.subtitle,
    path: "/reviews",
    language: state.language
  });
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "reviews", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);
  const avg = reviews.length > 0 ? (reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1) : null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(PublicShell, { children: /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16 lg:py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col justify-between gap-4 sm:flex-row sm:items-end", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-2xl", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl", children: copy.reviews.title }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-base text-slate-600 dark:text-slate-400", children: copy.reviews.subtitle })
      ] }),
      avg && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white", children: [
          avg,
          " / 5"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-slate-500 tabular-nums", children: [
          reviews.length,
          " ",
          copy.reviews.countLabel
        ] })
      ] })
    ] }),
    reviews.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-10 rounded-2xl border border-slate-200 bg-slate-50/80 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/70", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: copy.reviews.emptyTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: copy.reviews.emptyDescription }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => navigate("/download"),
          className: "mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-xs font-semibold text-white hover:bg-[#4338CA]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.nav.download })
          ]
        }
      )
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3", children: reviews.map((rev) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "article",
      {
        className: "flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/80",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono text-xs font-bold text-amber-500 tabular-nums", children: "★".repeat(Math.max(1, Math.min(5, Math.round(rev.rating)))) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300", children: [
              "“",
              rev.comment,
              "”"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate font-bold text-slate-900 dark:text-white", children: rev.userName }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "truncate text-[11px] text-slate-500", children: [rev.school, rev.city].filter(Boolean).join(" · ") || rev.level })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "shrink-0 font-mono text-[11px] text-slate-400 tabular-nums", children: rev.createdAt })
          ] })
        ]
      },
      rev.id
    )) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-12 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6 text-center dark:border-indigo-900 dark:bg-indigo-950/30", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-slate-900 dark:text-white", children: isFr ? "Envie de tester MINDORA sur votre téléphone ?" : "Ready to try MINDORA on your phone?" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => navigate("/download"),
          className: "mt-3 inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-xs font-semibold text-white hover:bg-[#4338CA]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.nav.download })
          ]
        }
      )
    ] })
  ] }) }) });
};
const NotFoundPage = () => {
  const { state, navigate } = useMindora();
  const copy = siteStrings(state.language);
  usePageSeo({
    title: copy.seo.notFound.title,
    description: copy.seo.notFound.description,
    path: "/404",
    language: state.language
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsx(PublicShell, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { viewBox: "0 0 180 120", className: "h-28 w-44 text-indigo-50 dark:text-slate-900", "aria-hidden": "true", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "14", y: "18", width: "152", height: "84", rx: "18", fill: "currentColor", stroke: "rgba(99,102,241,0.22)", strokeWidth: "1.5" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M52 72 L72 44 L92 72", stroke: "#6366F1", strokeWidth: "6", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "118", cy: "58", r: "14", stroke: "#818CF8", strokeWidth: "6", fill: "none" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 font-mono text-sm font-bold text-[#4F46E5] tabular-nums", children: copy.notFound.code }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "mt-2 font-display text-3xl font-extrabold text-slate-900 dark:text-white", children: copy.notFound.title }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: copy.notFound.description }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-8 flex flex-wrap justify-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => navigate("/"),
          className: "h-11 rounded-xl bg-[#4F46E5] px-5 text-sm font-semibold text-white hover:bg-[#4338CA]",
          children: copy.notFound.backHome
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          type: "button",
          onClick: () => navigate("/features"),
          className: "h-11 rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200",
          children: copy.notFound.browseFeatures
        }
      )
    ] })
  ] }) });
};
const NewsListPage = () => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const showcase = usePublicShowcase(state.language, true);
  const [category, setCategory] = reactExports.useState("All");
  const [query, setQuery] = reactExports.useState("");
  usePageSeo({
    title: isFr ? "Actualités & Conseils | MINDORA" : "News & Exam Tips | MINDORA",
    description: isFr ? "Mises à jour produit, conseils de révision et actualités examens MINDORA." : "Product updates, study tips, and exam news from MINDORA.",
    path: "/news",
    language: state.language
  });
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "news", lang: state.language });
  }, [state.language]);
  const filtered = reactExports.useMemo(() => {
    const q = query.trim().toLowerCase();
    return showcase.news.filter((a) => {
      if (category !== "All" && a.category !== category) return false;
      if (!q) return true;
      return `${a.titleFr} ${a.titleEn} ${a.excerptFr} ${a.excerptEn} ${a.category}`.toLowerCase().includes(q);
    });
  }, [category, query, showcase.news]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-b border-slate-200 bg-slate-50 py-14 dark:border-slate-800 dark:bg-slate-900/40 lg:py-20", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-4xl px-4 text-center sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl", children: isFr ? "Actualités & Conseils" : "News & Exam Tips" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-base text-slate-600 dark:text-slate-400", children: isFr ? "Annonces officielles, guides de méthode et nouveautés de l'app mobile." : "Official announcements, study guides, and mobile app releases." })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-12 lg:py-16", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-6xl space-y-8 px-4 sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: ["All", "Release", "Exam", "Community", "Tip"].map((cat) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: () => setCategory(cat),
            className: `min-h-[44px] rounded-xl px-4 text-xs font-semibold transition ${category === cat ? "bg-[#4F46E5] text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"}`,
            children: cat === "All" ? isFr ? "Tout" : "All" : cat
          },
          cat
        )) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-full sm:w-72", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "text",
              value: query,
              onChange: (e) => setQuery(e.target.value),
              placeholder: isFr ? "Rechercher un article..." : "Search articles...",
              className: "min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#4F46E5] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            }
          )
        ] })
      ] }),
      filtered.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-slate-50/80 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/70", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: isFr ? "Aucun article publié pour le moment" : "No published articles yet" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: isFr ? "Les annonces et conseils publiés depuis la console Admin apparaîtront ici automatiquement." : "Updates published from the Admin Showcase console will appear here automatically." })
      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid gap-6 md:grid-cols-2 lg:grid-cols-3", children: filtered.map((article) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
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
              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold leading-snug text-slate-900 dark:text-white", children: isFr ? article.titleFr : article.titleEn }),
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
    ] }) })
  ] });
};
const NewsDetailPage = ({ slug }) => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const showcase = usePublicShowcase(state.language, false);
  const article = reactExports.useMemo(
    () => showcase.news.find((a) => a.slug === slug || a.id === slug) || null,
    [showcase.news, slug]
  );
  const related = reactExports.useMemo(
    () => showcase.news.filter((a) => a.slug !== slug && a.id !== slug).slice(0, 3),
    [showcase.news, slug]
  );
  usePageSeo({
    title: article ? `${isFr ? article.titleFr : article.titleEn} | MINDORA` : isFr ? "Article | MINDORA" : "Article | MINDORA",
    description: article ? isFr ? article.excerptFr : article.excerptEn : "",
    path: `/news/${slug}`,
    language: state.language
  });
  if (!article) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(PublicShell, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-2xl px-4 py-24 text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl font-extrabold text-slate-900 dark:text-white", children: showcase.loaded ? isFr ? "Article introuvable" : "Article not found" : isFr ? "Chargement..." : "Loading..." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => navigate("/news"),
          className: "mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-sm font-semibold text-white hover:bg-[#4338CA]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Retour aux actualités" : "Back to News" })
          ]
        }
      )
    ] }) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(PublicShell, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("article", { className: "mx-auto max-w-[68ch] space-y-6 px-4 py-14 sm:px-6 lg:py-20", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        type: "button",
        onClick: () => navigate("/news"),
        className: "inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold text-[#4F46E5] hover:underline dark:text-indigo-400",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-4 w-4" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Toutes les actualités" : "All news" })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400", children: article.category }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-slate-300 dark:text-slate-700", children: "·" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: article.publishedAt }),
      article.authorName && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-slate-300 dark:text-slate-700", children: "·" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-sans", children: article.authorName })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-3xl font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white sm:text-4xl", children: isFr ? article.titleFr : article.titleEn }),
    (isFr ? article.excerptFr : article.excerptEn) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg leading-relaxed text-slate-600 dark:text-slate-300", children: isFr ? article.excerptFr : article.excerptEn }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-slate-200 pt-7 dark:border-slate-800", children: /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "whitespace-pre-wrap text-base leading-[1.85] text-slate-800 dark:text-slate-200", children: isFr ? article.contentFr : article.contentEn }) }),
    related.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-t border-slate-200 pt-8 dark:border-slate-800", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: isFr ? "À lire aussi" : "Related articles" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4 grid gap-4 sm:grid-cols-2", children: related.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => navigate(`/news/${r.slug}`),
          className: "rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono text-[11px] text-slate-400", children: r.publishedAt }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm font-bold text-slate-900 dark:text-white", children: isFr ? r.titleFr : r.titleEn })
          ]
        },
        r.id
      )) })
    ] })
  ] }) });
};
export {
  ContactPage,
  DownloadPage,
  FeaturesPage,
  HowItWorksPage,
  LegalPage,
  NewsDetailPage,
  NewsListPage,
  NotFoundPage,
  PricingPage,
  PublicAboutPage,
  PublicHelpPage,
  ReviewsPage
};
