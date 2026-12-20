import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  Calendar,
  CheckCircle2,
  Coins,
  CreditCard,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Swords,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AdminBattleSummary,
  AdminUserSummary,
  AppLanguage,
  ExamQuestion,
  OfficialFlashcardDeck,
  OfficialMockExam,
  PastPaper,
  PaymentTransaction,
  QuestionType,
  QuotaConfig,
  SubscriptionPlan,
  hasAdminPermission,
  isAdminRole,
} from "../types/mindora";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { DatePickerSheet } from "../components/PlannerCalendarWidgets";
import {
  EmptyState,
  MindoraCard,
  PageHeader,
} from "../components/MindoraComponents";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { CardListSkeleton } from "../components/Skeletons";

const AdminAccessDeniedCard: React.FC<{
  onBack: () => void;
  onHome: () => void;
  isFr: boolean;
}> = ({ onBack, onHome, isFr }) => (
  <div className="mx-auto max-w-5xl space-y-6">
    <PageHeader title={isFr ? "Accès restreint" : "Admin Access Required"} onBack={onBack} />
    <EmptyState
      illustration="learn"
      title={isFr ? "Réservé aux administrateurs" : "Administrators Only"}
      description={
        isFr
          ? "Seuls les comptes administrateurs peuvent accéder à ce module."
          : "Only administrator accounts can access this management module."
      }
      action={
        <button
          type="button"
          onClick={onHome}
          className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          {isFr ? "Retour à l'accueil" : "Back to Home"}
        </button>
      }
    />
  </div>
);

const GuidingBanner: React.FC<{
  where: string;
  what: string;
  how: string;
  isFr: boolean;
}> = ({ where, what, how, isFr }) => (
  <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/25">
    <div className="grid gap-2 sm:grid-cols-3">
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Où suis-je ?" : "Where am I?"}
        </span>
        <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">{where}</p>
      </div>
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Que faire ici ?" : "What can I do?"}
        </span>
        <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">{what}</p>
      </div>
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Comment ?" : "How?"}
        </span>
        <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">{how}</p>
      </div>
    </div>
  </div>
);

/* ============================================================================
 * 1. ADMIN OFFICIAL CONTENT VIEW (/admin/content)
 *    Flashcards Officiels · Examens Blancs Officiels · Annales Officielles
 * ==========================================================================*/
interface DraftCard {
  id?: string;
  front: string;
  back: string;
  hint?: string;
}

interface DraftQuestion {
  id?: string;
  prompt: string;
  options: [string, string, string, string];
  correctAnswer: string;
  topic: string;
  explanation: string;
  marks: number;
}

