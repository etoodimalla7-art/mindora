import { c as createLucideIcon, u as useMindora, A as AppLanguage, s as siteStrings, r as reactExports, t as trackEvent, j as jsxRuntimeExports, i as MessageCircle, k as Mail, m as motion, C as Check, a as ArrowRight, l as ArrowLeft, n as ChevronDown, o as ShieldCheck, p as MapPin, q as Search, P as Phone, M as MotionConfig, v as CircleCheck, w as Send } from "./index-CwgY5ZWf.js";
import { u as usePageSeo, F as FeaturePhoneMockup, P as PublicNavbar, a as PublicFooter } from "./PublicLayout-BCEa1Rlq.js";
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
const PublicShell = ({ children }) => /* @__PURE__ */ jsxRuntimeExports.jsx(MotionConfig, { reducedMotion: "user", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex min-h-screen flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-50", children: [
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
    language: state.language
  });
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "features", lang: state.language });
  }, [state.language]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(PublicShell, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-4xl px-4 text-center sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance", children: copy.features.pageTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg", children: copy.features.pageSubtitle })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "py-16 lg:py-24", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto max-w-7xl space-y-20 px-4 sm:px-6 lg:px-8", children: copy.features.items.map((item, idx) => {
        const reverse = idx % 2 === 1;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 18 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, amount: 0.2 },
            transition: { duration: 0.4 },
            className: "grid items-center gap-10 lg:grid-cols-12 lg:gap-14",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `space-y-4 lg:col-span-6 ${reverse ? "lg:order-2" : "lg:order-1"}`, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-xs font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400", children: String(idx + 1).padStart(2, "0") }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl", children: item.title }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base leading-relaxed text-slate-600 dark:text-slate-400", children: item.longDesc }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "space-y-2.5 pt-2 text-sm text-slate-700 dark:text-slate-300", children: item.benefits.map((b) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "mt-0.5 h-4 w-4 shrink-0 text-emerald-500" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: b })
                ] }, b)) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `lg:col-span-6 ${reverse ? "lg:order-1" : "lg:order-2"}`, children: /* @__PURE__ */ jsxRuntimeExports.jsx(FeaturePhoneMockup, { type: item.mockupType, isFr }) })
            ]
          },
          item.id
        );
      }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto mt-20 max-w-3xl px-4 text-center", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          type: "button",
          onClick: () => navigate("/register"),
          className: "inline-flex h-12 items-center gap-2 rounded-xl bg-[#4F46E5] px-7 text-sm font-semibold text-white transition hover:bg-[#4338CA]",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copy.hero.ctaWebApp }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { className: "h-4 w-4" })
          ]
        }
      ) })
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
            className: `flex flex-col justify-between rounded-2xl border bg-white p-7 dark:bg-slate-900 ${isPopular ? "border-[#4F46E5] shadow-md" : "border-slate-200 dark:border-slate-800"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-xl font-bold text-slate-900 dark:text-white", children: isFr ? plan.nameFr : plan.name }),
                  isPopular && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-[#4F46E5] dark:text-indigo-400", children: copy.pricing.popularLabel })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex items-baseline gap-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-3xl font-extrabold tabular-nums", children: priceDisplay }),
                  plan.priceMonthlyXaf > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-slate-500", children: copy.pricing.perMonth })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1 font-mono text-xs text-slate-500 tabular-nums", children: [
                  plan.creditsMonthly,
                  " ",
                  copy.pricing.creditsLabel
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-6 space-y-3 border-t border-slate-100 pt-6 text-sm dark:border-slate-800", children: featList.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { className: "flex items-start gap-2.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "mt-0.5 h-4 w-4 shrink-0 text-emerald-500" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: f })
                ] }, f)) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  type: "button",
                  onClick: () => navigate("/register"),
                  className: `mt-8 h-12 w-full rounded-xl text-sm font-semibold transition ${isPopular ? "bg-[#4F46E5] text-white hover:bg-[#4338CA]" : "border border-[#4F46E5] text-[#4F46E5] hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"}`,
                  children: copy.pricing.choosePlan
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
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "p-4", children: isFr ? "Fonctionnalité" : "Feature" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "p-4", children: isFr ? "Découverte" : "Starter" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "p-4 text-[#4F46E5] dark:text-indigo-400", children: "Scholar Plus" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "p-4", children: isFr ? "Mention Pro" : "Distinction Pro" })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { className: "divide-y divide-slate-200 dark:divide-slate-800", children: copy.pricing.compareRows.map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "bg-white dark:bg-slate-950", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "p-4 font-medium text-slate-900 dark:text-white", children: row.feature }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "p-4 text-slate-600 dark:text-slate-400", children: row.starter }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "p-4 font-medium text-slate-900 dark:text-slate-200", children: row.scholar }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "p-4 text-slate-600 dark:text-slate-400", children: row.pro })
        ] }, row.feature)) })
      ] }) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "border-t border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-20", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-3xl px-4 sm:px-6", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl", children: copy.pricing.faqTitle }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 space-y-3", children: copy.pricing.faqItems.map((item, idx) => {
        const isOpen = openFaq === idx;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "aria-expanded": isOpen,
                  onClick: () => setOpenFaq(isOpen ? null : idx),
                  className: "flex w-full items-center justify-between gap-4 p-5 text-left text-sm font-semibold text-slate-900 dark:text-white",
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
              isOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-slate-100 px-5 pb-5 pt-3 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400", children: item.answer })
            ]
          },
          item.question
        );
      }) })
    ] }) })
  ] });
};
const PublicHelpPage = () => {
  const { state, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const [query, setQuery] = reactExports.useState("");
  const [category, setCategory] = reactExports.useState("All");
  const [openId, setOpenId] = reactExports.useState(null);
  reactExports.useEffect(() => {
    trackEvent("pageview", { page: "help", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);
  const faqs = reactExports.useMemo(() => {
    return (state.faqEntries || []).filter((f) => {
      if (!f.isPublished) return false;
      if (category !== "All" && f.category !== category) return false;
      if (query.trim()) {
        const hay = `${f.questionEn} ${f.questionFr} ${f.answerEn} ${f.answerFr}`.toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [category, query, state.faqEntries]);
  const faqSchema = reactExports.useMemo(
    () => (state.faqEntries || []).filter((f) => f.isPublished).map((f) => ({
      question: isFr ? f.questionFr : f.questionEn,
      answer: isFr ? f.answerFr : f.answerEn
    })),
    [isFr, state.faqEntries]
  );
  usePageSeo({
    title: copy.seo.help.title,
    description: copy.seo.help.description,
    path: "/help",
    language: state.language,
    faqSchema
  });
  const categories = ["All", "GCE", "Bac", "Payments", "Technical", "Account", "AI"];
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
          className: `h-9 rounded-lg px-3.5 text-xs font-semibold transition ${category === cat ? "bg-[#4F46E5] text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`,
          children: cat === "All" ? copy.help.allCategories : cat
        },
        cat
      )) })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3 lg:col-span-7", children: faqs.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900", children: copy.help.emptyFaq }) : faqs.map((faq) => {
        const isOpen = openId === faq.id;
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  type: "button",
                  "aria-expanded": isOpen,
                  onClick: () => setOpenId(isOpen ? null : faq.id),
                  className: "flex w-full items-center justify-between gap-4 p-5 text-left text-sm font-semibold text-slate-900 dark:text-white",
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
              isOpen && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border-t border-slate-100 px-5 pb-5 pt-3 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-400", children: isFr ? faq.answerFr : faq.answerEn })
            ]
          },
          faq.id
        );
      }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6 lg:col-span-5", children: [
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
  const { state, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const about = state.aboutMetadata;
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
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white", children: copy.about.roadmapTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 space-y-4", children: copy.about.roadmap.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400", children: [
                item.phase,
                " · ",
                item.status
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "mt-1 font-display text-base font-bold text-slate-900 dark:text-white", children: item.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-sm text-slate-600 dark:text-slate-400", children: item.description })
            ] })
          },
          item.phase
        )) })
      ] }),
      about && about.changelog.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-2xl font-bold text-slate-900 dark:text-white", children: copy.about.changelogTitle }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 space-y-4", children: about.changelog.map((rel) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "font-mono text-xs font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400", children: [
                "v",
                rel.version,
                " · ",
                rel.date
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-400", children: (isFr ? rel.notesFr : rel.notesEn).map((note) => /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
                "• ",
                note
              ] }, note)) })
            ]
          },
          rel.version
        )) })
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
    /* @__PURE__ */ jsxRuntimeExports.jsx("section", { className: "py-16", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-7", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ContactFormCard, {}) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-6 lg:col-span-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900", children: [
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
                      className: "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "h-3.5 w-3.5" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: c.email })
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
  var _a;
  const { state, goBack, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const aboutLegal = (_a = state.aboutMetadata) == null ? void 0 : _a.legal;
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
    meta.backendSummary && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300", children: meta.backendSummary }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-8 space-y-8", children: meta.sections.map((sec) => /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold text-slate-900 dark:text-white", children: sec.heading }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm leading-relaxed text-slate-600 dark:text-slate-400", children: sec.body })
    ] }, sec.heading)) })
  ] }) });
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
    /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { viewBox: "0 0 180 120", className: "h-28 w-44", "aria-hidden": "true", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "14", y: "18", width: "152", height: "84", rx: "18", fill: "#EEF2FF" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M52 72 L72 44 L92 72", stroke: "#4F46E5", strokeWidth: "6", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "118", cy: "58", r: "14", stroke: "#7C3AED", strokeWidth: "6", fill: "none" })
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
export {
  ContactPage,
  FeaturesPage,
  LegalPage,
  NotFoundPage,
  PricingPage,
  PublicAboutPage,
  PublicHelpPage
};
