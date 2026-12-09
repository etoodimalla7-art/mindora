import React, { useMemo, useState } from "react";
import {
  Award,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FolderUp,
  GraduationCap,
  Heart,
  Layers,
  Loader2,
  Search,
  Sparkles,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, DocumentRecord, PastPaper } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  MindoraCard,
  ModalContainer,
  PageHeader,
} from "../components/MindoraComponents";
import { PdfCanvasViewer } from "../components/PdfCanvasViewer";
import { CardListSkeleton } from "../components/Skeletons";
import { buildSampleExamPdfBytes, readOfflinePdfBytes } from "../utils/offlineStore";
import { triggerConfetti } from "../utils/feedback";
import { trackEvent } from "../utils/analytics";

export const LearnHubView: React.FC = () => {
  const { state, navigate, totalDueFlashcards } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | "exams" | "practice" | "community">("all");

  const cards = [
    {
      path: "/past-papers",
      category: "exams" as const,
      icon: FileText,
      title: s.learn.pastPapers,
      desc: s.learn.pastPapersDesc,
      meta: `${state.pastPapers.length}`,
    },
    {
      path: "/flashcards",
      category: "practice" as const,
      icon: Layers,
      title: s.learn.flashcards,
      desc: s.learn.flashcardsDesc,
      meta: `${totalDueFlashcards}`,
    },
    {
      path: "/mock-exams",
      category: "exams" as const,
      icon: GraduationCap,
      title: s.learn.mockExams,
      desc: s.learn.mockExamsDesc,
      meta: `${state.mockExams.length}`,
    },
    {
      path: "/quiz/generate",
      category: "practice" as const,
      icon: Sparkles,
      title: s.quiz.title,
      desc: s.quiz.subtitle,
      meta: "IA",
    },
    {
      path: "/documents",
      category: "practice" as const,
      icon: FolderUp,
      title: s.learn.documents,
      desc: s.learn.documentsDesc,
      meta: `${state.documents.length}`,
    },
    {
      path: "/groups",
      category: "community" as const,
      icon: Users,
      title: s.learn.studyGroups,
      desc: s.learn.studyGroupsDesc,
      meta: `${state.studyGroups.filter((g) => g.joined).length}`,
    },
    {
      path: "/battles",
      category: "community" as const,
      icon: Swords,
      title: s.social.battles,
      desc: isFr
        ? "Duels chronométrés de 10 questions entre pairs"
        : "10-question timed quiz duels against classmates",
      meta: `${state.battles.filter((b) => b.status === "pending" || b.status === "active").length}`,
    },
    {
      path: "/achievements",
      category: "community" as const,
      icon: Award,
      title: s.social.achievements,
      desc: isFr
        ? "Badges de progression automatique et bonus XP"
        : "Milestone badges unlocked automatically from study",
      meta: `${state.userAchievements.length}/${state.achievementsCatalog.length}`,
    },
    {
      path: "/leaderboard",
      category: "community" as const,
      icon: Trophy,
      title: s.social.leaderboard,
      desc: isFr
        ? "Classement réel par niveau, matière et XP"
        : "Real student rankings by XP, streak, and battle wins",
      meta: `${state.user.xp || 0} XP`,
    },
  ];

  const filterChips = [
    { id: "all" as const, label: s.learn.filterAll },
    { id: "exams" as const, label: s.learn.filterExams },
    { id: "practice" as const, label: s.learn.filterPractice },
    { id: "community" as const, label: s.learn.filterCommunity },
  ];

  const filteredCards = cards.filter((item) => {
    const matchCat = category === "all" || item.category === category;
    const matchQ =
      !query.trim() ||
      `${item.title} ${item.desc}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-6">
      <PageHeader title={s.learn.title} subtitle={s.learn.subtitle} />

      {/* Search + Interactive Filter Chips */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={s.learn.searchPlaceholder}
            aria-label={s.learn.searchPlaceholder}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filterChips.map((chip) => {
            const active = category === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setCategory(chip.id)}
                className={`btn-interactive min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Level Recommendation Banner */}
      <MindoraCard className="border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
              {s.learn.recommendedForYou} · {state.user.level}
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
              {totalDueFlashcards > 0
                ? isFr
                  ? `${totalDueFlashcards} fiches SM-2 à réviser aujourd'hui`
                  : `${totalDueFlashcards} SM-2 flashcards due today`
                : isFr
                  ? "Lancez un examen blanc chronométré pour évaluer votre niveau"
                  : "Launch a timed mock exam to benchmark your readiness"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(totalDueFlashcards > 0 ? "/flashcards" : "/mock-exams/create")}
            className="btn-interactive min-h-[40px] shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            {s.learn.open} →
          </button>
        </div>
      </MindoraCard>

      {filteredCards.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun module trouvé" : "No matching tools"}
          description={
            isFr
              ? "Essayez un autre mot-clé ou affichez toutes les catégories."
              : "Try a different keyword or switch back to all categories."
          }
        />
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCards.map((item) => {
            const Icon = item.icon;
            return (
              <MindoraCard
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex flex-col justify-between gap-3.5 p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-[#818CF8]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                    {item.meta}
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8]">
                    {item.desc}
                  </p>
                </div>
              </MindoraCard>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const PastPapersView: React.FC = () => {
  const {
    state,
    goBack,
    toggleDownloadPaper,
    offlinePapersIndex,
    favorites,
    toggleFavorite,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [query, setQuery] = useState("");
  const [previewPaper, setPreviewPaper] = useState<PastPaper | null>(null);
  const [showMarkScheme, setShowMarkScheme] = useState(false);
  const [previewMode, setPreviewMode] = useState<"questions" | "pdf">("questions");
  const [offlinePdfBytes, setOfflinePdfBytes] = useState<Uint8Array | null>(null);

  React.useEffect(() => {
    let active = true;
    if (!previewPaper) {
      setOfflinePdfBytes(null);
      return;
    }
    (async () => {
      const saved = await readOfflinePdfBytes(previewPaper.id);
      if (!active) return;
      if (saved) {
        setOfflinePdfBytes(saved);
      } else {
        setOfflinePdfBytes(
          buildSampleExamPdfBytes(
            previewPaper.title,
            previewPaper.subject,
            previewPaper.year,
            [
              ...previewPaper.sampleQuestions,
              ...(previewPaper.hasMarkScheme ? ["---", ...previewPaper.markSchemeHighlights] : []),
            ]
          )
        );
      }
    })();
    return () => {
      active = false;
    };
  }, [previewPaper, offlinePapersIndex]);

  const subjects = useMemo(
    () => ["ALL", ...Array.from(new Set(state.pastPapers.map((p) => p.subject)))],
    [state.pastPapers]
  );

  const filtered = state.pastPapers.filter((p) => {
    const matchSubject = subjectFilter === "ALL" || p.subject === subjectFilter;
    const matchFav = !onlyFavorites || favorites.includes(p.id);
    const matchQ =
      !query.trim() ||
      `${p.title} ${p.subject} ${p.year} ${p.country}`
        .toLowerCase()
        .includes(query.toLowerCase());
    return matchSubject && matchFav && matchQ;
  });

  const favPaperCount = state.pastPapers.filter((p) => favorites.includes(p.id)).length;

  return (
    <div className="space-y-6">
      <PageHeader title={s.learn.pastPapers} subtitle={s.learn.pastPapersDesc} onBack={goBack} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full flex-1 sm:min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={s.common.search}
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub === "ALL" ? s.common.all : sub}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-pressed={onlyFavorites}
          onClick={() => setOnlyFavorites((v) => !v)}
          className={`btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
            onlyFavorites
              ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? "fill-rose-500 text-rose-500" : ""}`} />
          <span>
            {isFr ? "Favoris" : "Favorites"} ({favPaperCount})
          </span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          illustration="past_papers"
          title={
            onlyFavorites
              ? isFr
                ? "Aucun sujet favori"
                : "No favorite past papers"
              : isFr
                ? "Aucun sujet trouvé"
                : "No past papers found"
          }
          description={
            onlyFavorites
              ? isFr
                ? "Touchez le cœur sur un sujet pour l'ajouter à vos favoris."
                : "Tap the heart on any past paper to save it to your favorites."
              : isFr
                ? "Essayez un autre mot-clé ou réinitialisez le filtre matière."
                : "Try another keyword or clear the subject filter."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((paper) => {
            const isFav = favorites.includes(paper.id);
            return (
            <MindoraCard key={paper.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {paper.subject} · {paper.year} · {paper.country}
                  </p>
                  <button
                    type="button"
                    aria-label={isFr ? "Ajouter aux favoris" : "Toggle favorite"}
                    aria-pressed={isFav}
                    onClick={() => toggleFavorite(paper.id)}
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                      isFav
                        ? "bg-rose-50 text-rose-500 dark:bg-rose-950/40"
                        : "text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-[#1E2433]"
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                  </button>
                </div>
                <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                  {paper.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{paper.summary}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {paper.durationMinutes} min ·{" "}
                  {paper.hasMarkScheme ? (isFr ? "Corrigé inclus" : "Mark scheme") : ""}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleDownloadPaper(paper.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      paper.isDownloaded || offlinePapersIndex[paper.id]
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {paper.isDownloaded || offlinePapersIndex[paper.id] ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {isFr ? "Hors ligne" : "Saved"}
                          {offlinePapersIndex[paper.id]
                            ? ` (${Math.max(1, Math.round(offlinePapersIndex[paper.id].sizeBytes / 1024))} KB)`
                            : ""}
                        </span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        <span>{isFr ? "Enregistrer" : "Offline"}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewPaper(paper);
                      setShowMarkScheme(false);
                      setPreviewMode("questions");
                      trackEvent("past_paper_viewed", {
                        paperId: paper.id,
                        subject: paper.subject,
                        year: paper.year,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{isFr ? "Ouvrir" : "Open"}</span>
                  </button>
                </div>
              </div>
            </MindoraCard>
            );
          })}
        </div>
      )}

      {/* Past Paper Interactive Preview Modal */}
      <ModalContainer
        open={Boolean(previewPaper)}
        onClose={() => setPreviewPaper(null)}
        title={previewPaper?.title || (isFr ? "Sujet d'examen" : "Past Paper")}
        maxWidthClass="max-w-2xl"
      >
        {previewPaper && (
          <div className="flex max-h-[82vh] flex-col">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-[#2D3748]">
              <div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                  {previewPaper.subject} · {previewPaper.session} {previewPaper.year} ·{" "}
                  {previewPaper.durationMinutes} min
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {previewPaper.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setPreviewPaper(null)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2.5 dark:border-[#2D3748]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode("questions")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    previewMode === "questions"
                      ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                      : "bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]"
                  }`}
                >
                  {isFr ? "Texte & Corrigé" : "Questions & Key"}
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("pdf")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    previewMode === "pdf"
                      ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                      : "bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]"
                  }`}
                >
                  {isFr ? "Lecteur PDF hors-ligne" : "Offline PDF Viewer"}
                </button>
              </div>
              {!(previewPaper.isDownloaded || offlinePapersIndex[previewPaper.id]) && (
                <button
                  type="button"
                  onClick={() => toggleDownloadPaper(previewPaper.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-[#818CF8]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isFr ? "Télécharger PDF" : "Download PDF"}</span>
                </button>
              )}
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto pt-4 text-sm">
              {previewMode === "pdf" ? (
                <PdfCanvasViewer
                  data={offlinePdfBytes}
                  title={`${previewPaper.subject} ${previewPaper.year}`}
                  heightClass="h-[52vh]"
                  isFr={isFr}
                />
              ) : (
                <>
                  <div>
                    <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                      {isFr ? "Questions extraites" : "Official Paper Questions"}
                    </h4>
                    <div className="mt-2.5 space-y-3">
                      {previewPaper.sampleQuestions.map((q, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-slate-50 p-3.5 text-slate-800 dark:bg-[#1E2433] dark:text-[#E2E8F0]"
                        >
                          {q}
                        </div>
                      ))}
                    </div>
                  </div>

                  {previewPaper.hasMarkScheme && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowMarkScheme((v) => !v)}
                    className="btn-interactive min-h-[44px] rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-[#818CF8]"
                  >
                    {showMarkScheme
                      ? isFr
                        ? "Masquer le corrigé"
                        : "Hide Mark Scheme"
                      : isFr
                        ? "Afficher le corrigé officiel"
                        : "Reveal Official Mark Scheme"}
                  </button>

                  {showMarkScheme && (
                    <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
                      {previewPaper.markSchemeHighlights.map((m, idx) => (
                        <p key={idx} className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
                          • {m}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </ModalContainer>
    </div>
  );
};

export const DocumentsView: React.FC = () => {
  const { state, goBack, navigate, favorites, toggleFavorite } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const favDocCount = state.documents.filter((d) => favorites.includes(d.id)).length;
  const visibleDocs = state.documents.filter((d) => !onlyFavorites || favorites.includes(d.id));

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.learn.documents}
        subtitle={s.learn.documentsDesc}
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={onlyFavorites}
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                onlyFavorites
                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? "fill-rose-500 text-rose-500" : ""}`} />
              <span>
                {isFr ? "Favoris" : "Favorites"} ({favDocCount})
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/contribute")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <FolderUp className="h-4 w-4" />
              <span>{isFr ? "Contribuer un document" : "Contribute Document"}</span>
            </button>
          </div>
        }
      />

      {visibleDocs.length === 0 ? (
        <EmptyState
          illustration="documents"
          title={
            onlyFavorites
              ? isFr
                ? "Aucun document favori"
                : "No favorite documents"
              : isFr
                ? "Aucun document indexé"
                : "No indexed documents yet"
          }
          description={
            onlyFavorites
              ? isFr
                ? "Touchez le cœur sur un document pour le retrouver ici rapidement."
                : "Tap the heart on any document to save it here."
              : s.learn.documentsDesc
          }
          action={
            <button
              type="button"
              onClick={() => (onlyFavorites ? setOnlyFavorites(false) : navigate("/contribute"))}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {onlyFavorites
                ? isFr
                  ? "Afficher tous les documents"
                  : "Show All Documents"
                : isFr
                  ? "Contribuer un document"
                  : "Contribute Document"}
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleDocs.map((doc) => {
            const isFav = favorites.includes(doc.id);
            return (
              <MindoraCard
                key={doc.id}
                onClick={() => navigate(`/contribute/${doc.id}`)}
                className="space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {doc.subject} · {doc.fileType} · {doc.fileSizeKb} KB
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`text-xs font-semibold ${
                        doc.status === "REJECTED"
                          ? "text-rose-600 dark:text-rose-400"
                          : doc.status === "PENDING"
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {doc.status} (+{doc.creditsAwarded || doc.creditsPotential || 0} cr)
                    </span>
                    <button
                      type="button"
                      aria-label={isFr ? "Ajouter aux favoris" : "Toggle favorite"}
                      aria-pressed={isFav}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(doc.id);
                      }}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition ${
                        isFav
                          ? "bg-rose-50 text-rose-500 dark:bg-rose-950/40"
                          : "text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-[#1E2433]"
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                    </button>
                  </div>
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {doc.title}
                </h3>
                <p className="line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {doc.excerpt || doc.description}
                </p>
                <p className="text-[11px] text-slate-400">
                  {doc.level} · {doc.country} · {doc.uploadedAt}
                </p>
              </MindoraCard>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const ContributeDocumentView: React.FC<{ resubmitId?: string }> = ({ resubmitId }) => {
  const {
    state,
    goBack,
    navigate,
    uploadContribution,
    fetchMyContributions,
    fetchContributionDetail,
    showToast,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [contributions, setContributions] = useState<DocumentRecord[]>(
    state.documents
  );
  const [loadingList, setLoadingList] = useState(true);
  const [showModal, setShowModal] = useState(Boolean(resubmitId));

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [txtPreview, setTxtPreview] = useState<string>("");
  const [dragOver, setDragOver] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [country, setCountry] = useState(state.user.country || "Cameroon");
  const [level, setLevel] = useState(state.user.level || "Upper Sixth");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [excerpt, setExcerpt] = useState("");
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    let active = true;
    (async () => {
      setLoadingList(true);
      const list = await fetchMyContributions();
      if (active) {
        setContributions(list);
        setLoadingList(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchMyContributions]);

  React.useEffect(() => {
    if (!resubmitId) return;
    let active = true;
    (async () => {
      const prev = await fetchContributionDetail(resubmitId);
      if (active && prev) {
        setTitle(prev.title);
        setDescription(prev.description || "");
        setSubject(prev.subject);
        setLevel(prev.level);
        setCountry(prev.country);
        setTags(prev.tags || []);
        setExcerpt(prev.excerpt || "");
        setShowModal(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchContributionDetail, resubmitId]);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = (file: File | null | undefined) => {
    if (!file) return;
    const allowed = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "text/plain",
    ];
    if (!allowed.includes(file.type) && !/\.(pdf|png|jpe?g|txt)$/i.test(file.name)) {
      showToast(
        isFr
          ? "Format non supporté (PDF, PNG, JPG, TXT uniquement)."
          : "Unsupported format (PDF, PNG, JPG, TXT only).",
        "error"
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast(
        isFr ? "Fichier trop volumineux (10 Mo maximum)." : "File too large (10 MB max).",
        "error"
      );
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setTitle((prev) => prev || file.name.replace(/\.[^.]+$/, ""));
    if (file.type === "text/plain" || file.name.toLowerCase().endsWith(".txt")) {
      setPreviewUrl("");
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          const text = reader.result.slice(0, 1200);
          setTxtPreview(text);
          setExcerpt((prev) => prev || text);
        }
      };
      reader.readAsText(file);
    } else {
      setTxtPreview("");
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const estimatedCredits = useMemo(() => {
    if (!selectedFile) return 3;
    if (selectedFile.type.startsWith("image/")) return 2;
    if (selectedFile.type === "application/pdf" || selectedFile.name.toLowerCase().endsWith(".pdf")) {
      if (selectedFile.size >= 1_500_000) return 10;
      if (selectedFile.size >= 300_000) return 5;
      return 3;
    }
    return 3;
  }, [selectedFile]);

  const addTag = (raw: string) => {
    const clean = raw.replace(/,/g, "").trim();
    if (!clean || tags.includes(clean) || tags.length >= 6) return;
    setTags([...tags, clean]);
    setTagInput("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      showToast(
        isFr ? "Veuillez joindre un fichier (PDF, PNG, JPG ou TXT)." : "Please attach a file (PDF, PNG, JPG, or TXT).",
        "error"
      );
      return;
    }
    if (!title.trim() || submitting) return;

    const fd = new FormData();
    fd.append("file", selectedFile);
    fd.append("title", title.trim());
    fd.append("description", description.trim());
    fd.append("subject", subject);
    fd.append("level", level.trim() || state.user.level);
    fd.append("country", country);
    fd.append("tags", JSON.stringify(tags));
    if (excerpt.trim()) fd.append("excerpt", excerpt.trim());

    setSubmitting(true);
    const created = await uploadContribution(fd);
    setSubmitting(false);
    if (created) {
      setShowModal(false);
      setSelectedFile(null);
      setTitle("");
      setDescription("");
      setExcerpt("");
      setTags([]);
      navigate(`/contribute/${created.id}?celebrate=1`);
    }
  };

  const statusPill = (status: string) => {
    if (status === "PENDING") {
      return (
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
          {s.contribute.pending}
        </span>
      );
    }
    if (status === "REJECTED") {
      return (
        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          {s.contribute.rejected}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
        {status === "APPROVED" ? s.contribute.approved : s.contribute.indexed}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={s.contribute.title}
        subtitle={s.contribute.subtitle}
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <FolderUp className="h-4 w-4" />
            <span>{s.contribute.uploadButton}</span>
          </button>
        }
      />

      <MindoraCard className="grid gap-3 bg-indigo-50/50 p-4 text-xs dark:bg-indigo-950/20 sm:grid-cols-3">
        <div>
          <p className="font-bold text-indigo-700 dark:text-indigo-300">
            {isFr ? "Image / Fiche (+2 cr)" : "Image / Note (+2 cr)"}
          </p>
          <p className="text-slate-600 dark:text-slate-400">
            {isFr ? "PNG ou JPG lisible" : "Clear PNG or JPG scan"}
          </p>
        </div>
        <div>
          <p className="font-bold text-indigo-700 dark:text-indigo-300">
            {isFr ? "Cours / Annale (+3 à +5 cr)" : "Course / Paper (+3 to +5 cr)"}
          </p>
          <p className="text-slate-600 dark:text-slate-400">
            {isFr ? "PDF 1–14 pages ou TXT" : "PDF 1–14 pages or TXT"}
          </p>
        </div>
        <div>
          <p className="font-bold text-indigo-700 dark:text-indigo-300">
            {isFr ? "Polycopié complet (+10 cr)" : "Full Pack (+10 cr)"}
          </p>
          <p className="text-slate-600 dark:text-slate-400">
            {isFr ? "PDF structuré 15+ pages" : "Structured PDF 15+ pages"}
          </p>
        </div>
      </MindoraCard>

      <div className="space-y-3">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {s.contribute.myContributions}
        </h2>
        {loadingList ? (
          <CardListSkeleton cards={3} />
        ) : contributions.length === 0 ? (
          <EmptyState
            illustration="documents"
            title={isFr ? "Aucune contribution envoyée" : "No contributions uploaded yet"}
            description={
              isFr
                ? "Partagez votre premier cours ou sujet d'examen pour gagner des crédits IA après validation."
                : "Upload your first study notes or past paper to earn AI credits once approved."
            }
            action={
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {s.contribute.uploadButton}
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {contributions.map((doc) => (
              <MindoraCard
                key={doc.id}
                onClick={() => navigate(`/contribute/${doc.id}`)}
                className="space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {statusPill(doc.status)}
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      {doc.subject} · {doc.fileType} · {doc.fileSizeKb} KB
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-600 tabular-nums dark:text-amber-400">
                    {doc.status === "REJECTED"
                      ? "0 cr"
                      : `+${doc.creditsAwarded || doc.creditsPotential || 3} cr`}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {doc.title}
                </h3>
                {doc.description && (
                  <p className="line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                    {doc.description}
                  </p>
                )}
                {doc.rejectionReason && (
                  <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                    {doc.rejectionReason}
                  </p>
                )}
              </MindoraCard>
            ))}
          </div>
        )}
      </div>

      <ModalContainer
        open={showModal}
        onClose={() => setShowModal(false)}
        title={s.contribute.uploadButton}
        maxWidthClass="max-w-2xl"
      >
        <div className="max-h-[82vh] overflow-y-auto pr-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {s.contribute.uploadButton}
              </h3>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-[#FBBF24]">
                +{estimatedCredits} {s.common.credits}
              </span>
            </div>
            <button
              type="button"
              aria-label={isFr ? "Fermer" : "Close"}
              onClick={() => setShowModal(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleSelectFile(e.dataTransfer.files?.[0]);
                }}
                className={`rounded-2xl border-2 border-dashed p-5 text-center transition ${
                  dragOver
                    ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30"
                    : "border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-950/50"
                }`}
              >
                <FolderUp className="mx-auto h-7 w-7 text-indigo-600 dark:text-indigo-400" />
                <p className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {selectedFile
                    ? `${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB)`
                    : isFr
                      ? "Glissez-déposez un fichier ici (PDF, JPG, PNG, TXT — 10 Mo max)"
                      : "Drag and drop a file here (PDF, JPG, PNG, TXT — 10 MB max)"}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-1.5 text-xs font-semibold text-indigo-600 shadow-xs hover:bg-indigo-50 dark:bg-slate-800 dark:text-indigo-300">
                    <FolderUp className="h-3.5 w-3.5" />
                    <span>{isFr ? "Parcourir les fichiers" : "Browse Files"}</span>
                    <input
                      type="file"
                      accept=".pdf,image/png,image/jpeg,.txt"
                      onChange={(e) => handleSelectFile(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                    <Camera className="h-3.5 w-3.5" />
                    <span>{isFr ? "Scanner (Caméra)" : "Scan (Camera)"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => handleSelectFile(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Live Preview */}
              {previewUrl && selectedFile?.type.startsWith("image/") && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-56 w-full object-contain"
                  />
                </div>
              )}
              {previewUrl && selectedFile?.type === "application/pdf" && (
                <PdfCanvasViewer
                  url={previewUrl}
                  title={selectedFile.name}
                  heightClass="h-64"
                  isFr={isFr}
                />
              )}
              {txtPreview && (
                <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                  {txtPreview}
                </pre>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {isFr ? "Titre du document" : "Document Title"}
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chimie Organique — Synthèse Terminale C"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={
                    isFr
                      ? "Chapitres couverts, année ou établissement d'origine..."
                      : "Chapters covered, session year, or school source..."
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isFr ? "Matière" : "Subject"}
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {state.settings.mergedSubjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isFr ? "Pays" : "Country"}
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  >
                    {state.settings.countries.map((c) => (
                      <option key={c.code} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isFr ? "Niveau" : "Level"}
                  </label>
                  <input
                    type="text"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tags
                </label>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {tags.map((tg) => (
                    <span
                      key={tg}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                    >
                      <span>#{tg}</span>
                      <button
                        type="button"
                        aria-label={isFr ? `Retirer ${tg}` : `Remove ${tg}`}
                        onClick={() => setTags(tags.filter((x) => x !== tg))}
                        className="text-indigo-500 hover:text-rose-500"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag(tagInput);
                      }
                    }}
                    placeholder={isFr ? "Ajouter un tag + Entrée" : "Add tag + Enter"}
                    className="min-w-0 w-full flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white sm:min-w-[140px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {isFr ? "Notes / Résumé pour le RAG IA (optionnel)" : "Key Summary for AI RAG (optional)"}
                </label>
                <textarea
                  rows={3}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder={
                    isFr
                      ? "Formules clés, définitions ou résumé facilitant la validation..."
                      : "Key formulas, definitions, or summary to speed up review..."
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
                >
                  {s.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !selectedFile}
                  className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  {submitting
                    ? s.common.loading
                    : isFr
                      ? `Soumettre (+${estimatedCredits} cr potentiels)`
                      : `Submit (+${estimatedCredits} potential cr)`}
                </button>
              </div>
            </form>
          </div>
      </ModalContainer>
    </div>
  );
};

export const ContributionDetailView: React.FC<{ docId: string; celebrate?: boolean }> = ({
  docId,
  celebrate,
}) => {
  const { state, goBack, navigate, fetchContributionDetail } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const found = await fetchContributionDetail(docId);
      if (active) {
        setDoc(found);
        setLoading(false);
        if (found && celebrate) {
          triggerConfetti();
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [celebrate, docId, fetchContributionDetail]);

  if (loading) {
    return <CardListSkeleton cards={2} />;
  }
  if (!doc) {
    return (
      <PageHeader title={isFr ? "Contribution introuvable" : "Contribution not found"} onBack={goBack} />
    );
  }

  const isImage = doc.mimeType?.startsWith("image/") || ["PNG", "JPG", "JPEG"].includes(doc.fileType);
  const isPdf = doc.mimeType === "application/pdf" || doc.fileType === "PDF";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={doc.title}
        subtitle={`${doc.subject} · ${doc.level} · ${doc.fileType} · ${doc.fileSizeKb} KB`}
        onBack={goBack}
      />

      {doc.status === "REJECTED" && (
        <MindoraCard className="space-y-3 border-rose-300 bg-rose-50/70 p-4 dark:border-rose-900 dark:bg-rose-950/30">
          <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
            {isFr ? "Contribution refusée" : "Contribution Rejected"}
          </p>
          <p className="text-sm text-rose-900 dark:text-rose-200">
            {doc.rejectionReason || (isFr ? "Merci d'envoyer une version plus lisible." : "Please upload a clearer version.")}
          </p>
          <button
            type="button"
            onClick={() => navigate(`/contribute?resubmit=${doc.id}`)}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            {s.contribute.fixResubmit}
          </button>
        </MindoraCard>
      )}

      <MindoraCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              doc.status === "PENDING"
                ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                : doc.status === "REJECTED"
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
            }`}
          >
            {doc.status}
          </span>
          <span className="font-mono text-sm font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {doc.status === "APPROVED" || doc.status === "INDEXED"
              ? `+${doc.creditsAwarded} ${s.contribute.creditsAwarded}`
              : `+${doc.creditsPotential || 3} ${s.contribute.creditsPotential}`}
          </span>
        </div>

        {doc.description && (
          <p className="text-sm text-slate-700 dark:text-slate-200">{doc.description}</p>
        )}

        {doc.tags && doc.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {doc.tags.map((tg) => (
              <span
                key={tg}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                #{tg}
              </span>
            ))}
          </div>
        )}

        {doc.fileUrl && isImage && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
            <img
              src={doc.fileUrl}
              alt={doc.title}
              referrerPolicy="no-referrer"
              className="max-h-[420px] w-full object-contain"
            />
          </div>
        )}

        {doc.fileUrl && isPdf && (
          <PdfCanvasViewer
            url={doc.fileUrl}
            title={doc.title}
            heightClass="h-[460px]"
            isFr={isFr}
          />
        )}

        {doc.excerpt && (
          <div className="rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="mb-1 font-bold text-slate-900 dark:text-white">
              {isFr ? "Résumé / Contenu extrait" : "Summary / Extracted Excerpt"}
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap break-words font-sans">{doc.excerpt}</pre>
          </div>
        )}
      </MindoraCard>
    </div>
  );
};

export const QuizGeneratorView: React.FC = () => {
  const { state, goBack, navigate, generateQuiz } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [source, setSource] = useState<"subject" | "document">("subject");
  const [subjectId, setSubjectId] = useState<string>(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [documentId, setDocumentId] = useState<string>(state.documents[0]?.id || "");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [count, setCount] = useState<number>(5);
  const [generating, setGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;
    if (source === "document" && !documentId) {
      setErrorMsg(s.quiz.noDocsHint);
      return;
    }
    setErrorMsg("");
    setGenerating(true);
    const res = await generateQuiz({
      source,
      subjectId: source === "subject" ? subjectId : undefined,
      documentId: source === "document" ? documentId : undefined,
      difficulty,
      count,
    });
    setGenerating(false);
    if (res?.examId) {
      navigate(`/mock-exams/take/${res.examId}`);
    } else {
      setErrorMsg(
        isFr
          ? "La génération a échoué. Vérifiez vos crédits ou le document choisi."
          : "Quiz generation failed. Please verify your credits or selected document."
      );
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader title={s.quiz.title} subtitle={s.quiz.subtitle} onBack={goBack} />

      <MindoraCard className="space-y-5 p-5 sm:p-6">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-[#0A0E1A]">
          <button
            type="button"
            onClick={() => {
              setSource("subject");
              setErrorMsg("");
            }}
            className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-bold transition ${
              source === "subject"
                ? "bg-white text-indigo-600 shadow-xs dark:bg-[#1E2433] dark:text-[#818CF8]"
                : "text-slate-600 dark:text-[#94A3B8]"
            }`}
          >
            {s.quiz.tabSubject}
          </button>
          <button
            type="button"
            onClick={() => {
              setSource("document");
              setErrorMsg("");
            }}
            className={`min-h-[40px] rounded-lg px-3 py-2 text-xs font-bold transition ${
              source === "document"
                ? "bg-white text-indigo-600 shadow-xs dark:bg-[#1E2433] dark:text-[#818CF8]"
                : "text-slate-600 dark:text-[#94A3B8]"
            }`}
          >
            {s.quiz.tabDocument}
          </button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-5">
          {source === "subject" ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {s.quiz.selectSubject}
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              >
                {state.settings.mergedSubjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {subj}
                  </option>
                ))}
              </select>
            </div>
          ) : state.documents.length === 0 ? (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <p>{s.quiz.noDocsHint}</p>
              <button
                type="button"
                onClick={() => navigate("/documents")}
                className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <FolderUp className="h-3.5 w-3.5" />
                <span>{s.quiz.openDocs}</span>
              </button>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {s.quiz.selectDocument}
              </label>
              <select
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              >
                {state.documents.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title} ({doc.subject})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {s.quiz.difficulty}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "easy", label: s.quiz.easy },
                  { id: "medium", label: s.quiz.medium },
                  { id: "hard", label: s.quiz.hard },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDifficulty(opt.id)}
                  className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    difficulty === opt.id
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                      : "border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {s.quiz.questionCount}
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[3, 5, 8, 10].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setCount(num)}
                  className={`min-h-[42px] rounded-xl border font-mono text-xs font-bold tabular-nums transition ${
                    count === num
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                      : "border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={generating || (source === "document" && !documentId)}
            className="btn-interactive inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{s.quiz.generatingBtn}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>{s.quiz.generateBtn}</span>
              </>
            )}
          </button>
        </form>
      </MindoraCard>
    </div>
  );
};

