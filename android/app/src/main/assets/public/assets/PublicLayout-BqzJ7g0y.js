import { c as createLucideIcon, r as reactExports, A as AppLanguage, j as jsxRuntimeExports, x as TrendingUp, y as Flame, b as Sparkles, h as Calendar, v as CircleCheck, L as Layers, F as FileText, z as Clock, g as Users, e as Swords, B as Award, E as UserCheck, G as MessageSquare, H as BookOpen, u as useMindora, s as siteStrings, I as MindoraLogo, J as Globe, D as Download, t as trackEvent, X, K as AnimatePresence, m as motion, i as MessageCircle, R as ResponsiveModal, S as Smartphone, N as CircleAlert } from "./index-CXfKAuwm.js";
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode$1 = [
  ["path", { d: "M4 12h16", key: "1lakjw" }],
  ["path", { d: "M4 18h16", key: "19g7jn" }],
  ["path", { d: "M4 6h16", key: "1o0s65" }]
];
const Menu = createLucideIcon("menu", __iconNode$1);
/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const __iconNode = [
  [
    "path",
    {
      d: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
      key: "r04s7s"
    }
  ]
];
const Star = createLucideIcon("star", __iconNode);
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
function usePageSeo({ title, description, path, language, faqSchema }) {
  reactExports.useEffect(() => {
    document.documentElement.lang = language === AppLanguage.FR ? "fr" : "en";
    document.title = title;
    const canonicalUrl = typeof window !== "undefined" ? `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}` : `https://mindora.dev${path}`;
    upsertMeta("name", "description", description);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:url", canonicalUrl);
    upsertMeta("property", "og:type", "website");
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertCanonical(canonicalUrl);
    const existingFaq = document.head.querySelector(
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
            text: item.answer
          }
        }))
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
const PhoneFrame = ({ children, className = "", compact = false }) => {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: `relative mx-auto w-full ${compact ? "max-w-[270px]" : "max-w-[310px]"} rounded-[42px] border-[7px] border-slate-900 bg-slate-900 p-2 shadow-2xl ring-1 ring-white/15 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mx-auto mb-2 flex h-5 w-24 items-center justify-center rounded-full bg-slate-950", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "h-1.5 w-8 rounded-full bg-slate-800" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-hidden rounded-[30px] bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100", children })
      ]
    }
  );
};
const HeroDashboardMockup = ({ isFr, label, greeting, readinessLabel, streakLabel, nextExam }) => {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(PhoneFrame, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3.5 bg-white p-4 text-slate-900", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] font-medium text-slate-500", children: label }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-display text-sm font-bold text-slate-900", children: greeting })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 font-display text-xs font-bold text-white", children: "AN" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-slate-50 p-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[11px] font-medium text-slate-500", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { className: "h-3.5 w-3.5 text-indigo-600" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: readinessLabel })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums", children: "78%" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-full w-[78%] rounded-full bg-indigo-600" }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-slate-200 bg-slate-50 p-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[11px] font-medium text-slate-500", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Flame, { className: "h-3.5 w-3.5 text-amber-500" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: streakLabel })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums", children: [
          "12 ",
          isFr ? "j" : "d"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-[10px] font-medium text-emerald-600", children: isFr ? "Objectif du jour validé" : "Daily target met" })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl bg-indigo-600 p-3.5 text-white", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-[11px] text-indigo-100", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Tuteur IA · Mode RAG" : "AI Tutor · RAG Mode" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3.5 w-3.5" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1 text-xs font-semibold leading-snug", children: isFr ? "Dérivée de f(x) = ln(x² + 1) expliquée étape par étape" : "Derivative of f(x) = ln(x² + 1) solved step by step" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1.5 text-[10px] text-indigo-200", children: isFr ? "Source : Cours Analyse p. 4" : "Source: Calculus Notes p. 4" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { className: "h-4 w-4 text-indigo-600" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] font-semibold text-slate-900", children: nextExam }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-slate-500", children: isFr ? "25 min révision programmées" : "25 min focus session scheduled" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4 text-emerald-500" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "h-4 w-4 text-amber-500" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] font-semibold text-slate-900", children: isFr ? "Fiches SM-2 dues" : "Due SM-2 Flashcards" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-slate-500", children: isFr ? "14 cartes · Physique & Chimie" : "14 cards · Physics & Chemistry" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-xs font-bold text-indigo-600 tabular-nums", children: "14" })
      ] })
    ] })
  ] }) });
};
const FeaturePhoneMockup = ({ type, isFr }) => {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(PhoneFrame, { compact: true, children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-h-[300px] bg-white p-4 text-slate-900", children: [
    type === "ai_tutor" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: "AI Tutor" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-semibold text-indigo-600", children: "Document RAG" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-3 py-2 text-[11px] text-white", children: isFr ? "Explique la loi d'Ohm selon mon PDF de Physique." : "Explain Ohm's law using my Physics PDF." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-700", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold text-slate-900", children: "U = R × I" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-1", children: isFr ? "La tension aux bornes d'un dipôle ohmique est proportionnelle à l'intensité." : "Voltage across an ohmic resistor is directly proportional to current." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 border-t border-slate-200 pt-1.5 text-[10px] font-medium text-indigo-600", children: isFr ? "Source · Électrocinétique_1ère.pdf" : "Source · Circuits_Notes.pdf" })
      ] })
    ] }),
    type === "past_papers" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: isFr ? "Annales officielles" : "Official Past Papers" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-4 w-4 text-indigo-600" })
      ] }),
      [
        { title: "BAC C Mathematics · 2024", tag: isFr ? "Corrigé inclus" : "Mark scheme" },
        { title: "GCE A-Level Physics P2 · 2023", tag: isFr ? "Hors ligne" : "Offline ready" },
        { title: "Probatoire D SVT · 2022", tag: isFr ? "Corrigé inclus" : "Mark scheme" }
      ].map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-slate-200 p-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-slate-900", children: item.title }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-[10px] font-medium text-emerald-600", children: item.tag })
      ] }, item.title))
    ] }),
    type === "flashcards" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: "SM-2 Spaced Repetition" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-[11px] font-semibold text-indigo-600 tabular-nums", children: "4 / 12" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] font-semibold text-indigo-600", children: isFr ? "Question · Chimie Organique" : "Prompt · Organic Chemistry" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 font-display text-sm font-bold text-slate-900", children: isFr ? "Formule générale d'un alcène ?" : "General formula of an alkene?" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-2 font-mono text-xs font-semibold text-emerald-700", children: "CnH2n" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-3 gap-1.5 text-center text-[10px] font-semibold", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg border border-slate-200 py-2 text-rose-600", children: isFr ? "Revoir (1j)" : "Again (1d)" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg border border-slate-200 py-2 text-amber-600", children: isFr ? "Bien (6j)" : "Good (6d)" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg border border-indigo-200 bg-indigo-600 py-2 text-white", children: isFr ? "Facile (14j)" : "Easy (14d)" })
      ] })
    ] }),
    type === "mock_exams" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 text-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2 text-left", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: isFr ? "Examen Blanc" : "Mock Exam" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-600 tabular-nums", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-3.5 w-3.5" }),
          " 42:18"
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { viewBox: "0 0 100 100", className: "mx-auto h-24 w-24", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "50", cy: "50", r: "40", fill: "none", stroke: "#E2E8F0", strokeWidth: "9" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "circle",
          {
            cx: "50",
            cy: "50",
            r: "40",
            fill: "none",
            stroke: "#4F46E5",
            strokeWidth: "9",
            strokeLinecap: "round",
            strokeDasharray: "251.2",
            strokeDashoffset: "42",
            transform: "rotate(-90 50 50)"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "text",
          {
            x: "50",
            y: "54",
            textAnchor: "middle",
            className: "fill-slate-900 font-mono text-lg font-bold",
            children: "83%"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-slate-900", children: isFr ? "15 / 18 réponses justes" : "15 / 18 correct answers" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-slate-500", children: isFr ? "Corrigé complet disponible par notion" : "Full step-by-step rubric unlocked" })
    ] }),
    type === "planner" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: isFr ? "Feuille de route" : "Study Roadmap" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Calendar, { className: "h-4 w-4 text-indigo-600" })
      ] }),
      [
        { time: "17:00", sub: "Maths · Intégrales", done: true },
        { time: "18:00", sub: "Physics · Electromagnetism", done: false },
        { time: "19:30", sub: isFr ? "Révision SM-2" : "SM-2 Review", done: false }
      ].map((slot) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-mono text-[10px] font-semibold text-indigo-600 tabular-nums", children: slot.time }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-slate-900", children: slot.sub })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              CircleCheck,
              {
                className: `h-4 w-4 ${slot.done ? "text-emerald-500" : "text-slate-300"}`
              }
            )
          ]
        },
        slot.time
      ))
    ] }),
    type === "study_groups" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: "Terminale C · Yaoundé" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { className: "h-4 w-4 text-indigo-600" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl bg-slate-100 p-2.5 text-[11px]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold text-slate-900", children: "Paul M." }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-slate-600", children: isFr ? "Qui a résolu l'exercice 3 des nombres complexes ?" : "Anyone solved question 3 on complex numbers?" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "ml-auto max-w-[85%] rounded-xl bg-indigo-600 p-2.5 text-[11px] text-white", children: isFr ? "Voici la fiche PDF + ma note vocale de 25s !" : "Here is the PDF note + my 25s voice explanation!" })
    ] }),
    type === "progress" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: isFr ? "Analytique réelle" : "Real Analytics" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono text-xs font-bold text-amber-600 tabular-nums", children: [
          "12 ",
          isFr ? "jours" : "days"
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-7 gap-1", children: [1, 2, 3, 2, 4, 3, 1, 2, 4, 3, 2, 1, 3, 4].map((lvl, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: `h-5 rounded ${lvl === 4 ? "bg-indigo-600" : lvl === 3 ? "bg-indigo-400" : lvl === 2 ? "bg-indigo-200" : "bg-slate-100"}`
        },
        idx
      )) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 text-[11px]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-slate-600", children: "Mathematics" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono font-bold tabular-nums", children: "84%" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-slate-600", children: "Physics" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono font-bold tabular-nums", children: "71%" })
        ] })
      ] })
    ] }),
    type === "gamification" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: isFr ? "Duels & Classement" : "Battles & Leaderboard" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Swords, { className: "h-4 w-4 text-indigo-600" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-amber-200 bg-amber-50 p-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Award, { className: "h-4 w-4 text-amber-600" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-bold text-slate-900", children: isFr ? "Série 7 jours débloquée" : "7-Day Streak Unlocked" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-[10px] text-amber-700", children: "+100 XP" })
      ] }),
      [
        { rank: "1", name: "Amina N.", xp: "1 240 XP" },
        { rank: "2", name: "Boris K.", xp: "1 120 XP" }
      ].map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-slate-900", children: [
              "#",
              row.rank,
              " · ",
              row.name
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono font-bold text-indigo-600 tabular-nums", children: row.xp })
          ]
        },
        row.rank
      ))
    ] }),
    type === "profile" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-14 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "-mt-7 flex items-end gap-2.5 px-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-slate-900 font-display text-xs font-bold text-white", children: "AN" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "pb-0.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-bold text-slate-900", children: "Amina Njoya" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-slate-500", children: "Lycée Leclerc · Yaoundé" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2 pt-1 text-center text-[11px]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg border border-slate-200 py-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(UserCheck, { className: "mx-auto h-3.5 w-3.5 text-indigo-600" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1 block font-semibold", children: isFr ? "Suivi" : "Following" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg border border-slate-200 py-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(MessageSquare, { className: "mx-auto h-3.5 w-3.5 text-indigo-600" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1 block font-semibold", children: "Message" })
        ] })
      ] })
    ] }),
    type === "support" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-slate-100 pb-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-slate-900", children: "Contribute & Help" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(BookOpen, { className: "h-4 w-4 text-indigo-600" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-semibold text-emerald-900", children: isFr ? "Cours approuvé (+5 crédits)" : "Notes Approved (+5 credits)" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-emerald-700", children: "Annale_Maths_2024.pdf" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-indigo-600", children: isFr ? "Contacter le support WhatsApp →" : "Contact WhatsApp Support →" })
    ] })
  ] }) });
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
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: isFr ? "Toutes les fonctionnalités (Tuteur IA, Examens blancs, Flashcards SM-2, Groupes, Profil & Battles) sont immédiatement disponibles sur la Web App MINDORA." : "All features (AI Tutor, Mock Exams, SM-2 Flashcards, Groups, Profile & Battles) are immediately available on the MINDORA Web App." })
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
                navigate("/register");
              },
              className: "min-h-[44px] rounded-xl bg-[#4F46E5] px-4 text-xs font-semibold text-white hover:bg-[#4338CA]",
              children: isFr ? "Ouvrir l'app web" : "Open Web App"
            }
          )
        ] })
      ] })
    }
  );
};
const PublicNavbar = ({ heroOverlay = false }) => {
  const { state, navigate, setLanguage, currentPath, hasNativeApk } = useMindora();
  const copy = siteStrings(state.language);
  const [scrolled, setScrolled] = reactExports.useState(false);
  const [mobileOpen, setMobileOpen] = reactExports.useState(false);
  const [apkModalOpen, setApkModalOpen] = reactExports.useState(false);
  reactExports.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const isTransparent = heroOverlay && !scrolled && !mobileOpen;
  const navLinks = [
    { path: "/features", label: copy.nav.features },
    { path: "/pricing", label: copy.nav.pricing },
    { path: "/help", label: copy.nav.help },
    { path: "/about", label: copy.nav.about },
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
                onClick: () => handleNav("/login"),
                className: `hidden h-10 items-center px-3 text-xs font-semibold whitespace-nowrap shrink-0 sm:inline-flex ${isTransparent ? "text-indigo-100 hover:text-white" : "text-slate-700 hover:text-indigo-600 dark:text-slate-200"}`,
                children: copy.nav.signIn
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "a",
              {
                href: "/app-release.apk",
                download: "mindora-app-release.apk",
                onClick: (e) => {
                  trackEvent("apk_download_click", { source: "navbar", hasNativeApk });
                  if (!hasNativeApk) {
                    e.preventDefault();
                    setApkModalOpen(true);
                  }
                },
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
                    onClick: () => handleNav("/login"),
                    className: "h-11 rounded-xl border border-slate-300 text-xs font-semibold dark:border-slate-700",
                    children: copy.nav.signIn
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "a",
                  {
                    href: "/app-release.apk",
                    download: "mindora-app-release.apk",
                    onClick: (e) => {
                      trackEvent("apk_download_click", { source: "mobile_nav", hasNativeApk });
                      if (!hasNativeApk) {
                        e.preventDefault();
                        setMobileOpen(false);
                        setApkModalOpen(true);
                      }
                    },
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
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ApkUnavailableModal, { open: apkModalOpen, onClose: () => setApkModalOpen(false) })
      ]
    }
  );
};
const PublicFooter = () => {
  const { state, navigate, setLanguage, subscribeNewsletter, hasNativeApk } = useMindora();
  const copy = siteStrings(state.language);
  const about = state.aboutMetadata;
  const primaryContact = state.supportContacts[0];
  const whatsappUrl = (about == null ? void 0 : about.socialLinks.whatsapp) || ((primaryContact == null ? void 0 : primaryContact.whatsapp) ? `https://wa.me/${primaryContact.whatsapp.replace(/\D/g, "")}` : "https://wa.me/237655001122");
  const [email, setEmail] = reactExports.useState("");
  const [submitting, setSubmitting] = reactExports.useState(false);
  const [statusMsg, setStatusMsg] = reactExports.useState(null);
  const [statusErr, setStatusErr] = reactExports.useState(null);
  const [apkModalOpen, setApkModalOpen] = reactExports.useState(false);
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
      href: (about == null ? void 0 : about.socialLinks.instagram) || "https://instagram.com/mindora.cm",
      hoverClass: "hover:text-pink-400 hover:border-pink-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" }) })
    },
    {
      name: "YouTube",
      href: (about == null ? void 0 : about.socialLinks.youtube) || "https://youtube.com/@mindora_cm",
      hoverClass: "hover:text-red-400 hover:border-red-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4L15.8 12l-6.2 3.6z" }) })
    },
    {
      name: "Facebook",
      href: (about == null ? void 0 : about.socialLinks.facebook) || "https://facebook.com/mindora.cm",
      hoverClass: "hover:text-blue-400 hover:border-blue-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M13.5 22v-8.8h2.9l.4-3.4h-3.3V7.6c0-1 .3-1.7 1.7-1.7h1.8V2.8c-.3 0-1.4-.1-2.7-.1-2.7 0-4.5 1.6-4.5 4.7v2.4H7v3.4h2.8V22h3.7z" }) })
    },
    {
      name: "TikTok",
      href: (about == null ? void 0 : about.socialLinks.tiktok) || "https://tiktok.com/@mindora.cm",
      hoverClass: "hover:text-cyan-400 hover:border-cyan-400/40",
      svg: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { viewBox: "0 0 24 24", className: "h-4 w-4 fill-current", "aria-hidden": "true", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.34 0 .66.06.96.16V8.96a6.33 6.33 0 0 0-.96-.08 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.81a8.26 8.26 0 0 0 4.81 1.54V6.9c-.35 0-.69-.07-1.04-.21z" }) })
    },
    {
      name: "X",
      href: "https://x.com/mindora_cm",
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
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "a",
              {
                href: "/app-release.apk",
                download: "mindora-app-release.apk",
                onClick: (e) => {
                  trackEvent("apk_download_click", { source: "footer_link", hasNativeApk });
                  if (!hasNativeApk) {
                    e.preventDefault();
                    setApkModalOpen(true);
                  }
                },
                className: "hover:text-white",
                children: copy.footer.links.download
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/about"), className: "hover:text-white", children: copy.footer.links.roadmap }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/about"), className: "hover:text-white", children: copy.footer.links.changelog }) })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-semibold text-white", children: copy.footer.columns.resources }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "space-y-2.5 text-sm text-slate-400", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/help"), className: "hover:text-white", children: copy.footer.links.help }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("li", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("button", { type: "button", onClick: () => navigate("/help"), className: "hover:text-white", children: copy.footer.links.faq }) }),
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
              "a",
              {
                href: "/app-release.apk",
                download: "mindora-app-release.apk",
                onClick: (e) => {
                  trackEvent("apk_download_click", { source: "footer_badge", hasNativeApk });
                  if (!hasNativeApk) {
                    e.preventDefault();
                    setApkModalOpen(true);
                  }
                },
                className: "rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-left transition hover:border-indigo-500/60",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-white", children: copy.footer.storePlayLabel }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-slate-400", children: copy.footer.storePlaySub })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-left opacity-75", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[11px] font-semibold text-slate-200", children: copy.footer.storeIosLabel }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "block text-[10px] text-slate-500", children: copy.footer.storeIosSub })
            ] })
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
    /* @__PURE__ */ jsxRuntimeExports.jsx(ApkUnavailableModal, { open: apkModalOpen, onClose: () => setApkModalOpen(false) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(CookieConsentBanner, {})
  ] });
};
const COOKIE_CONSENT_KEY = "mindora_cookie_consent_v1";
const CookieConsentBanner = () => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const [choice, setChoice] = reactExports.useState(() => {
    try {
      return localStorage.getItem(COOKIE_CONSENT_KEY);
    } catch {
      return "essential_only";
    }
  });
  if (choice) return null;
  const saveChoice = (value) => {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, value);
    } catch {
    }
    setChoice(value);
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
  ApkUnavailableModal as A,
  FeaturePhoneMockup as F,
  HeroDashboardMockup as H,
  IosNotifyModal as I,
  PublicNavbar as P,
  ReviewModal as R,
  Star as S,
  PublicFooter as a,
  usePageSeo as u
};