export const AdminOfficialContentView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    showToast,
    adminFetchOfficialDecks,
    adminCreateOfficialDeck,
    adminUpdateOfficialDeck,
    adminDeleteOfficialDeck,
    adminFetchOfficialMockExams,
    adminCreateOfficialMockExam,
    adminUpdateOfficialMockExam,
    adminDeleteOfficialMockExam,
    adminFetchOfficialPastPapers,
    adminCreateOfficialPastPaper,
    adminUpdateOfficialPastPaper,
    adminDeleteOfficialPastPaper,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "content.manage");

  const [tab, setTab] = useState<"flashcards" | "mock_exams" | "past_papers">("flashcards");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [decks, setDecks] = useState<OfficialFlashcardDeck[]>([]);
  const [exams, setExams] = useState<OfficialMockExam[]>([]);
  const [papers, setPapers] = useState<PastPaper[]>([]);

  // Deck Modal State
  const [deckModalOpen, setDeckModalOpen] = useState(false);
  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);
  const [deckTitle, setDeckTitle] = useState("");
  const [deckSubject, setDeckSubject] = useState("Mathematics");
  const [deckLevel, setDeckLevel] = useState("Upper Sixth");
  const [deckDesc, setDeckDesc] = useState("");
  const [deckPublished, setDeckPublished] = useState(true);
  const [deckCards, setDeckCards] = useState<DraftCard[]>([
    { front: "", back: "", hint: "" },
  ]);
  const [savingDeck, setSavingDeck] = useState(false);

  // Mock Exam Modal State
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [examTitle, setExamTitle] = useState("");
  const [examSubject, setExamSubject] = useState("Mathematics");
  const [examLevel, setExamLevel] = useState("Upper Sixth");
  const [examDifficulty, setExamDifficulty] = useState<"Foundation" | "Standard" | "Challenge">("Standard");
  const [examDuration, setExamDuration] = useState(25);
  const [examPublished, setExamPublished] = useState(true);
  const [examQuestions, setExamQuestions] = useState<DraftQuestion[]>([
    {
      prompt: "",
      options: ["", "", "", ""],
      correctAnswer: "",
      topic: "Core",
      explanation: "",
      marks: 2,
    },
  ]);
  const [savingExam, setSavingExam] = useState(false);

  // Past Paper Modal State
  const [paperModalOpen, setPaperModalOpen] = useState(false);
  const [editingPaperId, setEditingPaperId] = useState<string | null>(null);
  const [paperTitle, setPaperTitle] = useState("");
  const [paperSubject, setPaperSubject] = useState("Mathematics");
  const [paperLevel, setPaperLevel] = useState("Upper Sixth");
  const [paperBoard, setPaperBoard] = useState<NonNullable<PastPaper["examBoard"]>>("GCE");
  const [paperCountry, setPaperCountry] = useState("Cameroon");
  const [paperYear, setPaperYear] = useState(2025);
  const [paperSession, setPaperSession] = useState("June");
  const [paperDuration, setPaperDuration] = useState(120);
  const [paperHasMarkScheme, setPaperHasMarkScheme] = useState(true);
  const [paperSummary, setPaperSummary] = useState("");
  const [paperQuestionsText, setPaperQuestionsText] = useState("");
  const [paperHighlightsText, setPaperHighlightsText] = useState("");
  const [savingPaper, setSavingPaper] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const [d, e, p] = await Promise.all([
      adminFetchOfficialDecks(),
      adminFetchOfficialMockExams(),
      adminFetchOfficialPastPapers(),
    ]);
    setDecks(d);
    setExams(e);
    setPapers(p);
    setLoading(false);
  }, [adminFetchOfficialDecks, adminFetchOfficialMockExams, adminFetchOfficialPastPapers]);

  useEffect(() => {
    if (!isAdmin) return;
    loadAll();
  }, [isAdmin, loadAll]);

  const subjectOptions = useMemo(() => {
    const base = state.settings.mergedSubjects.length
      ? state.settings.mergedSubjects
      : ["Mathematics", "Physics", "Chemistry", "Biology", "Computer Science", "Economics", "English", "Français"];
    return base.map((sub) => ({ value: sub, label: sub }));
  }, [state.settings.mergedSubjects]);

  const levelOptions = useMemo(() => {
    const levels = state.settings.educationLevels.map((lvl) => ({
      value: lvl.name,
      label: isFr ? lvl.nameFr : lvl.name,
      subtitle: lvl.category,
    }));
    if (levels.length > 0) return levels;
    return [
      { value: "Upper Sixth", label: "Upper Sixth" },
      { value: "Lower Sixth", label: "Lower Sixth" },
      { value: "Terminale C", label: "Terminale C" },
      { value: "Terminale D", label: "Terminale D" },
      { value: "Form 5", label: "Form 5" },
      { value: "3ème", label: "3ème" },
    ];
  }, [isFr, state.settings.educationLevels]);

  if (!isAdmin) {
    return <AdminAccessDeniedCard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  const q = search.trim().toLowerCase();
  const filteredDecks = decks.filter(
    (d) =>
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.subject.toLowerCase().includes(q) ||
      d.level.toLowerCase().includes(q)
  );
  const filteredExams = exams.filter(
    (e) =>
      !q ||
      e.title.toLowerCase().includes(q) ||
      e.subject.toLowerCase().includes(q) ||
      e.level.toLowerCase().includes(q)
  );
  const filteredPapers = papers.filter(
    (p) =>
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.subject.toLowerCase().includes(q) ||
      (p.examBoard || "").toLowerCase().includes(q)
  );

  // --- Openers ---
  const openNewDeck = () => {
    setEditingDeckId(null);
    setDeckTitle("");
    setDeckSubject(subjectOptions[0]?.value || "Mathematics");
    setDeckLevel("Upper Sixth");
    setDeckDesc("");
    setDeckPublished(true);
    setDeckCards([{ front: "", back: "", hint: "" }]);
    setDeckModalOpen(true);
  };

  const openEditDeck = (d: OfficialFlashcardDeck) => {
    setEditingDeckId(d.id);
    setDeckTitle(d.title);
    setDeckSubject(d.subject);
    setDeckLevel(d.level || "Upper Sixth");
    setDeckDesc(d.description || "");
    setDeckPublished(d.isPublished);
    setDeckCards(
      d.cards.length > 0
        ? d.cards.map((c) => ({ id: c.id, front: c.front, back: c.back, hint: c.hint || "" }))
        : [{ front: "", back: "", hint: "" }]
    );
    setDeckModalOpen(true);
  };

  const handleSaveDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim() || !deckSubject.trim()) {
      showToast(isFr ? "Titre et matière requis." : "Title and subject are required.", "error");
      return;
    }
    const validCards = deckCards
      .filter((c) => c.front.trim() && c.back.trim())
      .map((c, idx) => ({
        id: c.id || `oc-${idx}-${Date.now()}`,
        deckId: editingDeckId || "new",
        front: c.front.trim(),
        back: c.back.trim(),
        hint: c.hint?.trim() || undefined,
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: 0,
      }));
    setSavingDeck(true);
    const payload: Partial<OfficialFlashcardDeck> = {
      title: deckTitle.trim(),
      subject: deckSubject.trim(),
      level: deckLevel.trim() || "Upper Sixth",
      description: deckDesc.trim(),
      isPublished: deckPublished,
      cards: validCards,
    };
    const res = editingDeckId
      ? await adminUpdateOfficialDeck(editingDeckId, payload)
      : await adminCreateOfficialDeck(payload);
    setSavingDeck(false);
    if (res) {
      setDeckModalOpen(false);
      await loadAll();
    }
  };

  const openNewExam = () => {
    setEditingExamId(null);
    setExamTitle("");
    setExamSubject(subjectOptions[0]?.value || "Mathematics");
    setExamLevel("Upper Sixth");
    setExamDifficulty("Standard");
    setExamDuration(25);
    setExamPublished(true);
    setExamQuestions([
      {
        prompt: "",
        options: ["", "", "", ""],
        correctAnswer: "",
        topic: "Core",
        explanation: "",
        marks: 2,
      },
    ]);
    setExamModalOpen(true);
  };

  const openEditExam = (ex: OfficialMockExam) => {
    setEditingExamId(ex.id);
    setExamTitle(ex.title);
    setExamSubject(ex.subject);
    setExamLevel(ex.level || "Upper Sixth");
    setExamDifficulty(ex.difficulty || "Standard");
    setExamDuration(ex.durationMinutes || 25);
    setExamPublished(ex.isPublished);
    setExamQuestions(
      ex.questions.length > 0
        ? ex.questions.map((qItem) => ({
            id: qItem.id,
            prompt: qItem.prompt,
            options: [
              qItem.options[0] || "",
              qItem.options[1] || "",
              qItem.options[2] || "",
              qItem.options[3] || "",
            ],
            correctAnswer: qItem.correctAnswer,
            topic: qItem.topic || ex.subject,
            explanation: qItem.explanation || "",
            marks: qItem.marks || 2,
          }))
        : [
            {
              prompt: "",
              options: ["", "", "", ""],
              correctAnswer: "",
              topic: ex.subject,
              explanation: "",
              marks: 2,
            },
          ]
    );
    setExamModalOpen(true);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim() || !examSubject.trim()) {
      showToast(isFr ? "Titre et matière requis." : "Title and subject are required.", "error");
      return;
    }
    const questionsPayload: ExamQuestion[] = examQuestions
      .filter((qItem) => qItem.prompt.trim())
      .map((qItem, idx) => {
        const cleanOpts = qItem.options.map((o, i) => o.trim() || `Option ${i + 1}`);
        const answer = qItem.correctAnswer.trim() && cleanOpts.includes(qItem.correctAnswer.trim())
          ? qItem.correctAnswer.trim()
          : cleanOpts[0];
        return {
          id: qItem.id || `oq-${idx}-${Date.now()}`,
          prompt: qItem.prompt.trim(),
          type: QuestionType.MCQ,
          options: cleanOpts,
          correctAnswer: answer,
          explanation: qItem.explanation.trim(),
          topic: qItem.topic.trim() || examSubject.trim(),
          marks: Math.max(1, Math.min(10, Number(qItem.marks || 2))),
        };
      });

    setSavingExam(true);
    const payload: Partial<OfficialMockExam> = {
      title: examTitle.trim(),
      subject: examSubject.trim(),
      level: examLevel.trim() || "Upper Sixth",
      difficulty: examDifficulty,
      durationMinutes: Math.max(5, Math.min(240, Number(examDuration || 25))),
      isPublished: examPublished,
      questions: questionsPayload,
    };
    const res = editingExamId
      ? await adminUpdateOfficialMockExam(editingExamId, payload)
      : await adminCreateOfficialMockExam(payload);
    setSavingExam(false);
    if (res) {
      setExamModalOpen(false);
      await loadAll();
    }
  };

  const openNewPaper = () => {
    setEditingPaperId(null);
    setPaperTitle("");
    setPaperSubject(subjectOptions[0]?.value || "Mathematics");
    setPaperLevel("Upper Sixth");
    setPaperBoard("GCE");
    setPaperCountry("Cameroon");
    setPaperYear(2025);
    setPaperSession("June");
    setPaperDuration(120);
    setPaperHasMarkScheme(true);
    setPaperSummary("");
    setPaperQuestionsText("");
    setPaperHighlightsText("");
    setPaperModalOpen(true);
  };

  const openEditPaper = (p: PastPaper) => {
    setEditingPaperId(p.id);
    setPaperTitle(p.title);
    setPaperSubject(p.subject);
    setPaperLevel(p.level);
    setPaperBoard(p.examBoard || "GCE");
    setPaperCountry(p.country || "Cameroon");
    setPaperYear(p.year || 2025);
    setPaperSession(p.session || "June");
    setPaperDuration(p.durationMinutes || 120);
    setPaperHasMarkScheme(p.hasMarkScheme);
    setPaperSummary(p.summary || "");
    setPaperQuestionsText((p.sampleQuestions || []).join("\n"));
    setPaperHighlightsText((p.markSchemeHighlights || []).join("\n"));
    setPaperModalOpen(true);
  };

  const handleSavePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paperTitle.trim() || !paperSubject.trim()) {
      showToast(isFr ? "Titre et matière requis." : "Title and subject are required.", "error");
      return;
    }
    setSavingPaper(true);
    const payload: Partial<Omit<PastPaper, "isDownloaded">> = {
      title: paperTitle.trim(),
      subject: paperSubject.trim(),
      level: paperLevel.trim() || "Upper Sixth",
      examBoard: paperBoard,
      country: paperCountry.trim() || "Cameroon",
      year: Math.max(1990, Math.min(2035, Number(paperYear || 2025))),
      session: paperSession.trim() || "June",
      durationMinutes: Math.max(15, Math.min(360, Number(paperDuration || 120))),
      hasMarkScheme: paperHasMarkScheme,
      summary: paperSummary.trim(),
      sampleQuestions: paperQuestionsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
      markSchemeHighlights: paperHighlightsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    };
    const res = editingPaperId
      ? await adminUpdateOfficialPastPaper(editingPaperId, payload)
      : await adminCreateOfficialPastPaper(payload);
    setSavingPaper(false);
    if (res) {
      setPaperModalOpen(false);
      await loadAll();
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={isFr ? "Contenus Officiels MINDORA" : "Official Content Manager"}
        subtitle={
          isFr
            ? "Publiez les paquets de flashcards, examens blancs et annales officiels."
            : "Publish official flashcard decks, mock exams, and past papers."
        }
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isFr ? "Actualiser" : "Refresh"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (tab === "flashcards") openNewDeck();
                else if (tab === "mock_exams") openNewExam();
                else openNewPaper();
              }}
              className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>
                {tab === "flashcards"
                  ? isFr
                    ? "Nouveau deck"
                    : "New Deck"
                  : tab === "mock_exams"
                    ? isFr
                      ? "Nouvel examen"
                      : "New Mock Exam"
                    : isFr
                      ? "Nouvelle annale"
                      : "New Past Paper"}
              </span>
            </button>
          </div>
        }
      />

      <GuidingBanner
        isFr={isFr}
        where={
          isFr
            ? "Catalogue officiel partagé avec tous les élèves (Flashcards, Examens Blancs, Annales)."
            : "Official curriculum catalog synced with all student workspaces."
        }
        what={
          isFr
            ? "Créer, modifier, publier/dépublier ou supprimer des contenus officiels."
            : "Create, edit, publish/unpublish, or remove official learning packs."
        }
        how={
          isFr
            ? "Choisissez un onglet ci-dessous puis cliquez sur + Nouveau ou Modifier."
            : "Pick a tab below, then tap + New or Edit on any official item."
        }
      />

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            {
              id: "flashcards" as const,
              icon: Layers,
              label: isFr ? "Flashcards officiels" : "Official Flashcards",
              count: decks.length,
            },
            {
              id: "mock_exams" as const,
              icon: GraduationCap,
              label: isFr ? "Examens blancs" : "Official Mock Exams",
              count: exams.length,
            },
            {
              id: "past_papers" as const,
              icon: FileText,
              label: isFr ? "Annales officielles" : "Official Past Papers",
              count: papers.length,
            },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                <span className="rounded-md bg-black/10 px-1.5 py-0.5 font-mono text-[10px] tabular-nums dark:bg-white/10">
                  {item.count}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => navigate("/admin/showcase/faq")}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-[#818CF8]"
          >
            <HelpCircle className="h-4 w-4" />
            <span>{isFr ? "FAQ App & Vitrine" : "App & Site FAQ"}</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isFr ? "Filtrer titre ou matière..." : "Search title or subject..."}
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
          />
        </div>
      </div>

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : tab === "flashcards" ? (
        filteredDecks.length === 0 ? (
          <EmptyState
            illustration="learn"
            title={isFr ? "Aucun deck officiel" : "No official flashcard decks"}
            description={
              isFr
                ? "Créez un premier paquet de flashcards pour vos élèves."
                : "Create your first official flashcard deck for students."
            }
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredDecks.map((d) => (
              <MindoraCard key={d.id} className="flex flex-col justify-between gap-3 p-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                      {d.subject} · {d.level}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        d.isPublished
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-500 dark:bg-[#1E2433] dark:text-[#94A3B8]"
                      }`}
                    >
                      {d.isPublished ? (isFr ? "Publié" : "Published") : isFr ? "Brouillon" : "Draft"}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {d.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    {d.description || (isFr ? "Aucune description" : "No description")}
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-slate-600 dark:text-[#CBD5E1]">
                    {d.cards.length} {isFr ? "cartes" : "cards"}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                  <button
                    type="button"
                    onClick={() => openEditDeck(d)}
                    className="min-h-[38px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-[#2D3748] dark:text-[#818CF8]"
                  >
                    {isFr ? "Modifier" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await adminDeleteOfficialDeck(d.id);
                      if (ok) await loadAll();
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{isFr ? "Supprimer" : "Delete"}</span>
                  </button>
                </div>
              </MindoraCard>
            ))}
          </div>
        )
      ) : tab === "mock_exams" ? (
        filteredExams.length === 0 ? (
          <EmptyState
            illustration="learn"
            title={isFr ? "Aucun examen blanc officiel" : "No official mock exams"}
            description={
              isFr
                ? "Ajoutez un sujet officiel prêt à lancer par les élèves."
                : "Add a curated mock exam ready for students to take."
            }
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredExams.map((ex) => (
              <MindoraCard key={ex.id} className="flex flex-col justify-between gap-3 p-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/50 dark:text-[#FBBF24]">
                      {ex.subject} · {ex.level}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        ex.isPublished
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-500 dark:bg-[#1E2433] dark:text-[#94A3B8]"
                      }`}
                    >
                      {ex.isPublished ? (isFr ? "Publié" : "Published") : isFr ? "Brouillon" : "Draft"}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {ex.title}
                  </h3>
                  <p className="font-mono text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {ex.difficulty} · {ex.durationMinutes} min · {ex.questions.length}{" "}
                    {isFr ? "questions" : "questions"}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                  <button
                    type="button"
                    onClick={() => openEditExam(ex)}
                    className="min-h-[38px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-[#2D3748] dark:text-[#818CF8]"
                  >
                    {isFr ? "Modifier" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await adminDeleteOfficialMockExam(ex.id);
                      if (ok) await loadAll();
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{isFr ? "Supprimer" : "Delete"}</span>
                  </button>
                </div>
              </MindoraCard>
            ))}
          </div>
        )
      ) : filteredPapers.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucune annale officielle" : "No official past papers"}
          description={
            isFr
              ? "Ajoutez une épreuve d'examen officielle et son corrigé."
              : "Add an official exam paper and mark scheme."
          }
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredPapers.map((p) => (
            <MindoraCard key={p.id} className="flex flex-col justify-between gap-3 p-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]">
                    {p.examBoard || "GCE"} · {p.year} {p.session}
                  </span>
                  {p.hasMarkScheme && (
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {isFr ? "Corrigé inclus" : "Mark scheme"}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {p.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  {p.subject} · {p.level} · {p.durationMinutes} min
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                <button
                  type="button"
                  onClick={() => openEditPaper(p)}
                  className="min-h-[38px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-[#2D3748] dark:text-[#818CF8]"
                >
                  {isFr ? "Modifier" : "Edit"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await adminDeleteOfficialPastPaper(p.id);
                    if (ok) await loadAll();
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isFr ? "Supprimer" : "Delete"}</span>
                </button>
              </div>
            </MindoraCard>
          ))}
        </div>
      )}

      {/* Deck Editor Modal */}
      <ResponsiveModal
        open={deckModalOpen}
        onClose={() => setDeckModalOpen(false)}
        title={editingDeckId ? (isFr ? "Modifier le deck officiel" : "Edit Official Deck") : isFr ? "Nouveau deck officiel" : "New Official Deck"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveDeck} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Titre du deck" : "Deck Title"}
              </label>
              <input
                type="text"
                required
                value={deckTitle}
                onChange={(e) => setDeckTitle(e.target.value)}
                placeholder={isFr ? "Ex: Dérivées & Intégrales" : "e.g., Calculus Core Formulas"}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
            <BottomSheetPicker
              label={isFr ? "Matière" : "Subject"}
              sheetTitle={isFr ? "Choisir la matière" : "Select Subject"}
              value={deckSubject}
              options={subjectOptions}
              searchable
              onSelect={setDeckSubject}
              buttonClassName="min-h-[44px]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <BottomSheetPicker
              label={isFr ? "Niveau cible" : "Target Level"}
              sheetTitle={isFr ? "Choisir le niveau" : "Select Level"}
              value={deckLevel}
              options={levelOptions}
              searchable
              onSelect={setDeckLevel}
              buttonClassName="min-h-[44px]"
            />
            <label className="mt-6 flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]">
              <input
                type="checkbox"
                checked={deckPublished}
                onChange={(e) => setDeckPublished(e.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              <span>{isFr ? "Publié aux élèves" : "Published to students"}</span>
            </label>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {isFr ? "Description" : "Description"}
            </label>
            <input
              type="text"
              value={deckDesc}
              onChange={(e) => setDeckDesc(e.target.value)}
              placeholder={isFr ? "Résumé court du paquet..." : "Short summary of the deck..."}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Cartes du deck" : "Deck Cards"} ({deckCards.length})
              </span>
              <button
                type="button"
                onClick={() => setDeckCards([...deckCards, { front: "", back: "", hint: "" }])}
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-[#818CF8]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isFr ? "Ajouter carte" : "Add card"}</span>
              </button>
            </div>
            <div className="space-y-2">
              {deckCards.map((card, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      #{idx + 1}
                    </span>
                    {deckCards.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setDeckCards(deckCards.filter((_, i) => i !== idx))}
                        className="text-xs font-semibold text-rose-600"
                      >
                        {isFr ? "Retirer" : "Remove"}
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={card.front}
                      onChange={(e) => {
                        const copy = [...deckCards];
                        copy[idx] = { ...copy[idx], front: e.target.value };
                        setDeckCards(copy);
                      }}
                      placeholder={isFr ? "Recto (Question / Terme)" : "Front (Question / Term)"}
                      className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                    />
                    <input
                      type="text"
                      value={card.back}
                      onChange={(e) => {
                        const copy = [...deckCards];
                        copy[idx] = { ...copy[idx], back: e.target.value };
                        setDeckCards(copy);
                      }}
                      placeholder={isFr ? "Verso (Réponse)" : "Back (Answer)"}
                      className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                    />
                  </div>
                  <input
                    type="text"
                    value={card.hint || ""}
                    onChange={(e) => {
                      const copy = [...deckCards];
                      copy[idx] = { ...copy[idx], hint: e.target.value };
                      setDeckCards(copy);
                    }}
                    placeholder={isFr ? "Indice optionnel" : "Optional hint"}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDeckModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]"
            >
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={savingDeck}
              className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {savingDeck
                ? isFr
                  ? "Enregistrement..."
                  : "Saving..."
                : isFr
                  ? "Enregistrer le deck"
                  : "Save Official Deck"}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Mock Exam Editor Modal */}
      <ResponsiveModal
        open={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        title={editingExamId ? (isFr ? "Modifier examen officiel" : "Edit Official Mock Exam") : isFr ? "Nouvel examen officiel" : "New Official Mock Exam"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveExam} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Titre de l'examen" : "Exam Title"}
              </label>
              <input
                type="text"
                required
                value={examTitle}
                onChange={(e) => setExamTitle(e.target.value)}
                placeholder={isFr ? "Ex: Bac Blanc Maths — Analyse" : "e.g., GCE A-Level Physics Paper 1"}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
            <BottomSheetPicker
              label={isFr ? "Matière" : "Subject"}
              sheetTitle={isFr ? "Choisir la matière" : "Select Subject"}
              value={examSubject}
              options={subjectOptions}
              searchable
              onSelect={setExamSubject}
              buttonClassName="min-h-[44px]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <BottomSheetPicker
              label={isFr ? "Niveau" : "Level"}
              sheetTitle={isFr ? "Choisir le niveau" : "Select Level"}
              value={examLevel}
              options={levelOptions}
              searchable
              onSelect={setExamLevel}
              buttonClassName="min-h-[44px]"
            />
            <BottomSheetPicker
              label={isFr ? "Difficulté" : "Difficulty"}
              sheetTitle={isFr ? "Niveau de difficulté" : "Difficulty"}
              value={examDifficulty}
              options={[
                { value: "Foundation", label: isFr ? "Fondamental" : "Foundation" },
                { value: "Standard", label: "Standard" },
                { value: "Challenge", label: isFr ? "Avancé / Challenge" : "Challenge" },
              ]}
              onSelect={(v) => setExamDifficulty(v as "Foundation" | "Standard" | "Challenge")}
              buttonClassName="min-h-[44px]"
            />
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Durée (min)" : "Duration (min)"}
              </label>
              <input
                type="number"
                min={5}
                max={240}
                value={examDuration}
                onChange={(e) => setExamDuration(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
          </div>

          <label className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]">
            <input
              type="checkbox"
              checked={examPublished}
              onChange={(e) => setExamPublished(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            <span>{isFr ? "Publié aux élèves" : "Published to students"}</span>
          </label>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Questions QCM" : "MCQ Questions"} ({examQuestions.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setExamQuestions([
                    ...examQuestions,
                    {
                      prompt: "",
                      options: ["", "", "", ""],
                      correctAnswer: "",
                      topic: examSubject || "Core",
                      explanation: "",
                      marks: 2,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-[#818CF8]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isFr ? "Ajouter question" : "Add question"}</span>
              </button>
            </div>

            {examQuestions.map((qItem, qIdx) => {
              const nonEmptyOpts = qItem.options
                .map((o, i) => ({
                  value: o.trim() || `Option ${i + 1}`,
                  label: o.trim() || `Option ${i + 1}`,
                }));
              return (
                <div
                  key={qIdx}
                  className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-slate-500">
                      Q{qIdx + 1}
                    </span>
                    {examQuestions.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExamQuestions(examQuestions.filter((_, i) => i !== qIdx))
                        }
                        className="text-xs font-semibold text-rose-600"
                      >
                        {isFr ? "Retirer" : "Remove"}
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={qItem.prompt}
                    onChange={(e) => {
                      const copy = [...examQuestions];
                      copy[qIdx] = { ...copy[qIdx], prompt: e.target.value };
                      setExamQuestions(copy);
                    }}
                    placeholder={isFr ? "Énoncé de la question" : "Question prompt"}
                    className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    {qItem.options.map((optVal, oIdx) => (
                      <input
                        key={oIdx}
                        type="text"
                        value={optVal}
                        onChange={(e) => {
                          const copy = [...examQuestions];
                          const nextOpts: [string, string, string, string] = [
                            ...copy[qIdx].options,
                          ] as [string, string, string, string];
                          nextOpts[oIdx] = e.target.value;
                          copy[qIdx] = { ...copy[qIdx], options: nextOpts };
                          setExamQuestions(copy);
                        }}
                        placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                        className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                      />
                    ))}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <BottomSheetPicker
                      label={isFr ? "Bonne réponse" : "Correct Answer"}
                      sheetTitle={isFr ? "Choisir la bonne réponse" : "Select Correct Answer"}
                      value={qItem.correctAnswer || nonEmptyOpts[0]?.value || ""}
                      options={nonEmptyOpts}
                      onSelect={(val) => {
                        const copy = [...examQuestions];
                        copy[qIdx] = { ...copy[qIdx], correctAnswer: val };
                        setExamQuestions(copy);
                      }}
                      buttonClassName="min-h-[40px]"
                    />
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                        {isFr ? "Points" : "Marks"}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={qItem.marks}
                        onChange={(e) => {
                          const copy = [...examQuestions];
                          copy[qIdx] = { ...copy[qIdx], marks: Number(e.target.value) };
                          setExamQuestions(copy);
                        }}
                        className="mt-1.5 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-xs dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={qItem.explanation}
                    onChange={(e) => {
                      const copy = [...examQuestions];
                      copy[qIdx] = { ...copy[qIdx], explanation: e.target.value };
                      setExamQuestions(copy);
                    }}
                    placeholder={isFr ? "Explication / Corrigé" : "Explanation"}
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-3 text-xs dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setExamModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]"
            >
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={savingExam}
              className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {savingExam
                ? isFr
                  ? "Enregistrement..."
                  : "Saving..."
                : isFr
                  ? "Enregistrer l'examen"
                  : "Save Official Exam"}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      {/* Past Paper Editor Modal */}
      <ResponsiveModal
        open={paperModalOpen}
        onClose={() => setPaperModalOpen(false)}
        title={editingPaperId ? (isFr ? "Modifier annale officielle" : "Edit Past Paper") : isFr ? "Nouvelle annale officielle" : "New Past Paper"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSavePaper} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Titre de l'annale" : "Paper Title"}
              </label>
              <input
                type="text"
                required
                value={paperTitle}
                onChange={(e) => setPaperTitle(e.target.value)}
                placeholder="Ex: Baccalauréat C — Mathématiques 2025"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
            <BottomSheetPicker
              label={isFr ? "Matière" : "Subject"}
              sheetTitle={isFr ? "Choisir la matière" : "Select Subject"}
              value={paperSubject}
              options={subjectOptions}
              searchable
              onSelect={setPaperSubject}
              buttonClassName="min-h-[44px]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <BottomSheetPicker
              label={isFr ? "Examen / Office" : "Exam Board"}
              sheetTitle={isFr ? "Choisir l'examen" : "Select Exam Board"}
              value={paperBoard}
              options={[
                { value: "GCE", label: "GCE" },
                { value: "Bac", label: "Bac" },
                { value: "BEPC", label: "BEPC" },
                { value: "WAEC", label: "WAEC" },
                { value: "BTS", label: "BTS" },
                { value: "HND", label: "HND" },
                { value: "Other", label: isFr ? "Autre" : "Other" },
              ]}
              onSelect={(v) => setPaperBoard(v as NonNullable<PastPaper["examBoard"]>)}
              buttonClassName="min-h-[44px]"
            />
            <BottomSheetPicker
              label={isFr ? "Niveau" : "Level"}
              sheetTitle={isFr ? "Choisir le niveau" : "Select Level"}
              value={paperLevel}
              options={levelOptions}
              searchable
              onSelect={setPaperLevel}
              buttonClassName="min-h-[44px]"
            />
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Année" : "Year"}
              </label>
              <input
                type="number"
                min={1990}
                max={2035}
                value={paperYear}
                onChange={(e) => setPaperYear(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Session" : "Session"}
              </label>
              <input
                type="text"
                value={paperSession}
                onChange={(e) => setPaperSession(e.target.value)}
                placeholder="June"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Durée (min)" : "Duration (min)"}
              </label>
              <input
                type="number"
                min={15}
                max={360}
                value={paperDuration}
                onChange={(e) => setPaperDuration(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Pays" : "Country"}
              </label>
              <input
                type="text"
                value={paperCountry}
                onChange={(e) => setPaperCountry(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
          </div>

          <label className="flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]">
            <input
              type="checkbox"
              checked={paperHasMarkScheme}
              onChange={(e) => setPaperHasMarkScheme(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            <span>{isFr ? "Inclure le corrigé officiel" : "Includes official mark scheme"}</span>
          </label>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {isFr ? "Résumé de l'épreuve" : "Paper Summary"}
            </label>
            <textarea
              rows={2}
              value={paperSummary}
              onChange={(e) => setPaperSummary(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {isFr ? "Questions clés (une par ligne)" : "Sample Questions (one per line)"}
            </label>
            <textarea
              rows={3}
              value={paperQuestionsText}
              onChange={(e) => setPaperQuestionsText(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {isFr ? "Points clés du corrigé (un par ligne)" : "Mark Scheme Highlights (one per line)"}
            </label>
            <textarea
              rows={3}
              value={paperHighlightsText}
              onChange={(e) => setPaperHighlightsText(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPaperModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]"
            >
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={savingPaper}
              className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {savingPaper
                ? isFr
                  ? "Enregistrement..."
                  : "Saving..."
                : isFr
                  ? "Enregistrer l'annale"
                  : "Save Past Paper"}
            </button>
          </div>
        </form>
      </ResponsiveModal>
    </div>
  );
};

/* ============================================================================
 * 2. ADMIN SUBSCRIPTIONS, QUOTAS & PAYMENTS VIEW (/admin/subscriptions)
 * ==========================================================================*/
export const AdminSubscriptionsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchSubscriptionsOverview,
    adminUpdateQuotas,
    adminUpdateUserSubscription,
    adminUpdatePaymentStatus,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "billing.manage");

  const [tab, setTab] = useState<"quotas" | "payments" | "subscribers">("quotas");
  const [loading, setLoading] = useState(true);
  const [quotaConfig, setQuotaConfig] = useState<QuotaConfig | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [subscribers, setSubscribers] = useState<AdminUserSummary[]>([]);

  // Filters
  const [txStatusFilter, setTxStatusFilter] = useState<string>("all");
  const [txSearch, setTxSearch] = useState("");
  const [subTierFilter, setSubTierFilter] = useState<string>("all");
  const [subSearch, setSubSearch] = useState("");

  // Saving quotas
  const [savingQuotas, setSavingQuotas] = useState(false);

  // User Subscription Override Modal
  const [editingSubUser, setEditingSubUser] = useState<AdminUserSummary | null>(null);
  const [overrideTier, setOverrideTier] = useState<"Starter" | "Scholar Plus" | "Distinction Pro">("Starter");
  const [overrideCredits, setOverrideCredits] = useState<number>(0);
  const [overrideExpiresAt, setOverrideExpiresAt] = useState<string>("");
  const [expiryPickerOpen, setExpiryPickerOpen] = useState(false);
  const [savingUserSub, setSavingUserSub] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    const data = await adminFetchSubscriptionsOverview();
    if (data) {
      setQuotaConfig(data.quotaConfig);
      setPlans(data.plans || []);
      setTransactions(data.transactions || []);
      setSubscribers(data.subscribers || []);
    }
    setLoading(false);
  }, [adminFetchSubscriptionsOverview]);

  useEffect(() => {
    if (!isAdmin) return;
    loadOverview();
  }, [isAdmin, loadOverview]);

  if (!isAdmin) {
    return <AdminAccessDeniedCard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  const updateTierQuotaField = (
    tier: "Starter" | "Scholar Plus" | "Distinction Pro",
    field: "aiPromptsMonthly" | "flashcardGenMonthly" | "mockExamAiMonthly" | "creditsMonthly",
    value: number
  ) => {
    setQuotaConfig((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tiers: {
          ...prev.tiers,
          [tier]: {
            ...prev.tiers[tier],
            [field]: Math.max(0, Math.round(value || 0)),
          },
        },
      };
    });
  };

  const handleSaveQuotas = async () => {
    if (!quotaConfig || savingQuotas) return;
    setSavingQuotas(true);
    const updated = await adminUpdateQuotas(quotaConfig);
    setSavingQuotas(false);
    if (updated) {
      setQuotaConfig(updated);
    }
  };

  const filteredTx = transactions.filter((tx) => {
    if (txStatusFilter !== "all" && tx.status !== txStatusFilter) return false;
    const q = txSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      tx.userName.toLowerCase().includes(q) ||
      tx.userEmail.toLowerCase().includes(q) ||
      tx.reference.toLowerCase().includes(q) ||
      tx.planName.toLowerCase().includes(q)
    );
  });

  const filteredSubscribers = subscribers.filter((u) => {
    if (subTierFilter !== "all" && (u.planId || "Starter") !== subTierFilter) return false;
    const q = subSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.level.toLowerCase().includes(q)
    );
  });

  const pendingPaymentsCount = transactions.filter((t) => t.status === "pending").length;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={isFr ? "Abonnements, Quotas & Paiements" : "Subscriptions, Quotas & Payments"}
        subtitle={
          isFr
            ? "Pilotez le mode Bêta gratuit, les plafonds IA mensuels et validez les transactions."
            : "Manage free beta mode, monthly AI tier quotas, and mobile money payments."
        }
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={loadOverview}
            className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isFr ? "Actualiser" : "Refresh"}</span>
          </button>
        }
      />

      <GuidingBanner
        isFr={isFr}
        where={
          isFr
            ? "Centre de contrôle financier & quotas IA MINDORA."
            : "MINDORA billing & monthly AI quota control center."
        }
        what={
          isFr
            ? "Ajuster les limites Starter/Plus/Pro, activer le mode bêta, approuver un paiement ou créditer un élève."
            : "Configure Starter/Plus/Pro monthly limits, toggle free beta, approve payments, or grant credits."
        }
        how={
          isFr
            ? "Naviguez entre Quotas, Transactions et Abonnés via les 3 onglets."
            : "Switch between Quotas, Transactions, and Subscribers tabs below."
        }
      />

      <div className="flex flex-wrap gap-2">
        {[
          {
            id: "quotas" as const,
            icon: Sliders,
            label: isFr ? "Quotas & Bêta" : "Quotas & Beta",
          },
          {
            id: "payments" as const,
            icon: CreditCard,
            label: isFr ? "Transactions" : "Transactions",
            count: pendingPaymentsCount > 0 ? pendingPaymentsCount : transactions.length,
          },
          {
            id: "subscribers" as const,
            icon: Users,
            label: isFr ? "Abonnés & Crédits" : "Subscribers & Credits",
            count: subscribers.length,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
              {typeof item.count === "number" && (
                <span className="rounded-md bg-black/10 px-1.5 py-0.5 font-mono text-[10px] tabular-nums dark:bg-white/10">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : tab === "quotas" && quotaConfig ? (
        <div className="space-y-4">
          <MindoraCard className="flex flex-wrap items-center justify-between gap-4 border-emerald-200/80 bg-emerald-50/50 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {isFr ? "Mode Bêta Gratuit (Beta Free Mode)" : "Free Beta Mode"}
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                {isFr
                  ? "Lorsque activé, tous les élèves voient le badge Bêta actif et l'accès complet reste ouvert pendant les tests."
                  : "When enabled, students see the active Beta badge and retain open access during beta testing."}
              </p>
            </div>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-800 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white">
              <input
                type="checkbox"
                checked={quotaConfig.betaFreeMode}
                onChange={(e) =>
                  setQuotaConfig((prev) =>
                    prev ? { ...prev, betaFreeMode: e.target.checked } : prev
                  )
                }
                className="h-4 w-4 accent-emerald-600"
              />
              <span>{quotaConfig.betaFreeMode ? (isFr ? "Activé" : "Enabled") : isFr ? "Désactivé" : "Disabled"}</span>
            </label>
          </MindoraCard>

          <div className="grid gap-4 md:grid-cols-3">
            {(["Starter", "Scholar Plus", "Distinction Pro"] as const).map((tierKey) => {
              const tier = quotaConfig.tiers[tierKey];
              const catalogPlan = plans.find((p) => p.name === tierKey);
              return (
                <MindoraCard key={tierKey} className="space-y-3 p-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-[#2D3748]">
                    <div>
                      <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {tierKey}
                      </h4>
                      {catalogPlan && (
                        <p className="font-mono text-[11px] text-slate-500">
                          {catalogPlan.priceMonthlyXaf.toLocaleString()} XAF/mois
                        </p>
                      )}
                    </div>
                    <Coins className="h-4 w-4 text-amber-500" />
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="font-semibold text-slate-600 dark:text-[#94A3B8]">
                        {isFr ? "Prompts IA / mois" : "AI Prompts / mo"}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={tier.aiPromptsMonthly}
                        onChange={(e) =>
                          updateTierQuotaField(tierKey, "aiPromptsMonthly", Number(e.target.value))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600 dark:text-[#94A3B8]">
                        {isFr ? "Générations Flashcards / mois" : "Flashcard Gens / mo"}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={tier.flashcardGenMonthly}
                        onChange={(e) =>
                          updateTierQuotaField(tierKey, "flashcardGenMonthly", Number(e.target.value))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600 dark:text-[#94A3B8]">
                        {isFr ? "Examens IA / mois" : "AI Mock Exams / mo"}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={tier.mockExamAiMonthly}
                        onChange={(e) =>
                          updateTierQuotaField(tierKey, "mockExamAiMonthly", Number(e.target.value))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600 dark:text-[#94A3B8]">
                        {isFr ? "Crédits bonus mensuels" : "Monthly Credits"}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={tier.creditsMonthly}
                        onChange={(e) =>
                          updateTierQuotaField(tierKey, "creditsMonthly", Number(e.target.value))
                        }
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm tabular-nums dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                      />
                    </div>
                  </div>
                </MindoraCard>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={savingQuotas}
              onClick={handleSaveQuotas}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {savingQuotas
                  ? isFr
                    ? "Enregistrement..."
                    : "Saving..."
                  : isFr
                    ? "Enregistrer la configuration des quotas"
                    : "Save Quota Configuration"}
              </span>
            </button>
          </div>
        </div>
      ) : tab === "payments" ? (
        <div className="space-y-4">
          <MindoraCard className="p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={txSearch}
                  onChange={(e) => setTxSearch(e.target.value)}
                  placeholder={isFr ? "Référence, élève, email..." : "Reference, student, email..."}
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
              <BottomSheetPicker
                sheetTitle={isFr ? "Filtrer par statut paiement" : "Filter Payment Status"}
                value={txStatusFilter}
                options={[
                  { value: "all", label: isFr ? "Tous les statuts" : "All Statuses" },
                  { value: "pending", label: isFr ? "En attente" : "Pending" },
                  { value: "succeeded", label: isFr ? "Validés" : "Succeeded" },
                  { value: "failed", label: isFr ? "Échoués" : "Failed" },
                  { value: "refunded", label: isFr ? "Remboursés" : "Refunded" },
                  { value: "expired", label: isFr ? "Expirés" : "Expired" },
                ]}
                onSelect={setTxStatusFilter}
                buttonClassName="!mt-0 min-h-[42px]"
              />
            </div>
          </MindoraCard>

          {filteredTx.length === 0 ? (
            <EmptyState
              illustration="learn"
              title={isFr ? "Aucune transaction" : "No transactions found"}
              description={
                isFr
                  ? "Les paiements MTN MoMo, Orange Money et attributions manuelles s'affichent ici."
                  : "MTN MoMo, Orange Money, demo, and admin grant transactions appear here."
              }
            />
          ) : (
            <div className="space-y-2.5">
              {filteredTx.map((tx) => (
                <MindoraCard key={tx.id} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                          {tx.reference}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                            tx.status === "succeeded"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : tx.status === "pending"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-[#FBBF24]"
                                : "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                          }`}
                        >
                          {tx.status}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600 dark:bg-[#1E2433] dark:text-[#94A3B8]">
                          {tx.provider}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-[#E2E8F0]">
                        {tx.userName} ({tx.userEmail}) · {tx.planName} ·{" "}
                        <span className="font-mono font-bold tabular-nums">
                          {tx.amountXaf.toLocaleString()} {tx.currency}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                        {new Date(tx.createdAt).toLocaleString()}
                        {tx.phoneNumber ? ` · ${tx.phoneNumber}` : ""}
                        {tx.note ? ` · ${tx.note}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {tx.status !== "succeeded" && (
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = await adminUpdatePaymentStatus(
                              tx.id,
                              "succeeded",
                              "Approved by Admin"
                            );
                            if (updated) await loadOverview();
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{isFr ? "Valider" : "Approve"}</span>
                        </button>
                      )}
                      {tx.status === "pending" && (
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = await adminUpdatePaymentStatus(
                              tx.id,
                              "failed",
                              "Rejected by Admin"
                            );
                            if (updated) await loadOverview();
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>{isFr ? "Refuser" : "Fail"}</span>
                        </button>
                      )}
                      {tx.status === "succeeded" && (
                        <button
                          type="button"
                          onClick={async () => {
                            const updated = await adminUpdatePaymentStatus(
                              tx.id,
                              "refunded",
                              "Refunded by Admin"
                            );
                            if (updated) await loadOverview();
                          }}
                          className="min-h-[38px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#94A3B8]"
                        >
                          {isFr ? "Rembourser" : "Refund"}
                        </button>
                      )}
                    </div>
                  </div>
                </MindoraCard>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <MindoraCard className="p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder={isFr ? "Rechercher élève ou email..." : "Search student or email..."}
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
              <BottomSheetPicker
                sheetTitle={isFr ? "Filtrer par forfait" : "Filter by Tier"}
                value={subTierFilter}
                options={[
                  { value: "all", label: isFr ? "Tous les forfaits" : "All Tiers" },
                  { value: "Starter", label: "Starter" },
                  { value: "Scholar Plus", label: "Scholar Plus" },
                  { value: "Distinction Pro", label: "Distinction Pro" },
                ]}
                onSelect={setSubTierFilter}
                buttonClassName="!mt-0 min-h-[42px]"
              />
            </div>
          </MindoraCard>

          <div className="space-y-2.5">
            {filteredSubscribers.map((u) => (
              <MindoraCard key={u.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {u.name}
                      </span>
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                        {u.planId || "Starter"}
                      </span>
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-[#FBBF24]">
                        {u.credits} cr
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                      {u.email} · {u.level} · {u.aiMessagesCount} {isFr ? "prompts" : "prompts"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSubUser(u);
                      const tier =
                        u.planId === "Scholar Plus" || u.planId === "Distinction Pro"
                          ? u.planId
                          : "Starter";
                      setOverrideTier(tier);
                      setOverrideCredits(u.credits);
                      const defaultExp = new Date(Date.now() + 30 * 86_400_000)
                        .toISOString()
                        .slice(0, 10);
                      setOverrideExpiresAt(defaultExp);
                    }}
                    className="min-h-[38px] rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-[#818CF8]"
                  >
                    {isFr ? "Gérer forfait / crédits" : "Edit Tier / Credits"}
                  </button>
                </div>
              </MindoraCard>
            ))}
          </div>
        </div>
      )}

      {/* Subscriber Override Modal */}
      <ResponsiveModal
        open={Boolean(editingSubUser)}
        onClose={() => setEditingSubUser(null)}
        title={isFr ? "Ajuster l'abonnement & crédits" : "Override Plan & Credits"}
        subtitle={editingSubUser ? `${editingSubUser.name} (${editingSubUser.email})` : undefined}
        maxWidthClass="max-w-md"
      >
        {editingSubUser && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSavingUserSub(true);
              const updated = await adminUpdateUserSubscription(editingSubUser.id, {
                subscriptionTier: overrideTier,
                credits: Math.max(0, Number(overrideCredits || 0)),
                subscriptionExpiresAt: overrideExpiresAt
                  ? `${overrideExpiresAt}T23:59:59.000Z`
                  : undefined,
              });
              setSavingUserSub(false);
              if (updated) {
                setEditingSubUser(null);
                await loadOverview();
              }
            }}
            className="space-y-4"
          >
            <BottomSheetPicker
              label={isFr ? "Forfait" : "Subscription Tier"}
              sheetTitle={isFr ? "Choisir le forfait" : "Select Tier"}
              value={overrideTier}
              options={[
                { value: "Starter", label: "Starter" },
                { value: "Scholar Plus", label: "Scholar Plus" },
                { value: "Distinction Pro", label: "Distinction Pro" },
              ]}
              onSelect={(v) =>
                setOverrideTier(v as "Starter" | "Scholar Plus" | "Distinction Pro")
              }
              buttonClassName="min-h-[44px]"
            />

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Solde total de crédits" : "Total Credits"}
              </label>
              <input
                type="number"
                min={0}
                value={overrideCredits}
                onChange={(e) => setOverrideCredits(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <div className="mt-2 flex gap-2">
                {[10, 30, 100].map((bonus) => (
                  <button
                    key={bonus}
                    type="button"
                    onClick={() => setOverrideCredits((c) => Math.max(0, c + bonus))}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-mono text-xs font-bold text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-[#FBBF24]"
                  >
                    +{bonus} cr
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Date d'expiration (AAAA-MM-JJ)" : "Expiry Date (YYYY-MM-DD)"}
              </label>
              <button
                type="button"
                onClick={() => setExpiryPickerOpen(true)}
                className="mt-1.5 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white dark:hover:bg-[#1E2433]"
              >
                <span className="font-mono tabular-nums">
                  {overrideExpiresAt || (isFr ? "Choisir une date..." : "Select expiry date...")}
                </span>
                <Calendar className="h-4 w-4 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
              </button>
              <DatePickerSheet
                open={expiryPickerOpen}
                onClose={() => setExpiryPickerOpen(false)}
                title={isFr ? "Date d'expiration" : "Expiry Date"}
                value={overrideExpiresAt}
                isFr={isFr}
                allowYearJump
                allowClear
                onSelect={setOverrideExpiresAt}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSubUser(null)}
                className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]"
              >
                {isFr ? "Annuler" : "Cancel"}
              </button>
              <button
                type="submit"
                disabled={savingUserSub}
                className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingUserSub
                  ? isFr
                    ? "Enregistrement..."
                    : "Saving..."
                  : isFr
                    ? "Appliquer"
                    : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </ResponsiveModal>
    </div>
  );
};

/* ============================================================================
 * 3. ADMIN OPERATIONS VIEW (/admin/operations)
 *    Notifications Broadcast · Modération Duels (Peer Battles)
 * ==========================================================================*/
export const AdminOperationsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    showToast,
    adminBroadcastNotification,
    adminFetchBattles,
    adminDeleteBattle,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) &&
    (hasAdminPermission(state.user.role, "notifications.broadcast") ||
      hasAdminPermission(state.user.role, "operations.manage"));

  const [tab, setTab] = useState<"broadcast" | "battles">("broadcast");
  const [titleEn, setTitleEn] = useState("");
  const [titleFr, setTitleFr] = useState("");
  const [bodyEn, setBodyEn] = useState("");
  const [bodyFr, setBodyFr] = useState("");
  const [targetLevel, setTargetLevel] = useState("ALL");
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [lastSentCount, setLastSentCount] = useState<number | null>(null);

  const [battles, setBattles] = useState<AdminBattleSummary[]>([]);
  const [loadingBattles, setLoadingBattles] = useState(false);

  const loadBattles = useCallback(async () => {
    setLoadingBattles(true);
    const list = await adminFetchBattles();
    setBattles(list);
    setLoadingBattles(false);
  }, [adminFetchBattles]);

  useEffect(() => {
    if (!isAdmin) return;
    loadBattles();
  }, [isAdmin, loadBattles]);

  const targetLevelOptions = useMemo(() => {
    const base = [
      {
        value: "ALL",
        label: isFr ? "Tous les élèves actifs" : "All Active Students",
        subtitle: isFr ? "Diffusion globale" : "Platform-wide broadcast",
      },
    ];
    for (const lvl of state.settings.educationLevels) {
      base.push({
        value: lvl.name,
        label: isFr ? lvl.nameFr : lvl.name,
        subtitle: lvl.category,
      });
    }
    return base;
  }, [isFr, state.settings.educationLevels]);

  if (!isAdmin) {
    return <AdminAccessDeniedCard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleEn.trim() || !bodyEn.trim()) {
      showToast(
        isFr ? "Veuillez saisir un titre et un message." : "Title and message body are required.",
        "error"
      );
      return;
    }
    setSendingBroadcast(true);
    const count = await adminBroadcastNotification({
      title: titleEn.trim(),
      titleFr: titleFr.trim() || titleEn.trim(),
      body: bodyEn.trim(),
      bodyFr: bodyFr.trim() || bodyEn.trim(),
      targetLevel,
    });
    setSendingBroadcast(false);
    if (count !== null) {
      setLastSentCount(count);
      setTitleEn("");
      setTitleFr("");
      setBodyEn("");
      setBodyFr("");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={isFr ? "Diffusion & Modération Duels" : "Broadcast & Battles Moderation"}
        subtitle={
          isFr
            ? "Envoyez des annonces ciblées et supervisez les duels entre élèves."
            : "Send targeted student announcements and moderate peer quiz battles."
        }
        onBack={goBack}
      />

      <GuidingBanner
        isFr={isFr}
        where={
          isFr
            ? "Centre d'opérations temps réel : notifications push/in-app et duels."
            : "Real-time operations hub for notifications and student duels."
        }
        what={
          isFr
            ? "Diffuser un message bilingue à un niveau scolaire ou annuler un duel litigieux."
            : "Broadcast bilingual alerts to a target class level or remove problematic battles."
        }
        how={
          isFr
            ? "Utilisez l'onglet Diffusion pour notifier ou Duels pour modérer."
            : "Use Broadcast to notify students or Battles to moderate active duels."
        }
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("broadcast")}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === "broadcast"
              ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              : "border border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
          }`}
        >
          <Bell className="h-4 w-4" />
          <span>{isFr ? "Diffusion Notifications" : "Notification Broadcast"}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("battles")}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === "battles"
              ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              : "border border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
          }`}
        >
          <Swords className="h-4 w-4" />
          <span>{isFr ? "Modération Duels" : "Battles Moderation"}</span>
          <span className="rounded-md bg-black/10 px-1.5 py-0.5 font-mono text-[10px] tabular-nums dark:bg-white/10">
            {battles.length}
          </span>
        </button>
      </div>

      {tab === "broadcast" ? (
        <MindoraCard className="p-5">
          <form onSubmit={handleBroadcast} className="space-y-4">
            <BottomSheetPicker
              label={isFr ? "Public cible (Niveau)" : "Target Audience (Level)"}
              sheetTitle={isFr ? "Choisir le niveau cible" : "Select Target Level"}
              value={targetLevel}
              options={targetLevelOptions}
              searchable
              onSelect={setTargetLevel}
              buttonClassName="min-h-[44px]"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                  {isFr ? "Titre (EN)" : "Title (EN)"}
                </label>
                <input
                  type="text"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="Mock Exam Weekend Challenge"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                  {isFr ? "Titre (FR — optionnel)" : "Title (FR — optional)"}
                </label>
                <input
                  type="text"
                  value={titleFr}
                  onChange={(e) => setTitleFr(e.target.value)}
                  placeholder="Challenge Examen Blanc du Week-end"
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                  {isFr ? "Message (EN)" : "Message (EN)"}
                </label>
                <textarea
                  rows={3}
                  required
                  value={bodyEn}
                  onChange={(e) => setBodyEn(e.target.value)}
                  placeholder="New GCE & Bac mock exams are live in Mock Exams!"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                  {isFr ? "Message (FR — optionnel)" : "Message (FR — optional)"}
                </label>
                <textarea
                  rows={3}
                  value={bodyFr}
                  onChange={(e) => setBodyFr(e.target.value)}
                  placeholder="De nouveaux examens blancs officiels sont disponibles !"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
            </div>

            {lastSentCount !== null && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                {isFr
                  ? `Dernière diffusion envoyée avec succès à ${lastSentCount} élève(s).`
                  : `Last broadcast delivered to ${lastSentCount} student(s).`}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={sendingBroadcast}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>
                  {sendingBroadcast
                    ? isFr
                      ? "Envoi en cours..."
                      : "Sending..."
                    : isFr
                      ? "Diffuser la notification"
                      : "Send Broadcast"}
                </span>
              </button>
            </div>
          </form>
        </MindoraCard>
      ) : loadingBattles ? (
        <CardListSkeleton cards={4} />
      ) : battles.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun duel actif" : "No peer battles recorded"}
          description={
            isFr
              ? "Les duels lancés entre étudiants apparaîtront ici pour modération."
              : "Peer quiz battles launched by students appear here for moderation."
          }
        />
      ) : (
        <div className="space-y-2.5">
          {battles.map((b) => (
            <MindoraCard key={b.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {b.challengerName} vs {b.opponentName}
                    </span>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                      {b.subject} · {b.level}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-600 dark:bg-[#1E2433] dark:text-[#94A3B8]">
                      {b.status}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-500 dark:text-[#94A3B8]">
                    Score: {b.challengerScore} - {b.opponentScore} ·{" "}
                    {new Date(b.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await adminDeleteBattle(b.id);
                    if (ok) await loadBattles();
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isFr ? "Supprimer" : "Delete"}</span>
                </button>
              </div>
            </MindoraCard>
          ))}
        </div>
      )}
    </div>
  );
};
