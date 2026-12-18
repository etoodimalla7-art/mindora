import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, PeerProfileSummary } from "../types/mindora";
import { EmptyState, MindoraCard, PageHeader } from "../components/MindoraComponents";
import { triggerHaptic } from "../utils/feedback";

type SearchScope =
  | "all"
  | "papers"
  | "documents"
  | "flashcards"
  | "plans"
  | "exams"
  | "groups"
  | "peers";

const RECENT_SEARCH_KEY = "mindora_recent_searches_v1";

function loadRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_SEARCH_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(q: string): string[] {
  const clean = q.trim();
  if (clean.length < 2) return loadRecentSearches();
  const next = [clean, ...loadRecentSearches().filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  try {
    localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export const GlobalSearchView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    searchPeers,
    isOffline,
    backendOffline,
  } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const networkUnavailable = isOffline || backendOffline;

  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<SearchScope>("all");
  const [recentSearches, setRecentSearches] = useState<string[]>(() => loadRecentSearches());
  const [peerResults, setPeerResults] = useState<PeerProfileSummary[]>([]);
  const [loadingPeers, setLoadingPeers] = useState(false);

  const normalized = query.trim().toLowerCase();

  useEffect(() => {
    if (normalized.length < 2 || networkUnavailable) {
      setPeerResults([]);
      setLoadingPeers(false);
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoadingPeers(true);
      const res = await searchPeers(query.trim()).catch(() => []);
      if (active) {
        setPeerResults(res);
        setLoadingPeers(false);
      }
    }, 260);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [networkUnavailable, normalized, query, searchPeers]);

  const matchedPapers = useMemo(() => {
    if (!normalized) return [];
    return state.pastPapers
      .filter((p) =>
        `${p.title} ${p.subject} ${p.year} ${p.level} ${p.country} ${p.summary}`
          .toLowerCase()
          .includes(normalized)
      )
      .slice(0, 12);
  }, [normalized, state.pastPapers]);

  const matchedDocuments = useMemo(() => {
    if (!normalized) return [];
    return state.documents
      .filter((d) =>
        `${d.title} ${d.subject} ${d.level} ${d.country} ${d.excerpt || ""} ${d.description || ""}`
          .toLowerCase()
          .includes(normalized)
      )
      .slice(0, 12);
  }, [normalized, state.documents]);

  const matchedDecks = useMemo(() => {
    if (!normalized) return [];
    return state.decks
      .filter((d) => {
        const cardHay = d.cards.map((c) => `${c.front} ${c.back}`).join(" ");
        return `${d.title} ${d.subject} ${d.description || ""} ${cardHay}`
          .toLowerCase()
          .includes(normalized);
      })
      .slice(0, 12);
  }, [normalized, state.decks]);

  const matchedPlans = useMemo(() => {
    if (!normalized) return [];
    return state.studyPlans
      .filter((p) =>
        `${p.title} ${p.examName} ${p.subjects.join(" ")} ${p.sessions.map((s) => `${s.subject} ${s.topic}`).join(" ")}`
          .toLowerCase()
          .includes(normalized)
      )
      .slice(0, 10);
  }, [normalized, state.studyPlans]);

  const matchedExams = useMemo(() => {
    if (!normalized) return [];
    return state.mockExams
      .filter((e) => `${e.title} ${e.subject} ${e.difficulty}`.toLowerCase().includes(normalized))
      .slice(0, 10);
  }, [normalized, state.mockExams]);

  const matchedGroups = useMemo(() => {
    if (!normalized) return [];
    return state.studyGroups
      .filter((g) =>
        `${g.name} ${g.subject} ${g.level} ${g.description}`.toLowerCase().includes(normalized)
      )
      .slice(0, 12);
  }, [normalized, state.studyGroups]);

  const matchedFriendsAndPeers = useMemo(() => {
    if (!normalized) return [];
    const seen = new Set<string>();
    const combined: Array<{ id: string; name: string; sub: string; initials: string; avatarUrl?: string }> = [];
    for (const p of peerResults) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      combined.push({
        id: p.id,
        name: p.name,
        sub: `${p.level} · ${p.educationSystem}`,
        initials: p.initials,
        avatarUrl: p.avatarUrl,
      });
    }
    for (const f of state.friends) {
      if (seen.has(f.id)) continue;
      if (`${f.name} ${f.level}`.toLowerCase().includes(normalized)) {
        seen.add(f.id);
        combined.push({
          id: f.id,
          name: f.name,
          sub: `${f.level} · ${f.xp} XP`,
          initials: f.initials,
          avatarUrl: f.avatarUrl,
        });
      }
    }
    return combined.slice(0, 12);
  }, [normalized, peerResults, state.friends]);

  const totalMatches =
    matchedPapers.length +
    matchedDocuments.length +
    matchedDecks.length +
    matchedPlans.length +
    matchedExams.length +
    matchedGroups.length +
    matchedFriendsAndPeers.length;

  const scopeChips: Array<{ id: SearchScope; label: string; count?: number }> = [
    { id: "all", label: isFr ? "Tout" : "All", count: normalized ? totalMatches : undefined },
    { id: "papers", label: isFr ? "Annales" : "Papers", count: normalized ? matchedPapers.length : undefined },
    { id: "documents", label: "Docs", count: normalized ? matchedDocuments.length : undefined },
    { id: "flashcards", label: "Flashcards", count: normalized ? matchedDecks.length : undefined },
    { id: "plans", label: isFr ? "Plannings" : "Plans", count: normalized ? matchedPlans.length : undefined },
    { id: "exams", label: isFr ? "Examens" : "Exams", count: normalized ? matchedExams.length : undefined },
    { id: "groups", label: isFr ? "Groupes" : "Groups", count: normalized ? matchedGroups.length : undefined },
    { id: "peers", label: isFr ? "Étudiants" : "Peers", count: normalized ? matchedFriendsAndPeers.length : undefined },
  ];

  const openResult = (route: string) => {
    triggerHaptic(8);
    if (query.trim().length >= 2) {
      setRecentSearches(saveRecentSearch(query));
    }
    navigate(route);
  };

  const showSection = (id: Exclude<SearchScope, "all">, count: number) =>
    count > 0 && (scope === "all" || scope === id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isFr ? "Recherche globale" : "Global Search"}
        subtitle={
          isFr
            ? "Retrouvez instantanément une annale, fiche, séance, groupe ou camarade."
            : "Find any past paper, document, flashcard deck, study plan, group, or peer in one place."
        }
        onBack={goBack}
      />

      {/* Search bar + category tabs */}
      <div className="space-y-3">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            autoFocus
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query.trim().length >= 2) {
                setRecentSearches(saveRecentSearch(query));
              }
            }}
            placeholder={
              isFr
                ? "Ex : Mathématiques GCE 2024, Cinématique, Terminale..."
                : "Try: Mathematics GCE 2024, Kinematics, Upper Sixth..."
            }
            aria-label={isFr ? "Rechercher dans MINDORA" : "Search across MINDORA"}
            className="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-12 text-sm text-slate-900 shadow-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={isFr ? "Effacer la recherche" : "Clear search"}
              className="absolute right-1.5 inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {scopeChips.map((chip) => {
            const active = scope === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setScope(chip.id)}
                className={`btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                }`}
              >
                <span>{chip.label}</span>
                {typeof chip.count === "number" && (
                  <span className="font-mono text-[11px] opacity-80 tabular-nums">
                    ({chip.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {!normalized ? (
        <div className="space-y-6">
          {recentSearches.length > 0 && (
            <MindoraCard className="space-y-3 p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                  <Clock className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                  <span>{isFr ? "Recherches récentes" : "Recent Searches"}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem(RECENT_SEARCH_KEY);
                    setRecentSearches([]);
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-500 hover:text-rose-600 dark:text-[#94A3B8]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isFr ? "Effacer" : "Clear"}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="btn-interactive min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </MindoraCard>
          )}

          <MindoraCard className="space-y-3 p-4 sm:p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
              <span>{isFr ? "Accès directs rapides" : "Quick Jump Destinations"}</span>
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  route: "/past-papers",
                  icon: FileText,
                  title: isFr ? "Annales GCE & Bac" : "Past Papers Library",
                  meta: `${state.pastPapers.length}`,
                },
                {
                  route: "/flashcards",
                  icon: Layers,
                  title: isFr ? "Paquets Flashcards SM-2" : "SM-2 Flashcard Decks",
                  meta: `${state.decks.length}`,
                },
                {
                  route: "/planner",
                  icon: Calendar,
                  title: isFr ? "Mes plannings d'étude" : "Study Plans",
                  meta: `${state.studyPlans.length}`,
                },
                {
                  route: "/mock-exams",
                  icon: GraduationCap,
                  title: isFr ? "Examens blancs" : "Mock Exams",
                  meta: `${state.mockExams.length}`,
                },
                {
                  route: "/groups",
                  icon: Users,
                  title: isFr ? "Groupes d'étude" : "Study Groups",
                  meta: `${state.studyGroups.length}`,
                },
                {
                  route: "/documents",
                  icon: BookOpen,
                  title: isFr ? "Documents & Fiches" : "Uploaded Documents",
                  meta: `${state.documents.length}`,
                },
              ].map((shortcut) => {
                const Icon = shortcut.icon;
                return (
                  <button
                    key={shortcut.route}
                    type="button"
                    onClick={() => openResult(shortcut.route)}
                    className="btn-interactive flex min-h-[56px] items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:hover:border-indigo-500/60"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
                      <span className="truncate text-xs font-bold text-slate-900 dark:text-white">
                        {shortcut.title}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                      {shortcut.meta}
                    </span>
                  </button>
                );
              })}
            </div>
          </MindoraCard>
        </div>
      ) : totalMatches === 0 && !loadingPeers ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun résultat trouvé" : "No matching results"}
          description={
            isFr
              ? `Aucun contenu ne correspond à « ${query.trim()} ». Essayez un mot-clé plus court ou changez de catégorie.`
              : `Nothing matched "${query.trim()}". Try a shorter keyword or switch filter categories.`
          }
          action={
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setScope("all");
              }}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {isFr ? "Réinitialiser la recherche" : "Reset Search"}
            </button>
          }
        />
      ) : (
        <div className="space-y-6">
          {loadingPeers && (scope === "all" || scope === "peers") && (
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              <span>{isFr ? "Recherche des étudiants en cours..." : "Searching student directory..."}</span>
            </div>
          )}

          {showSection("papers", matchedPapers.length) && (
            <section className="space-y-2.5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Annales d'examens" : "Past Papers"} ({matchedPapers.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {matchedPapers.map((paper) => (
                  <MindoraCard
                    key={paper.id}
                    onClick={() => openResult("/past-papers")}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        {paper.subject} · {paper.year} · {paper.level}
                      </p>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {paper.title}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </MindoraCard>
                ))}
              </div>
            </section>
          )}

          {showSection("flashcards", matchedDecks.length) && (
            <section className="space-y-2.5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                Flashcards ({matchedDecks.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {matchedDecks.map((deck) => (
                  <MindoraCard
                    key={deck.id}
                    onClick={() => openResult(`/flashcards/review/${deck.id}`)}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        {deck.subject} · {deck.cards.length} {isFr ? "fiches" : "cards"}
                      </p>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {deck.title}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </MindoraCard>
                ))}
              </div>
            </section>
          )}

          {showSection("documents", matchedDocuments.length) && (
            <section className="space-y-2.5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                Documents ({matchedDocuments.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {matchedDocuments.map((doc) => (
                  <MindoraCard
                    key={doc.id}
                    onClick={() => openResult(`/contribute/${doc.id}`)}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        {doc.subject} · {doc.fileType} · {doc.fileSizeKb} KB
                      </p>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {doc.title}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </MindoraCard>
                ))}
              </div>
            </section>
          )}

          {showSection("plans", matchedPlans.length) && (
            <section className="space-y-2.5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Plannings de révision" : "Study Plans"} ({matchedPlans.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {matchedPlans.map((plan) => (
                  <MindoraCard
                    key={plan.id}
                    onClick={() => openResult(`/planner/detail/${plan.id}`)}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        {plan.examName} · {plan.examDate}
                      </p>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {plan.title}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </MindoraCard>
                ))}
              </div>
            </section>
          )}

          {showSection("exams", matchedExams.length) && (
            <section className="space-y-2.5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Examens blancs" : "Mock Exams"} ({matchedExams.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {matchedExams.map((exam) => (
                  <MindoraCard
                    key={exam.id}
                    onClick={() =>
                      openResult(
                        exam.status === "SUBMITTED"
                          ? `/mock-exams/results/${exam.id}`
                          : `/mock-exams/take/${exam.id}`
                      )
                    }
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        {exam.subject} · {exam.difficulty} · {exam.durationMinutes} min
                      </p>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {exam.title}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </MindoraCard>
                ))}
              </div>
            </section>
          )}

          {showSection("groups", matchedGroups.length) && (
            <section className="space-y-2.5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Groupes d'étude" : "Study Groups"} ({matchedGroups.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {matchedGroups.map((group) => (
                  <MindoraCard
                    key={group.id}
                    onClick={() => openResult(`/groups/${group.id}`)}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                        {group.subject} · {group.level} · {group.memberCount} {isFr ? "membres" : "members"}
                      </p>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {group.name}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </MindoraCard>
                ))}
              </div>
            </section>
          )}

          {showSection("peers", matchedFriendsAndPeers.length) && (
            <section className="space-y-2.5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Étudiants & Amis" : "Students & Friends"} ({matchedFriendsAndPeers.length})
              </h2>
              <div className="grid gap-3 md:grid-cols-2">
                {matchedFriendsAndPeers.map((peer) => (
                  <MindoraCard
                    key={peer.id}
                    onClick={() => openResult(`/users/${peer.id}`)}
                    className="flex items-center justify-between gap-3 p-4"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {peer.avatarUrl ? (
                        <img
                          src={peer.avatarUrl}
                          alt={peer.name}
                          className="h-10 w-10 shrink-0 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 font-display text-xs font-bold text-indigo-700 dark:bg-indigo-950/80 dark:text-[#818CF8]">
                          {peer.initials}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                          {peer.name}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                          {peer.sub}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </MindoraCard>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
