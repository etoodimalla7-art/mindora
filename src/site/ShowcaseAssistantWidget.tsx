import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Download,
  Mail,
  MessageCircleQuestion,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AppLanguage,
  type ShowcaseAssistantPublicPayload,
  type ShowcaseQaEntry,
} from "../types/mindora";
import { isCapacitorNative, resolveApiUrl } from "../utils/apiBase";
import {
  COOKIE_CONSENT_EVENT,
  getCookieConsent,
  hasAnalyticsConsent,
  trackEvent,
} from "../utils/analytics";

type PublicQaItem = Omit<ShowcaseQaEntry, "viewCount" | "isActive" | "createdAt">;

type ChatTurn =
  | { id: string; role: "welcome" }
  | { id: string; role: "user"; text: string }
  | {
      id: string;
      role: "assistant";
      text: string;
      category?: string;
      suggestions: PublicQaItem[];
      isFallback?: boolean;
    };

function normalizeLocal(raw: string): string {
  return String(raw || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s'-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const ShowcaseAssistantWidget: React.FC = () => {
  const { state, navigate, currentPath } = useMindora();
  const isFr = state.language === AppLanguage.FR;

  // Strictly hide inside native mobile app, admin console, and auth screens
  const routePath = (currentPath || "/").split("?")[0];
  const hidden =
    isCapacitorNative() ||
    routePath === "/admin" ||
    routePath.startsWith("/admin/") ||
    routePath === "/login" ||
    routePath === "/register" ||
    routePath === "/verify-otp";

  const [open, setOpen] = useState(false);
  const [cookieBannerVisible, setCookieBannerVisible] = useState<boolean>(
    () => typeof window !== "undefined" && !getCookieConsent()
  );
  const [catalog, setCatalog] = useState<PublicQaItem[]>([]);
  const [rootIds, setRootIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const fetchedRef = useRef(false);

  useEffect(() => {
    const syncConsent = () => setCookieBannerVisible(!getCookieConsent());
    window.addEventListener(COOKIE_CONSENT_EVENT, syncConsent);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, syncConsent);
  }, []);

  const entryMap = useMemo(() => {
    const map = new Map<string, PublicQaItem>();
    for (const item of catalog) map.set(item.id, item);
    return map;
  }, [catalog]);

  const rootItems = useMemo(() => {
    const explicit = rootIds
      .map((id) => entryMap.get(id))
      .filter((x): x is PublicQaItem => Boolean(x));
    if (explicit.length > 0) return explicit.slice(0, 6);
    return catalog.filter((e) => e.isRoot).slice(0, 6);
  }, [catalog, entryMap, rootIds]);

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const res = await fetch(resolveApiUrl("/api/showcase/assistant"), {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as ShowcaseAssistantPublicPayload;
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

  useEffect(() => {
    if (hidden) return;
    if (open && !fetchedRef.current && !loading) {
      void fetchCatalog();
    }
  }, [fetchCatalog, hidden, loading, open]);

  // Seed initial welcome turn
  useEffect(() => {
    if (turns.length === 0) {
      setTurns([{ id: "welcome-0", role: "welcome" }]);
    }
  }, [turns.length]);

  // Scroll smoothly to newest reply
  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, turns]);

  // Keyboard navigation: Escape closes + Tab focus trap
  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        window.setTimeout(() => triggerRef.current?.focus(), 20);
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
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

  const trackAssistantQuestion = (item: PublicQaItem) => {
    // Strictly respect existing GDPR cookie consent
    if (!hasAnalyticsConsent()) return;
    trackEvent("assistant_question_click", {
      qaId: item.id,
      category: item.category,
      lang: state.language,
    });
    fetch(resolveApiUrl("/api/showcase/assistant/track"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({ id: item.id, consent: true }),
    }).catch(() => {});
  };

  const handleToggleOpen = () => {
    if (!open) {
      setOpen(true);
      if (hasAnalyticsConsent()) {
        trackEvent("assistant_widget_open", { path: routePath, lang: state.language });
      }
    } else {
      setOpen(false);
      window.setTimeout(() => triggerRef.current?.focus(), 20);
    }
  };

  const handleClose = () => {
    setOpen(false);
    window.setTimeout(() => triggerRef.current?.focus(), 20);
  };

  const handleSelectQuestion = (item: PublicQaItem) => {
    const qText = isFr ? item.questionFr : item.questionEn;
    const aText = isFr ? item.answerFr : item.answerEn;
    const nextSuggestions = (item.nextQuestionIds || [])
      .map((id) => entryMap.get(id))
      .filter((x): x is PublicQaItem => Boolean(x))
      .slice(0, 4);

    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, role: "user", text: qText },
      {
        id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "assistant",
        text: aText,
        category: item.category,
        suggestions: nextSuggestions.length > 0 ? nextSuggestions : rootItems.slice(0, 3),
      },
    ]);
    trackAssistantQuestion(item);
  };

  const handleReset = () => {
    setSearchQuery("");
    setTurns([{ id: `welcome-${Date.now()}`, role: "welcome" }]);
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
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
          text: isFr
            ? "Je n'ai pas trouvé cette question. Voici les questions fréquentes :"
            : "I couldn't find an exact match for that question. Here are the most common questions:",
          suggestions: rootItems.slice(0, 4),
          isFallback: true,
        },
      ]);
    };

    try {
      const res = await fetch(
        resolveApiUrl(`/api/showcase/assistant/search?q=${encodeURIComponent(trimmed)}`),
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { matches?: PublicQaItem[] };
      const matches = Array.isArray(data.matches) ? data.matches : [];
      if (matches.length === 0) {
        pushFallback();
      } else if (matches.length === 1) {
        const best = matches[0];
        const nextSuggestions = (best.nextQuestionIds || [])
          .map((id) => entryMap.get(id))
          .filter((x): x is PublicQaItem => Boolean(x))
          .slice(0, 4);
        setTurns((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: "user", text: trimmed },
          {
            id: `a-${Date.now()}-hit`,
            role: "assistant",
            text: isFr ? best.answerFr : best.answerEn,
            category: best.category,
            suggestions: nextSuggestions.length > 0 ? nextSuggestions : rootItems.slice(0, 3),
          },
        ]);
        trackAssistantQuestion(best);
      } else {
        setTurns((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, role: "user", text: trimmed },
          {
            id: `a-${Date.now()}-multi`,
            role: "assistant",
            text: isFr
              ? "Voici les questions les plus proches de votre recherche :"
              : "Here are the closest predefined questions matching your search:",
            suggestions: matches.slice(0, 4),
          },
        ]);
      }
    } catch {
      // Offline deterministic fallback against loaded catalog only
      const q = normalizeLocal(trimmed);
      const localMatches = catalog.filter(
        (item) =>
          normalizeLocal(item.questionFr).includes(q) ||
          normalizeLocal(item.questionEn).includes(q) ||
          normalizeLocal(item.answerFr).includes(q) ||
          normalizeLocal(item.answerEn).includes(q)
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
            suggestions: localMatches.slice(1, 4).length > 0 ? localMatches.slice(1, 4) : rootItems.slice(0, 3),
          },
        ]);
      } else {
        pushFallback();
      }
    } finally {
      setSearching(false);
    }
  };

  const bottomOffsetClass = cookieBannerVisible
    ? "bottom-[calc(max(1rem,env(safe-area-inset-bottom))+8.5rem)] sm:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+5.5rem)]"
    : "bottom-[max(1rem,env(safe-area-inset-bottom))]";

  const renderLines = (text: string) =>
    text.split("\n").map((line, idx) => (
      <p key={idx} className={idx > 0 ? "mt-1.5" : ""}>
        {line}
      </p>
    ));

  return (
    <>
      {/* Floating launcher button */}
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggleOpen}
        aria-label={
          open
            ? isFr
              ? "Fermer l'assistant MINDORA"
              : "Close MINDORA Assistant"
            : isFr
              ? "Ouvrir l'assistant MINDORA (questions fréquentes)"
              : "Open MINDORA Assistant (FAQ guide)"
        }
        aria-expanded={open}
        aria-controls="mindora-showcase-assistant-dialog"
        className={`fixed right-[max(1rem,env(safe-area-inset-right))] z-40 inline-flex h-14 items-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white shadow-[0_12px_32px_-8px_rgba(79,70,229,0.55)] ring-1 ring-white/20 transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-slate-950 ${bottomOffsetClass}`}
      >
        {open ? (
          <X className="h-5 w-5 shrink-0" />
        ) : (
          <>
            <MessageCircleQuestion className="h-5 w-5 shrink-0" />
            <span className="hidden sm:inline">{isFr ? "Aide" : "Help"}</span>
          </>
        )}
      </button>

      {/* Dialog panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={dialogRef}
            id="mindora-showcase-assistant-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mindora-assistant-title"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex max-h-[min(620px,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl sm:inset-x-auto sm:right-[max(1rem,env(safe-area-inset-right))] sm:bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.25rem)] sm:w-[390px] dark:border-slate-800 dark:bg-[#0F1629] dark:text-slate-100"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-[#0B1020] px-4 py-3.5 text-white dark:border-slate-800">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
                  <MessageCircleQuestion className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 id="mindora-assistant-title" className="truncate font-display text-sm font-bold text-white">
                    {isFr ? "Assistant MINDORA" : "MINDORA Assistant"}
                  </h2>
                  <p className="truncate text-[11px] text-slate-300">
                    {isFr ? "Guide Q/R officiel · Sans IA" : "Official Q&A guide · Deterministic"}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={isFr ? "Réinitialiser la conversation" : "Reset conversation"}
                  title={isFr ? "Réinitialiser" : "Reset"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={handleClose}
                  aria-label={isFr ? "Fermer l'assistant" : "Close assistant"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Message area */}
            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {loading && catalog.length === 0 ? (
                <div className="space-y-3 py-6 text-center">
                  <RefreshCw className="mx-auto h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-400" />
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {isFr ? "Chargement des questions fréquentes..." : "Loading predefined Q&As..."}
                  </p>
                </div>
              ) : loadError && catalog.length === 0 ? (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <p className="font-semibold">
                    {isFr
                      ? "Impossible de charger le guide pour l'instant."
                      : "Unable to load the Q&A guide right now."}
                  </p>
                  <p className="leading-relaxed opacity-90">
                    {isFr
                      ? "Le serveur est peut-être en démarrage. Réessayez ou consultez la page FAQ."
                      : "The server may be waking up. Please retry or browse our FAQ page."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void fetchCatalog()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isFr ? "Réessayer" : "Retry"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        navigate("/faq");
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
                    >
                      <span>{isFr ? "Voir la FAQ" : "Open FAQ"}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                turns.map((turn, idx) => {
                  if (turn.role === "welcome") {
                    return (
                      <div key={turn.id} className="space-y-3">
                        <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                          {isFr
                            ? "Bonjour ! Pose-moi une question sur MINDORA."
                            : "Hi! Ask me a question about MINDORA."}
                        </div>
                        {idx === turns.length - 1 && rootItems.length > 0 && (
                          <div className="flex flex-wrap gap-2" aria-label={isFr ? "Questions fréquentes" : "Frequent questions"}>
                            {rootItems.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectQuestion(item)}
                                className="min-h-[38px] rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-left text-xs font-semibold text-indigo-800 transition hover:border-indigo-400 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-indigo-800/80 dark:bg-indigo-950/50 dark:text-indigo-200 dark:hover:bg-indigo-900/60"
                              >
                                {isFr ? item.questionFr : item.questionEn}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (turn.role === "user") {
                    return (
                      <div key={turn.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-white sm:text-[13px]">
                          {turn.text}
                        </div>
                      </div>
                    );
                  }

                  const isLatest = idx === turns.length - 1;
                  return (
                    <div key={turn.id} className="space-y-2.5">
                      <div className="max-w-[94%] rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs leading-relaxed text-slate-800 sm:text-[13px] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                        {turn.category && (
                          <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                            {turn.category}
                          </span>
                        )}
                        {renderLines(turn.text)}
                      </div>

                      {isLatest && turn.suggestions.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {turn.isFallback
                              ? isFr
                                ? "Choisissez une question fréquente :"
                                : "Choose a frequent question:"
                              : isFr
                                ? "Questions suivantes :"
                                : "Follow-up questions:"}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {turn.suggestions.map((sug) => (
                              <button
                                key={sug.id}
                                type="button"
                                onClick={() => handleSelectQuestion(sug)}
                                className="min-h-[36px] rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-slate-800 transition hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-indigo-500 dark:hover:bg-indigo-950/60"
                              >
                                {isFr ? sug.questionFr : sug.questionEn}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Optional keyword search (strictly deterministic, no LLM) */}
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 border-t border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isFr ? "Rechercher par mot-clé..." : "Search by keyword..."}
                  aria-label={isFr ? "Rechercher une question par mot-clé" : "Search a question by keyword"}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={searching || !searchQuery.trim()}
                aria-label={isFr ? "Rechercher" : "Search"}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            {/* Footer quick links */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-2.5 text-xs dark:border-slate-800 dark:bg-[#0F1629]">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate("/download");
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-indigo-600 transition hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isFr ? "Télécharger l'app" : "Download the app"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  navigate("/contact");
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-slate-600 transition hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>{isFr ? "Contact" : "Contact"}</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
