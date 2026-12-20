import React, { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Award,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FolderUp,
  Globe,
  GraduationCap,
  Heart,
  Layers,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Share2,
  Sparkles,
  Swords,
  Target,
  Trash2,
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
  PaginationBar,
  PullToRefresh,
} from "../components/MindoraComponents";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { PdfCanvasViewer } from "../components/PdfCanvasViewer";
import { ShareResourceModal } from "../components/ShareResourceModal";
import { CardListSkeleton } from "../components/Skeletons";
import { buildSampleExamPdfBytes, readOfflinePdfBytes } from "../utils/offlineStore";
import { formatStorageBytes } from "../utils/storageManager";
import { triggerConfetti } from "../utils/feedback";
import { trackEvent } from "../utils/analytics";

export const LearnHubView: React.FC = () => {
  const { state, navigate, totalDueFlashcards, refreshWorkspace } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | "exams" | "practice" | "community">("all");

  const pendingMistakesCount = state.mistakes.filter((m) => m.status === "pending").length;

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
      path: "/mistakes",
      category: "practice" as const,
      icon: Target,
      title: isFr ? "Carnet d'erreurs" : "Mistake Notebook",
      desc: isFr
        ? "Rejouez automatiquement vos questions ratées aux quiz et examens blancs"
        : "Replay questions missed in quizzes and mock exams until mastered",
      meta: `${pendingMistakesCount}`,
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
    <PullToRefresh onRefresh={refreshWorkspace} className="space-y-6">
      <PageHeader title={s.learn.title} subtitle={s.learn.subtitle} />

      {/* Search + Interactive Filter Chips */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={s.learn.searchPlaceholder}
            aria-label={s.learn.searchPlaceholder}
            className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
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
                className={`btn-interactive min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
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
            className="btn-interactive min-h-[44px] shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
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
    </PullToRefresh>
  );
};

type PastPaperExamFilter = "ALL" | "GCE" | "Bac" | "WAEC" | "OTHER";
type PastPaperSortBy = "relevance" | "year_desc" | "year_asc" | "subject_asc";

function resolvePaperExamBoard(
  paper: PastPaper
): "GCE" | "Bac" | "WAEC" | "BEPC" | "BTS" | "HND" | "Other" {
  if (paper.examBoard) return paper.examBoard;
  const hay = `${paper.title} ${paper.level} ${paper.country}`.toLowerCase();
  if (hay.includes("waec") || hay.includes("wassce") || hay.includes("ss3")) return "WAEC";
  if (
    hay.includes("gce") ||
    hay.includes("upper sixth") ||
    hay.includes("lower sixth") ||
    hay.includes("a-level") ||
    hay.includes("o-level")
  ) {
    return "GCE";
  }
  if (hay.includes("bac")) return "Bac";
  if (hay.includes("bepc")) return "BEPC";
  if (hay.includes("bts")) return "BTS";
  if (hay.includes("hnd")) return "HND";
  return "Other";
}

function scorePaperRelevance(paper: PastPaper, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;
  const board = resolvePaperExamBoard(paper).toLowerCase();
  const title = paper.title.toLowerCase();
  const subject = paper.subject.toLowerCase();
  const year = String(paper.year);
  const summary = paper.summary.toLowerCase();
  const meta = `${paper.level} ${paper.country} ${paper.session}`.toLowerCase();
  const questions = paper.sampleQuestions.join(" ").toLowerCase();

  let score = 0;
  if (subject === q || board === q || year === q) score += 10;
  if (title.includes(q)) score += 6;
  if (subject.includes(q)) score += 5;
  if (board.includes(q) || year.includes(q)) score += 4;
  if (summary.includes(q) || meta.includes(q)) score += 2;
  if (questions.includes(q)) score += 1;
  return score;
}

export const PastPapersView: React.FC = () => {
  const {
    state,
    goBack,
    downloadTasks,
    startOfflineDownload,
    pauseOfflineDownload,
    cancelOfflineDownload,
    resumeOfflineDownload,
    removeOfflineDownload,
    offlinePapersIndex,
    favorites,
    toggleFavorite,
    refreshWorkspace,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [examFilter, setExamFilter] = useState<PastPaperExamFilter>("ALL");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [yearFilter, setYearFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<PastPaperSortBy>("relevance");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [previewPaper, setPreviewPaper] = useState<PastPaper | null>(null);
  const [sharePaper, setSharePaper] = useState<PastPaper | null>(null);
  const [showMarkScheme, setShowMarkScheme] = useState(false);
  const [previewMode, setPreviewMode] = useState<"questions" | "pdf">("questions");
  const [offlinePdfBytes, setOfflinePdfBytes] = useState<Uint8Array | null>(null);

  const buildPaperDownloadOptions = (paper: PastPaper) => ({
    id: paper.id,
    kind: "past_paper" as const,
    title: paper.title,
    fileName: `${paper.subject}_${paper.year}_${paper.id}`,
    url: `/api/past-papers/${paper.id}/pdf`,
    expectedMimeType: "application/pdf",
    fallbackText: {
      title: paper.title,
      subject: paper.subject,
      year: paper.year,
      lines: [
        `${paper.country} · ${paper.session} · ${paper.level}`,
        paper.summary,
        "",
        "Questions:",
        ...(paper.sampleQuestions || []),
        ...(paper.hasMarkScheme && paper.markSchemeHighlights?.length
          ? ["", "Mark Scheme / Corrigé:", ...paper.markSchemeHighlights]
          : []),
      ],
    },
  });

  const PAPERS_PAGE_SIZE = 12;

  React.useEffect(() => {
    setPage(1);
  }, [examFilter, subjectFilter, yearFilter, sortBy, onlyFavorites, query]);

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
    () => [
      "ALL",
      ...Array.from(new Set(state.pastPapers.map((p) => p.subject))).sort((a, b) =>
        a.localeCompare(b)
      ),
    ],
    [state.pastPapers]
  );

  const years = useMemo(
    () => [
      "ALL",
      ...Array.from(new Set(state.pastPapers.map((p) => String(p.year)))).sort((a, b) =>
        b.localeCompare(a)
      ),
    ],
    [state.pastPapers]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.pastPapers.filter((p) => {
      const board = resolvePaperExamBoard(p);
      const matchExam =
        examFilter === "ALL" ||
        (examFilter === "OTHER"
          ? board !== "GCE" && board !== "Bac" && board !== "WAEC"
          : board === examFilter);
      const matchSubject = subjectFilter === "ALL" || p.subject === subjectFilter;
      const matchYear = yearFilter === "ALL" || String(p.year) === yearFilter;
      const matchFav = !onlyFavorites || favorites.includes(p.id);
      const matchQ =
        !q ||
        `${p.title} ${p.subject} ${p.year} ${p.level} ${board} ${p.country} ${p.session} ${p.summary} ${p.sampleQuestions.join(" ")}`
          .toLowerCase()
          .includes(q);
      return matchExam && matchSubject && matchYear && matchFav && matchQ;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "year_desc") {
        return b.year - a.year || a.subject.localeCompare(b.subject);
      }
      if (sortBy === "year_asc") {
        return a.year - b.year || a.subject.localeCompare(b.subject);
      }
      if (sortBy === "subject_asc") {
        return a.subject.localeCompare(b.subject) || b.year - a.year;
      }
      // Relevance: query match score first, then newest year
      if (q) {
        const diff = scorePaperRelevance(b, q) - scorePaperRelevance(a, q);
        if (diff !== 0) return diff;
      }
      return b.year - a.year || a.title.localeCompare(b.title);
    });
  }, [examFilter, favorites, onlyFavorites, query, sortBy, state.pastPapers, subjectFilter, yearFilter]);

  const favPaperCount = state.pastPapers.filter((p) => favorites.includes(p.id)).length;
  const hasActiveFilters =
    Boolean(query.trim()) ||
    examFilter !== "ALL" ||
    subjectFilter !== "ALL" ||
    yearFilter !== "ALL" ||
    onlyFavorites;

  const resetFilters = () => {
    setQuery("");
    setExamFilter("ALL");
    setSubjectFilter("ALL");
    setYearFilter("ALL");
    setOnlyFavorites(false);
    setSortBy("relevance");
  };

  const examSegmentedOptions: Array<{ id: PastPaperExamFilter; label: string }> = [
    { id: "ALL", label: isFr ? "Tous" : "All" },
    { id: "GCE", label: "GCE" },
    { id: "Bac", label: "Bac" },
    { id: "WAEC", label: "WAEC" },
    { id: "OTHER", label: isFr ? "BEPC / BTS / HND" : "BEPC / BTS / HND" },
  ];

  const paginatedPapers = filtered.slice(
    (page - 1) * PAPERS_PAGE_SIZE,
    page * PAPERS_PAGE_SIZE
  );

  const sortOptions: Array<{ value: PastPaperSortBy; label: string }> = [
    { value: "relevance", label: isFr ? "Pertinence" : "Relevance" },
    { value: "year_desc", label: isFr ? "Année (plus récente)" : "Year (newest)" },
    { value: "year_asc", label: isFr ? "Année (plus ancienne)" : "Year (oldest)" },
    { value: "subject_asc", label: isFr ? "Matière (A–Z)" : "Subject (A–Z)" },
  ];

  return (
    <PullToRefresh
      onRefresh={refreshWorkspace}
      className="space-y-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
    >
      <PageHeader
        title={s.learn.pastPapers}
        subtitle={
          isFr
            ? "Recherchez par matière, année ou examen (GCE, Bac, WAEC), triez et enregistrez vos sujets hors-ligne."
            : "Search by subject, year, or exam board (GCE, Bac, WAEC), sort, and save papers for offline study."
        }
        onBack={goBack}
      />

      {/* Search + Segmented Exam Board + BottomSheet Pickers */}
      <div className="space-y-3">
        <div className="relative min-w-0">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isFr
                ? "Rechercher par matière, année (2024), GCE, Bac, WAEC..."
                : "Search subject, year (2024), GCE, Bac, WAEC..."
            }
            aria-label={s.common.search}
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
          />
          {query.trim().length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={isFr ? "Effacer la recherche" : "Clear search"}
              className="absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:bg-[#1E2433]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Segmented Exam Board Filter */}
        <div className="flex flex-wrap gap-2" role="group" aria-label={isFr ? "Filtrer par examen" : "Filter by exam"}>
          {examSegmentedOptions.map((opt) => {
            const active = examFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setExamFilter(opt.id)}
                className={`btn-interactive min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* BottomSheetPickers (Subject / Year / Sort) + Favorites Toggle */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <BottomSheetPicker
            value={subjectFilter}
            sheetTitle={isFr ? "Filtrer par matière" : "Filter by subject"}
            sheetSubtitle={
              isFr
                ? "Choisissez une matière ou affichez toutes les annales."
                : "Choose a subject or show all past papers."
            }
            searchable={subjects.length > 6}
            searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
            icon={<BookOpen className="h-4 w-4" />}
            options={subjects.map((sub) => ({
              value: sub,
              label: sub === "ALL" ? (isFr ? "Toutes matières" : "All subjects") : sub,
            }))}
            onSelect={setSubjectFilter}
            buttonClassName="!mt-0 min-h-[48px]"
          />

          <BottomSheetPicker
            value={yearFilter}
            sheetTitle={isFr ? "Filtrer par année" : "Filter by year"}
            icon={<Calendar className="h-4 w-4" />}
            options={years.map((yr) => ({
              value: yr,
              label: yr === "ALL" ? (isFr ? "Toutes années" : "All years") : yr,
            }))}
            onSelect={setYearFilter}
            buttonClassName="!mt-0 min-h-[48px]"
          />

          <BottomSheetPicker
            value={sortBy}
            sheetTitle={isFr ? "Trier les annales" : "Sort past papers"}
            icon={<ArrowUpDown className="h-4 w-4" />}
            options={sortOptions}
            onSelect={(val) => setSortBy(val as PastPaperSortBy)}
            buttonClassName="!mt-0 min-h-[48px]"
          />

          <button
            type="button"
            aria-pressed={onlyFavorites}
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`btn-interactive inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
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

        {/* Result counter & quick reset */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#94A3B8]">
          <span className="font-mono tabular-nums">
            {filtered.length}{" "}
            {isFr
              ? filtered.length <= 1
                ? "annale affichée"
                : "annales affichées"
              : filtered.length === 1
                ? "paper shown"
                : "papers shown"}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 py-1 font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-[#818CF8] dark:hover:bg-[#1E2433]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isFr ? "Réinitialiser les filtres" : "Reset filters"}</span>
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          illustration="past_papers"
          title={
            isFr
              ? "Aucune annale trouvée — modifie tes filtres"
              : "No past papers found — adjust your filters"
          }
          description={
            onlyFavorites
              ? isFr
                ? "Aucune annale favorite ne correspond à cette recherche. Touchez le cœur sur un sujet ou réinitialisez les filtres."
                : "No favorite past paper matches these criteria. Tap the heart on a paper or clear your filters."
              : isFr
                ? "Essayez une autre matière, année ou examen (GCE, Bac, WAEC) ou effacez vos filtres."
                : "Try another subject, year, or exam board (GCE, Bac, WAEC) or reset all filters."
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="btn-interactive inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{isFr ? "Réinitialiser les filtres" : "Reset filters"}</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
          {paginatedPapers.map((paper) => {
            const isFav = favorites.includes(paper.id);
            const board = resolvePaperExamBoard(paper);
            const offlineEntry = offlinePapersIndex[paper.id];
            const isSaved = Boolean(offlineEntry) || Boolean(paper.isDownloaded);
            const task = downloadTasks[paper.id];
            const isDownloading = task?.status === "downloading";
            const isPausedOrError = task?.status === "paused" || task?.status === "error";
            return (
            <MindoraCard key={paper.id} className="flex flex-col justify-between gap-4 p-4 sm:p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                    {board} · {paper.subject} · {paper.year} · {paper.country}
                  </p>
                  <button
                    type="button"
                    aria-label={isFr ? "Ajouter aux favoris" : "Toggle favorite"}
                    aria-pressed={isFav}
                    onClick={() => toggleFavorite(paper.id)}
                    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${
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

              {(isDownloading || isPausedOrError) && task && (
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs dark:border-[#2D3748] dark:bg-[#0A0E1A]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700 dark:text-[#E2E8F0]">
                      {isDownloading
                        ? isFr
                          ? "Téléchargement..."
                          : "Downloading..."
                        : task.status === "paused"
                          ? isFr
                            ? "En pause"
                            : "Paused"
                          : isFr
                            ? "Erreur"
                            : "Error"}
                    </span>
                    <span className="font-mono font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                      {task.progressPercent}% · {formatStorageBytes(task.receivedBytes, isFr)}
                      {task.totalBytes ? ` / ${formatStorageBytes(task.totalBytes, isFr)}` : ""}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${
                        task.status === "error"
                          ? "bg-rose-500"
                          : task.status === "paused"
                            ? "bg-amber-500"
                            : "bg-indigo-600 dark:bg-[#818CF8]"
                      }`}
                      style={{ width: `${Math.max(4, task.progressPercent)}%` }}
                    />
                  </div>
                  {task.error && (
                    <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                      {task.error}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {paper.durationMinutes} min ·{" "}
                  {paper.hasMarkScheme ? (isFr ? "Corrigé inclus" : "Mark scheme") : ""}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSharePaper(paper)}
                    aria-label={isFr ? "Partager" : "Share"}
                    title={isFr ? "Partager à un ami ou groupe" : "Share with friend or group"}
                    className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#1E2433]"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>

                  {isDownloading ? (
                    <>
                      <button
                        type="button"
                        onClick={() => pauseOfflineDownload(paper.id)}
                        className="btn-interactive inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        <span>{isFr ? "Pause" : "Pause"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelOfflineDownload(paper.id)}
                        aria-label={isFr ? "Annuler" : "Cancel"}
                        className="btn-interactive inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{isFr ? "Annuler" : "Cancel"}</span>
                      </button>
                    </>
                  ) : isPausedOrError ? (
                    <>
                      <button
                        type="button"
                        onClick={() => resumeOfflineDownload(buildPaperDownloadOptions(paper))}
                        className="btn-interactive inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{isFr ? "Reprendre" : "Resume"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelOfflineDownload(paper.id)}
                        aria-label={isFr ? "Annuler" : "Cancel"}
                        className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </>
                  ) : isSaved ? (
                    <button
                      type="button"
                      onClick={() => removeOfflineDownload(paper.id)}
                      title={isFr ? "Supprimer la copie hors-ligne" : "Remove offline copy"}
                      className="btn-interactive inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {isFr ? "Hors ligne" : "Saved"}
                        {offlineEntry ? ` (${formatStorageBytes(offlineEntry.sizeBytes, isFr)})` : ""}
                      </span>
                      <Trash2 className="ml-0.5 h-3 w-3 opacity-70" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startOfflineDownload(buildPaperDownloadOptions(paper))}
                      className="btn-interactive inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>{isFr ? "Télécharger" : "Offline"}</span>
                    </button>
                  )}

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
                    className="btn-interactive inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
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
          <PaginationBar
            page={page}
            pageSize={PAPERS_PAGE_SIZE}
            totalItems={filtered.length}
            onPageChange={setPage}
          />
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
          <div className="flex max-h-[82dvh] flex-col">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-[#2D3748]">
              <div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                  {resolvePaperExamBoard(previewPaper)} · {previewPaper.subject} · {previewPaper.session}{" "}
                  {previewPaper.year} · {previewPaper.durationMinutes} min
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {previewPaper.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setPreviewPaper(null)}
                className="btn-interactive inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 py-2.5 dark:border-[#2D3748]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewMode("questions")}
                  className={`btn-interactive min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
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
                  className={`btn-interactive min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    previewMode === "pdf"
                      ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                      : "bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]"
                  }`}
                >
                  {isFr ? "Lecteur PDF hors-ligne" : "Offline PDF Viewer"}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSharePaper(previewPaper)}
                  className="btn-interactive inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{isFr ? "Partager" : "Share"}</span>
                </button>
                {!(previewPaper.isDownloaded || offlinePapersIndex[previewPaper.id]) && (
                  <button
                    type="button"
                    onClick={() => startOfflineDownload(buildPaperDownloadOptions(previewPaper))}
                    className="btn-interactive inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-[#818CF8]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isFr ? "Télécharger PDF" : "Download PDF"}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto pt-4 text-sm">
              {previewMode === "pdf" ? (
                <PdfCanvasViewer
                  data={offlinePdfBytes}
                  title={`${previewPaper.subject} ${previewPaper.year}`}
                  heightClass="h-[52dvh]"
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

      {sharePaper && (
        <ShareResourceModal
          open={Boolean(sharePaper)}
          onClose={() => setSharePaper(null)}
          resourceType="past_paper"
          resourceId={sharePaper.id}
          resourceTitle={sharePaper.title}
          resourceSubtitle={`${sharePaper.subject} · ${sharePaper.year} · ${sharePaper.country}`}
        />
      )}
    </PullToRefresh>
  );
};

export const DocumentsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    favorites,
    toggleFavorite,
    offlinePapersIndex,
    downloadTasks,
    startOfflineDownload,
    pauseOfflineDownload,
    cancelOfflineDownload,
    resumeOfflineDownload,
    removeOfflineDownload,
    refreshWorkspace,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [page, setPage] = useState(1);
  const [shareDoc, setShareDoc] = useState<DocumentRecord | null>(null);
  const DOCS_PAGE_SIZE = 12;

  const buildDocDownloadOptions = (doc: DocumentRecord) => ({
    id: doc.id,
    kind: "document" as const,
    title: doc.title,
    fileName: `${doc.title}_${doc.id}`,
    url: doc.fileUrl || undefined,
    expectedMimeType: doc.mimeType || "application/pdf",
    fallbackText: {
      title: doc.title,
      subject: doc.subject,
      year: doc.year || new Date().getFullYear(),
      lines: [
        `${doc.subject} · ${doc.level} · ${doc.country}`,
        doc.description || "",
        "",
        doc.excerpt || "",
      ],
    },
  });

  React.useEffect(() => {
    setPage(1);
  }, [onlyFavorites]);

  const favDocCount = state.documents.filter((d) => favorites.includes(d.id)).length;
  const visibleDocs = state.documents.filter((d) => !onlyFavorites || favorites.includes(d.id));
  const paginatedDocs = visibleDocs.slice((page - 1) * DOCS_PAGE_SIZE, page * DOCS_PAGE_SIZE);

  return (
    <PullToRefresh onRefresh={refreshWorkspace} className="space-y-6">
      <PageHeader
        title={s.learn.documents}
        subtitle={
          isFr
            ? "Vos cours et fiches indexés : téléchargez hors-ligne, ouvrez dans le lecteur PDF ou partagez avec vos amis et groupes."
            : s.learn.documentsDesc
        }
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
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
          {paginatedDocs.map((doc) => {
            const isFav = favorites.includes(doc.id);
            const offlineEntry = offlinePapersIndex[doc.id];
            const dlTask = downloadTasks[doc.id];
            const isDownloading = dlTask?.status === "downloading";
            const isPausedOrErr = dlTask?.status === "paused" || dlTask?.status === "error";
            return (
              <MindoraCard
                key={doc.id}
                onClick={() => navigate(`/contribute/${doc.id}`)}
                className="flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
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
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl transition ${
                          isFav
                            ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
                            : "text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:text-[#94A3B8] dark:hover:bg-[#1E2433]"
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
                </div>

                {(isDownloading || isPausedOrErr) && dlTask && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="space-y-1 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-xs dark:border-[#2D3748] dark:bg-[#0A0E1A]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold">
                        {isDownloading
                          ? isFr
                            ? "Téléchargement..."
                            : "Downloading..."
                          : dlTask.status === "paused"
                            ? isFr
                              ? "En pause"
                              : "Paused"
                            : dlTask.error || (isFr ? "Erreur" : "Error")}
                      </span>
                      <span className="font-mono font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                        {dlTask.progressPercent}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all duration-150 dark:bg-[#818CF8]"
                        style={{ width: `${Math.max(4, dlTask.progressPercent)}%` }}
                      />
                    </div>
                  </div>
                )}

                <div
                  onClick={(e) => e.stopPropagation()}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800"
                >
                  <p className="text-[11px] text-slate-400">
                    {doc.level} · {doc.country} · {doc.uploadedAt}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {doc.status !== "REJECTED" && (
                      <button
                        type="button"
                        onClick={() => setShareDoc(doc)}
                        aria-label={isFr ? "Partager le document" : "Share document"}
                        title={isFr ? "Partager à un ami ou groupe" : "Share with friend or group"}
                        className="btn-interactive inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-[#1E2433]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {isDownloading ? (
                      <>
                        <button
                          type="button"
                          onClick={() => pauseOfflineDownload(doc.id)}
                          className="btn-interactive inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                        >
                          <Pause className="h-3 w-3" />
                          <span>{isFr ? "Pause" : "Pause"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelOfflineDownload(doc.id)}
                          aria-label={isFr ? "Annuler" : "Cancel"}
                          className="btn-interactive inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : isPausedOrErr ? (
                      <button
                        type="button"
                        onClick={() => resumeOfflineDownload(buildDocDownloadOptions(doc))}
                        className="btn-interactive inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-[#818CF8]"
                      >
                        <Play className="h-3 w-3" />
                        <span>{isFr ? "Reprendre" : "Resume"}</span>
                      </button>
                    ) : offlineEntry ? (
                      <button
                        type="button"
                        onClick={() => removeOfflineDownload(doc.id)}
                        className="btn-interactive inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{formatStorageBytes(offlineEntry.sizeBytes, isFr)}</span>
                        <Trash2 className="h-3 w-3 opacity-70" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startOfflineDownload(buildDocDownloadOptions(doc))}
                        className="btn-interactive inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>{isFr ? "Hors ligne" : "Offline"}</span>
                      </button>
                    )}
                  </div>
                </div>
              </MindoraCard>
            );
          })}
          </div>
          <PaginationBar
            page={page}
            pageSize={DOCS_PAGE_SIZE}
            totalItems={visibleDocs.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {shareDoc && (
        <ShareResourceModal
          open={Boolean(shareDoc)}
          onClose={() => setShareDoc(null)}
          resourceType="document"
          resourceId={shareDoc.id}
          resourceTitle={shareDoc.title}
          resourceSubtitle={`${shareDoc.subject} · ${shareDoc.fileType} · ${shareDoc.fileSizeKb} KB`}
        />
      )}
    </PullToRefresh>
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
  const [uploadProgress, setUploadProgress] = useState<number>(0);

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
    setUploadProgress(5);
    const created = await uploadContribution(fd, (pct) => setUploadProgress(pct));
    setSubmitting(false);
    setUploadProgress(0);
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

  const statusLabel = (status: string) => {
    if (status === "PENDING") {
      return (
        <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
          ● {s.contribute.pending}
        </span>
      );
    }
    if (status === "REJECTED") {
      return (
        <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
          ● {s.contribute.rejected}
        </span>
      );
    }
    return (
      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
        ● {status === "APPROVED" ? s.contribute.approved : s.contribute.indexed}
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
            className="btn-interactive inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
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
                  <div className="flex flex-wrap items-center gap-2">
                    {statusLabel(doc.status)}
                    <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      · {doc.subject} · {doc.fileType} · {doc.fileSizeKb} KB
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
        <div className="max-h-[82dvh] overflow-y-auto pr-1">
          <div className="flex items-center justify-between">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {s.contribute.uploadButton}
              </h3>
              <span className="font-mono text-xs font-bold text-amber-700 tabular-nums dark:text-[#FBBF24]">
                · +{estimatedCredits} {s.common.credits}
              </span>
            </div>
            <button
              type="button"
              aria-label={isFr ? "Fermer" : "Close"}
              onClick={() => setShowModal(false)}
              className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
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
                  enterKeyHint="next"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Chimie Organique — Synthèse Terminale C"
                  className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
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
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <BottomSheetPicker
                  label={isFr ? "Matière" : "Subject"}
                  sheetTitle={isFr ? "Choisir la matière" : "Choose Subject"}
                  searchable={state.settings.mergedSubjects.length > 6}
                  searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
                  icon={<BookOpen className="h-4 w-4" />}
                  value={subject}
                  options={state.settings.mergedSubjects.map((sub) => ({
                    value: sub,
                    label: sub,
                  }))}
                  onSelect={setSubject}
                />
                <BottomSheetPicker
                  label={isFr ? "Pays" : "Country"}
                  sheetTitle={isFr ? "Choisir le pays" : "Choose Country"}
                  searchable
                  searchPlaceholder={isFr ? "Rechercher un pays..." : "Search country..."}
                  icon={<Globe className="h-4 w-4" />}
                  value={country}
                  options={state.settings.countries.map((c) => ({
                    value: c.name,
                    label: c.name,
                    subtitle: c.code,
                  }))}
                  onSelect={setCountry}
                />
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isFr ? "Niveau" : "Level"}
                  </label>
                  <input
                    type="text"
                    enterKeyHint="next"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Tags
                </label>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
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
                    enterKeyHint="done"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag(tagInput);
                      }
                    }}
                    placeholder={isFr ? "Ajouter un tag + Entrée" : "Add tag + Enter"}
                    className="min-h-[44px] min-w-0 w-full flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white sm:min-w-[140px]"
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
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>

              {submitting && (
                <div className="space-y-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs dark:border-indigo-900/50 dark:bg-indigo-950/30">
                  <div className="flex items-center justify-between font-semibold text-indigo-700 dark:text-indigo-300">
                    <span>{isFr ? "Envoi du document..." : "Uploading document..."}</span>
                    <span className="font-mono tabular-nums">{uploadProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-150 dark:bg-indigo-400"
                      style={{ width: `${Math.max(5, uploadProgress)}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-interactive min-h-[48px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
                >
                  {s.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !selectedFile}
                  className="btn-interactive min-h-[48px] rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  {submitting
                    ? `${uploadProgress}%`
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
  const {
    state,
    goBack,
    navigate,
    fetchContributionDetail,
    offlinePapersIndex,
    startOfflineDownload,
    removeOfflineDownload,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);

  React.useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const found = await fetchContributionDetail(docId);
      if (active) {
        setDoc(found || state.documents.find((d) => d.id === docId) || null);
        setLoading(false);
        if (found && celebrate) {
          triggerConfetti();
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [celebrate, docId, fetchContributionDetail, state.documents]);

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
  const savedOffline = offlinePapersIndex[doc.id];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={doc.title}
        subtitle={`${doc.subject} · ${doc.level} · ${doc.fileType} · ${doc.fileSizeKb} KB`}
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {doc.status !== "REJECTED" && (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>{isFr ? "Partager" : "Share"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                savedOffline
                  ? removeOfflineDownload(doc.id)
                  : startOfflineDownload({
                      id: doc.id,
                      kind: "document",
                      title: doc.title,
                      fileName: `${doc.title}_${doc.id}`,
                      url: doc.fileUrl || undefined,
                      expectedMimeType: doc.mimeType || "application/pdf",
                      fallbackText: {
                        title: doc.title,
                        subject: doc.subject,
                        year: doc.year || new Date().getFullYear(),
                        lines: [doc.description || "", doc.excerpt || ""],
                      },
                    })
              }
              className={`btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                savedOffline
                  ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-[#818CF8]"
              }`}
            >
              {savedOffline ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
              <span>
                {savedOffline
                  ? `${isFr ? "Hors ligne" : "Offline"} (${formatStorageBytes(savedOffline.sizeBytes, isFr)})`
                  : isFr
                    ? "Enregistrer hors-ligne"
                    : "Save Offline"}
              </span>
            </button>
          </div>
        }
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
            className="btn-interactive min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            {s.contribute.fixResubmit}
          </button>
        </MindoraCard>
      )}

      <MindoraCard className="space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`text-xs font-bold ${
              doc.status === "PENDING"
                ? "text-amber-700 dark:text-amber-300"
                : doc.status === "REJECTED"
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-700 dark:text-emerald-300"
            }`}
          >
            ● {doc.status}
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

      <ShareResourceModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        resourceType="document"
        resourceId={doc.id}
        resourceTitle={doc.title}
        resourceSubtitle={`${doc.subject} · ${doc.fileType} · ${doc.fileSizeKb} KB`}
      />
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

      <MindoraCard className="space-y-5 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 dark:bg-[#0A0E1A]">
          <button
            type="button"
            onClick={() => {
              setSource("subject");
              setErrorMsg("");
            }}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold transition ${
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
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-bold transition ${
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
            <BottomSheetPicker
              label={s.quiz.selectSubject}
              sheetTitle={s.quiz.selectSubject}
              searchable={state.settings.mergedSubjects.length > 6}
              searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
              icon={<BookOpen className="h-4 w-4" />}
              value={subjectId}
              options={state.settings.mergedSubjects.map((subj) => ({
                value: subj,
                label: subj,
              }))}
              onSelect={setSubjectId}
            />
          ) : state.documents.length === 0 ? (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <p>{s.quiz.noDocsHint}</p>
              <button
                type="button"
                onClick={() => navigate("/documents")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <FolderUp className="h-3.5 w-3.5" />
                <span>{s.quiz.openDocs}</span>
              </button>
            </div>
          ) : (
            <BottomSheetPicker
              label={s.quiz.selectDocument}
              sheetTitle={s.quiz.selectDocument}
              searchable={state.documents.length > 5}
              searchPlaceholder={isFr ? "Rechercher un document..." : "Search document..."}
              icon={<FileText className="h-4 w-4" />}
              value={documentId}
              options={state.documents.map((doc) => ({
                value: doc.id,
                label: doc.title,
                subtitle: `${doc.subject} · ${doc.fileType}`,
              }))}
              onSelect={setDocumentId}
            />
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
                  className={`btn-interactive min-h-[44px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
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
                  className={`btn-interactive min-h-[44px] rounded-xl border font-mono text-xs font-bold tabular-nums transition ${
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
            className="btn-interactive inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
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

