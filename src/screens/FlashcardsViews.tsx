import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { TextToSpeech } from "@capacitor-community/text-to-speech";
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileText,
  FileUp,
  Heart,
  Keyboard,
  Layers,
  ListChecks,
  Loader2,
  Plus,
  RotateCw,
  Share2,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, Flashcard, FlashcardDeck, Sm2Engine } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  MindoraCard,
  ModalContainer,
  PageHeader,
  PaginationBar,
  ProgressBar,
  PullToRefresh,
} from "../components/MindoraComponents";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { ShareResourceModal } from "../components/ShareResourceModal";
import { isCapacitorNative } from "../utils/apiBase";
import { triggerHaptic } from "../utils/feedback";
import {
  classifySm2Card,
  computeGlobalSm2Stats,
  computeSm2DeckStats,
  formatNextReviewLabel,
} from "../utils/sm2Stats";
import { exportFlashcardDeck, StudyExportFormat } from "../utils/studyExport";

type ReviewMode = "flashcard" | "qcm" | "write";

function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function checkTypedMatch(typed: string, expected: string): boolean {
  const a = normalizeAnswer(typed);
  const b = normalizeAnswer(expected);
  if (!a || !b) return false;
  if (a === b || (a.length >= 4 && b.includes(a)) || (b.length >= 4 && a.includes(b))) {
    return true;
  }
  const tokensA = new Set(a.split(" ").filter((t) => t.length > 2));
  const tokensB = b.split(" ").filter((t) => t.length > 2);
  if (tokensB.length === 0) return a === b;
  let hits = 0;
  for (const t of tokensB) {
    if (tokensA.has(t)) hits++;
  }
  return hits / tokensB.length >= 0.6;
}

export const FlashcardsListView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    createDeck,
    updateDeck,
    deleteDeck,
    addCard,
    updateCard,
    deleteCard,
    generateAiFlashcards,
    generateFlashcardsFromDocument,
    cloneOfficialDeck,
    quotaAlert,
    dismissQuotaAlert,
    favorites,
    toggleFavorite,
    showToast,
    refreshWorkspace,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [page, setPage] = useState(1);
  const DECKS_PAGE_SIZE = 12;
  const [showCreateDeck, setShowCreateDeck] = useState(false);
  const [deckTitle, setDeckTitle] = useState("");
  const [deckSubject, setDeckSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [deckDesc, setDeckDesc] = useState("");
  const [creatingDeck, setCreatingDeck] = useState(false);

  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);
  const [editDeckTitle, setEditDeckTitle] = useState("");
  const [editDeckSubject, setEditDeckSubject] = useState("");
  const [editDeckDesc, setEditDeckDesc] = useState("");
  const [savingDeck, setSavingDeck] = useState(false);

  const [confirmDeleteDeckId, setConfirmDeleteDeckId] = useState<string | null>(null);
  const [deletingDeck, setDeletingDeck] = useState(false);

  const [addCardDeckId, setAddCardDeckId] = useState<string | null>(null);
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");
  const [cardHint, setCardHint] = useState("");
  const [addingCard, setAddingCard] = useState(false);

  const [editingCard, setEditingCard] = useState<{
    deckId: string;
    card: Flashcard;
  } | null>(null);
  const [editCardFront, setEditCardFront] = useState("");
  const [editCardBack, setEditCardBack] = useState("");
  const [editCardHint, setEditCardHint] = useState("");
  const [savingCard, setSavingCard] = useState(false);

  const [aiDeckId, setAiDeckId] = useState<string | null>(null);
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);

  const [showPdfImport, setShowPdfImport] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfSubject, setPdfSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [pdfTargetDeckId, setPdfTargetDeckId] = useState<string>("");
  const [pdfCardCount, setPdfCardCount] = useState(6);
  const [pdfImporting, setPdfImporting] = useState(false);

  const [inspectDeckId, setInspectDeckId] = useState<string | null>(null);
  const [statsDeckId, setStatsDeckId] = useState<string | null>(null);
  const [exportSheetDeckId, setExportSheetDeckId] = useState<string | null>(null);
  const [shareDeckId, setShareDeckId] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<StudyExportFormat | null>(null);
  const [cloningOfficialId, setCloningOfficialId] = useState<string | null>(null);

  const handleExportDeck = async (deck: FlashcardDeck, format: StudyExportFormat) => {
    if (deck.cards.length === 0 || exportingFormat) return;
    triggerHaptic(10);
    setExportingFormat(format);
    try {
      const res = await exportFlashcardDeck(deck, format, isFr);
      if (res.mode === "native_share") {
        showToast(
          isFr
            ? `Fiche ${format.toUpperCase()} enregistrée et prête au partage (${res.fileName})`
            : `${format.toUpperCase()} study sheet saved & shared (${res.fileName})`,
          "success"
        );
      } else if (res.mode === "native_saved") {
        showToast(
          isFr
            ? `Enregistrée hors-ligne dans l'appareil (${res.fileName})`
            : `Saved offline to device (${res.fileName})`,
          "success"
        );
      } else {
        showToast(
          isFr
            ? `Téléchargement lancé (${res.fileName})`
            : `Download started (${res.fileName})`,
          "success"
        );
      }
      setExportSheetDeckId(null);
    } catch {
      showToast(
        isFr ? "Impossible d'exporter la fiche." : "Could not export study sheet.",
        "error"
      );
    } finally {
      setExportingFormat(null);
    }
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim() || creatingDeck) return;
    setCreatingDeck(true);
    const id = await createDeck(deckTitle, deckSubject, deckDesc);
    setCreatingDeck(false);
    if (id) {
      setDeckTitle("");
      setDeckDesc("");
      setShowCreateDeck(false);
    }
  };

  const openEditDeck = (deckId: string) => {
    const deck = state.decks.find((d) => d.id === deckId);
    if (!deck) return;
    setEditingDeckId(deck.id);
    setEditDeckTitle(deck.title);
    setEditDeckSubject(deck.subject);
    setEditDeckDesc(deck.description || "");
  };

  const handleSaveEditDeck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDeckId || !editDeckTitle.trim() || savingDeck) return;
    setSavingDeck(true);
    const ok = await updateDeck(editingDeckId, {
      title: editDeckTitle.trim(),
      subject: editDeckSubject,
      description: editDeckDesc.trim(),
    });
    setSavingDeck(false);
    if (ok) setEditingDeckId(null);
  };

  const handleConfirmDeleteDeck = async () => {
    if (!confirmDeleteDeckId || deletingDeck) return;
    setDeletingDeck(true);
    const ok = await deleteDeck(confirmDeleteDeckId);
    setDeletingDeck(false);
    if (ok) {
      if (inspectDeckId === confirmDeleteDeckId) setInspectDeckId(null);
      setConfirmDeleteDeckId(null);
    }
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCardDeckId || !cardFront.trim() || !cardBack.trim() || addingCard) return;
    setAddingCard(true);
    await addCard(addCardDeckId, cardFront.trim(), cardBack.trim(), cardHint.trim() || undefined);
    setAddingCard(false);
    setCardFront("");
    setCardBack("");
    setCardHint("");
    setAddCardDeckId(null);
  };

  const openEditCard = (deckId: string, card: Flashcard) => {
    setEditingCard({ deckId, card });
    setEditCardFront(card.front);
    setEditCardBack(card.back);
    setEditCardHint(card.hint || "");
  };

  const handleSaveEditCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCard || !editCardFront.trim() || !editCardBack.trim() || savingCard) return;
    setSavingCard(true);
    const ok = await updateCard(editingCard.deckId, editingCard.card.id, {
      front: editCardFront.trim(),
      back: editCardBack.trim(),
      hint: editCardHint.trim() || undefined,
    });
    setSavingCard(false);
    if (ok) setEditingCard(null);
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiDeckId || !aiTopic.trim() || aiLoading) return;
    setAiLoading(true);
    const ok = await generateAiFlashcards(aiDeckId, aiTopic, aiCount);
    setAiLoading(false);
    if (ok) {
      setAiTopic("");
      setAiDeckId(null);
    }
  };

  const handleImportPdfFlashcards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfFile || pdfImporting) return;
    setPdfImporting(true);
    const res = await generateFlashcardsFromDocument({
      file: pdfFile,
      subject: pdfSubject,
      deckId: pdfTargetDeckId || undefined,
      count: pdfCardCount,
    });
    setPdfImporting(false);
    if (res) {
      setPdfFile(null);
      setShowPdfImport(false);
    }
  };

  const inspectedDeck = state.decks.find((d) => d.id === inspectDeckId);
  const exportSheetDeck = state.decks.find((d) => d.id === exportSheetDeckId);
  const statsDeck = state.decks.find((d) => d.id === statsDeckId);
  const shareDeck = state.decks.find((d) => d.id === shareDeckId);
  const statsDeckMetrics = useMemo(
    () => (statsDeck ? computeSm2DeckStats(statsDeck.cards, isFr) : null),
    [statsDeck, isFr]
  );
  const deckToDelete = state.decks.find((d) => d.id === confirmDeleteDeckId);

  const favDeckCount = state.decks.filter((d) => favorites.includes(d.id)).length;
  const visibleDecks = state.decks.filter((d) => !onlyFavorites || favorites.includes(d.id));
  const paginatedDecks = visibleDecks.slice((page - 1) * DECKS_PAGE_SIZE, page * DECKS_PAGE_SIZE);
  const globalSm2 = useMemo(() => computeGlobalSm2Stats(state.decks, isFr), [state.decks, isFr]);

  useEffect(() => {
    setPage(1);
  }, [onlyFavorites]);

  return (
    <PullToRefresh onRefresh={refreshWorkspace} className="space-y-6">
      <PageHeader
        title={s.learn.flashcards}
        subtitle={s.learn.flashcardsDesc}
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
                {isFr ? "Favoris" : "Favorites"} ({favDeckCount})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowPdfImport(true)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0 dark:border-amber-800 dark:bg-amber-950/40 dark:text-[#FBBF24]"
            >
              <FileUp className="h-4 w-4" />
              <span>{isFr ? "Uploader un PDF (IA)" : "Upload PDF (AI)"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCreateDeck(true)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Nouveau paquet" : "New Deck"}</span>
            </button>
          </div>
        }
      />

      {state.decks.length > 0 && (
        <MindoraCard className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
              <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
              <span>{isFr ? "Synthèse SM-2 globale" : "Global SM-2 Retention"}</span>
            </div>
            <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
              {globalSm2.retentionRate !== null
                ? `${globalSm2.retentionRate}% ${isFr ? "rétention" : "retention"}`
                : isFr
                  ? "Pas encore révisé"
                  : "Not reviewed yet"}{" "}
              · {formatNextReviewLabel(globalSm2.nextReviewAt, globalSm2.dueCount, isFr)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-center sm:text-left">
            <div className="rounded-xl bg-emerald-50/75 px-3 py-2 dark:bg-emerald-950/30">
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {isFr ? "Maîtrisées" : "Mastered"}
              </p>
              <p className="font-mono text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                {globalSm2.masteredCount}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50/75 px-3 py-2 dark:bg-indigo-950/30">
              <p className="text-[11px] font-semibold text-indigo-700 dark:text-[#818CF8]">
                {isFr ? "En cours" : "In Progress"}
              </p>
              <p className="font-mono text-lg font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                {globalSm2.inProgressCount}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50/75 px-3 py-2 dark:bg-amber-950/30">
              <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                {isFr ? "À revoir" : "Due"}
              </p>
              <p className="font-mono text-lg font-bold text-amber-600 tabular-nums dark:text-[#FBBF24]">
                {globalSm2.dueCount}
              </p>
            </div>
          </div>
        </MindoraCard>
      )}

      {quotaAlert && (
        <MindoraCard className="border-rose-200 bg-rose-50/80 p-4 dark:border-rose-900/60 dark:bg-rose-950/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{quotaAlert.message}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  dismissQuotaAlert();
                  navigate("/subscriptions");
                }}
                className="btn-interactive rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Passer au forfait supérieur" : "Upgrade Plan"}
              </button>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Dismiss"}
                onClick={dismissQuotaAlert}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-100 dark:text-rose-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </MindoraCard>
      )}

      {state.officialDecks.length > 0 && (
        <MindoraCard className="space-y-3 border-indigo-200 bg-indigo-50/40 p-4 sm:p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
                {isFr ? "Bibliothèque Officielle MINDORA" : "MINDORA Official Decks"}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isFr
                  ? "Ajoutez ces paquets vérifiés à vos révisions SM-2 en un clic."
                  : "Clone curriculum-verified decks into your personal SM-2 library in one tap."}
              </p>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {state.officialDecks.map((odeck) => (
              <div
                key={odeck.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-200 bg-white p-3.5 dark:border-indigo-900/60 dark:bg-[#131824]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="text-indigo-600 dark:text-[#818CF8]">
                      {odeck.subject} · {odeck.level}
                    </span>
                    <span className="font-mono text-slate-500 tabular-nums">
                      {odeck.cards.length} {isFr ? "fiches" : "cards"}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                    {odeck.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-[#94A3B8]">
                    {odeck.description}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={cloningOfficialId === odeck.id}
                  onClick={async () => {
                    setCloningOfficialId(odeck.id);
                    await cloneOfficialDeck(odeck.id);
                    setCloningOfficialId(null);
                  }}
                  className="btn-interactive inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>
                    {cloningOfficialId === odeck.id
                      ? "..."
                      : isFr
                        ? "Ajouter à mes fiches"
                        : "Add to My Decks"}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </MindoraCard>
      )}

      {visibleDecks.length === 0 ? (
        <EmptyState
          illustration="flashcards"
          title={
            onlyFavorites
              ? isFr
                ? "Aucun paquet favori"
                : "No favorite decks"
              : isFr
                ? "Aucun paquet"
                : "No flashcard decks"
          }
          description={
            onlyFavorites
              ? isFr
                ? "Touchez le cœur sur un paquet pour le marquer en favori."
                : "Tap the heart on any flashcard deck to add it to favorites."
              : s.learn.flashcardsDesc
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {paginatedDecks.map((deck) => {
            const deckStats = computeSm2DeckStats(deck.cards, isFr);
            const dueCount = deckStats.dueCount;
            const total = deckStats.total || 1;
            const masteredPct = Math.round((deckStats.masteredCount / total) * 100);
            const inProgPct = Math.round((deckStats.inProgressCount / total) * 100);
            const isFav = favorites.includes(deck.id);
            return (
              <MindoraCard key={deck.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span className="truncate text-indigo-600 dark:text-indigo-400">
                      {deck.subject}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`font-mono tabular-nums ${
                          dueCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600"
                        }`}
                      >
                        {dueCount} {isFr ? "dues" : "due"} · {deck.cards.length}{" "}
                        {isFr ? "fiches" : "cards"}
                      </span>
                      <button
                        type="button"
                        aria-label={isFr ? "Ajouter aux favoris" : "Toggle favorite"}
                        aria-pressed={isFav}
                        onClick={() => toggleFavorite(deck.id)}
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-lg transition ${
                          isFav
                            ? "bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400"
                            : "text-slate-500 hover:bg-slate-100 hover:text-rose-600 dark:text-[#94A3B8] dark:hover:bg-[#1E2433]"
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${isFav ? "fill-rose-500 text-rose-500" : ""}`} />
                      </button>
                      <button
                        type="button"
                        aria-label={isFr ? "Modifier le paquet" : "Edit deck"}
                        onClick={() => openEditDeck(deck.id)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-[#94A3B8] dark:hover:bg-[#1E2433]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={isFr ? "Supprimer le paquet" : "Delete deck"}
                        onClick={() => setConfirmDeleteDeckId(deck.id)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-[#94A3B8] dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {deck.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {deck.description}
                  </p>

                  {deck.cards.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-amber-100 dark:bg-[#1E2433]">
                        {masteredPct > 0 && (
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{ width: `${masteredPct}%` }}
                          />
                        )}
                        {inProgPct > 0 && (
                          <div
                            className="h-full bg-indigo-500 dark:bg-[#818CF8] transition-all"
                            style={{ width: `${inProgPct}%` }}
                          />
                        )}
                      </div>
                      <p className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-[#94A3B8]">
                        {deckStats.masteredCount} {isFr ? "maîtr." : "mast."} ·{" "}
                        {deckStats.inProgressCount} {isFr ? "en cours" : "learning"} ·{" "}
                        {deckStats.retentionRate !== null
                          ? `${deckStats.retentionRate}% ${isFr ? "rét." : "ret."}`
                          : formatNextReviewLabel(deckStats.nextReviewAt, dueCount, isFr)}
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={deck.cards.length === 0}
                    onClick={() => navigate(`/flashcards/review/${deck.id}`)}
                    className="btn-interactive min-h-[48px] w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  >
                    {dueCount > 0
                      ? isFr
                        ? `Réviser (${dueCount} dues)`
                        : `Study Due Cards (${dueCount})`
                      : isFr
                        ? "Réviser tout le paquet"
                        : "Practice All Cards"}
                  </button>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setAddCardDeckId(deck.id)}
                      className="btn-interactive min-h-[44px] flex-1 rounded-xl border border-slate-200 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                    >
                      + {isFr ? "Fiche" : "Add Card"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiDeckId(deck.id)}
                      className="btn-interactive inline-flex min-h-[44px] flex-1 items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 py-1.5 font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-[#FBBF24]"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>IA</span>
                    </button>
                    <button
                      type="button"
                      disabled={deck.cards.length === 0}
                      onClick={() => setExportSheetDeckId(deck.id)}
                      aria-label={isFr ? "Exporter la fiche" : "Export study sheet"}
                      title={isFr ? "Exporter en PDF ou texte" : "Export PDF or text"}
                      className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={deck.cards.length === 0}
                      onClick={() => setShareDeckId(deck.id)}
                      aria-label={isFr ? "Partager le paquet" : "Share deck"}
                      title={isFr ? "Partager à un ami ou groupe" : "Share with friend or group"}
                      className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatsDeckId(deck.id)}
                      aria-label={isFr ? "Statistiques SM-2" : "SM-2 Stats"}
                      title={isFr ? "Statistiques SM-2" : "SM-2 Stats"}
                      className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-indigo-600 hover:bg-indigo-50 dark:border-[#2D3748] dark:text-[#818CF8] dark:hover:bg-[#1E2433]"
                    >
                      <BarChart3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectDeckId(deck.id)}
                      aria-label={isFr ? "Voir les fiches" : "Manage cards"}
                      className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                      title={isFr ? "Voir les fiches" : "Manage cards"}
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </MindoraCard>
            );
          })}
          </div>
          <PaginationBar
            page={page}
            pageSize={DECKS_PAGE_SIZE}
            totalItems={visibleDecks.length}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Create Deck Modal */}
      <ModalContainer
        open={showCreateDeck}
        onClose={() => setShowCreateDeck(false)}
        title={isFr ? "Créer un paquet" : "Create Flashcard Deck"}
        maxWidthClass="max-w-md"
      >
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isFr ? "Créer un paquet" : "Create Flashcard Deck"}
        </h3>
        <form onSubmit={handleCreateDeck} className="mt-4 space-y-4">
          <input
            type="text"
            required
            enterKeyHint="next"
            value={deckTitle}
            onChange={(e) => setDeckTitle(e.target.value)}
            placeholder={isFr ? "Titre du paquet" : "Deck title"}
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <BottomSheetPicker
            label={isFr ? "Matière" : "Subject"}
            sheetTitle={isFr ? "Choisir la matière" : "Select Subject"}
            value={deckSubject}
            searchable={state.settings.mergedSubjects.length > 6}
            searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
            icon={<BookOpen className="h-4 w-4" />}
            options={state.settings.mergedSubjects.map((sub) => ({ value: sub, label: sub }))}
            onSelect={setDeckSubject}
          />
          <input
            type="text"
            enterKeyHint="done"
            value={deckDesc}
            onChange={(e) => setDeckDesc(e.target.value)}
            placeholder={isFr ? "Description courte" : "Short description"}
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateDeck(false)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={creatingDeck}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {creatingDeck ? s.common.loading : s.common.create}
            </button>
          </div>
        </form>
      </ModalContainer>

      {/* Edit Deck Modal */}
      <ModalContainer
        open={Boolean(editingDeckId)}
        onClose={() => setEditingDeckId(null)}
        title={isFr ? "Modifier le paquet" : "Edit Deck"}
        maxWidthClass="max-w-md"
      >
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isFr ? "Modifier le paquet" : "Edit Deck"}
        </h3>
        <form onSubmit={handleSaveEditDeck} className="mt-4 space-y-4">
          <input
            type="text"
            required
            enterKeyHint="next"
            value={editDeckTitle}
            onChange={(e) => setEditDeckTitle(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <BottomSheetPicker
            label={isFr ? "Matière" : "Subject"}
            sheetTitle={isFr ? "Choisir la matière" : "Select Subject"}
            value={editDeckSubject}
            searchable={state.settings.mergedSubjects.length > 6}
            searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
            icon={<BookOpen className="h-4 w-4" />}
            options={state.settings.mergedSubjects.map((sub) => ({ value: sub, label: sub }))}
            onSelect={setEditDeckSubject}
          />
          <input
            type="text"
            enterKeyHint="done"
            value={editDeckDesc}
            onChange={(e) => setEditDeckDesc(e.target.value)}
            placeholder={isFr ? "Description courte" : "Short description"}
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingDeckId(null)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={savingDeck}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {savingDeck ? s.common.loading : s.common.save}
            </button>
          </div>
        </form>
      </ModalContainer>

      {/* Confirm Delete Deck Modal */}
      <ModalContainer
        open={Boolean(confirmDeleteDeckId)}
        onClose={() => setConfirmDeleteDeckId(null)}
        title={isFr ? "Supprimer ce paquet ?" : "Delete this deck?"}
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {isFr ? "Supprimer ce paquet ?" : "Delete this deck?"}
          </h3>
          <p className="text-xs text-slate-600 dark:text-[#94A3B8]">
            {isFr
              ? `Le paquet « ${deckToDelete?.title || ""} » et toutes ses fiches seront définitivement supprimés.`
              : `Deck "${deckToDelete?.title || ""}" and all of its flashcards will be permanently deleted.`}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteDeckId(null)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="button"
              disabled={deletingDeck}
              onClick={handleConfirmDeleteDeck}
              className="btn-interactive min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {deletingDeck ? s.common.loading : isFr ? "Supprimer" : "Delete"}
            </button>
          </div>
        </div>
      </ModalContainer>

      {/* Add Card Modal */}
      <ModalContainer
        open={Boolean(addCardDeckId)}
        onClose={() => setAddCardDeckId(null)}
        title={isFr ? "Ajouter une fiche" : "Add Flashcard"}
        maxWidthClass="max-w-md"
      >
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isFr ? "Ajouter une fiche" : "Add Flashcard"}
        </h3>
        <form onSubmit={handleAddCard} className="mt-4 space-y-3">
          <textarea
            rows={2}
            required
            value={cardFront}
            onChange={(e) => setCardFront(e.target.value)}
            placeholder={isFr ? "Recto (question)" : "Front (question / prompt)"}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <textarea
            rows={3}
            required
            value={cardBack}
            onChange={(e) => setCardBack(e.target.value)}
            placeholder={isFr ? "Verso (réponse)" : "Back (answer)"}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <input
            type="text"
            value={cardHint}
            onChange={(e) => setCardHint(e.target.value)}
            placeholder={isFr ? "Indice (optionnel)" : "Hint (optional)"}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddCardDeckId(null)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={addingCard}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {addingCard ? s.common.loading : s.common.save}
            </button>
          </div>
        </form>
      </ModalContainer>

      {/* Edit Card Modal */}
      <ModalContainer
        open={Boolean(editingCard)}
        onClose={() => setEditingCard(null)}
        title={isFr ? "Modifier la fiche" : "Edit Flashcard"}
        maxWidthClass="max-w-md"
      >
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isFr ? "Modifier la fiche" : "Edit Flashcard"}
        </h3>
        <form onSubmit={handleSaveEditCard} className="mt-4 space-y-3">
          <textarea
            rows={2}
            required
            value={editCardFront}
            onChange={(e) => setEditCardFront(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <textarea
            rows={3}
            required
            value={editCardBack}
            onChange={(e) => setEditCardBack(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <input
            type="text"
            value={editCardHint}
            onChange={(e) => setEditCardHint(e.target.value)}
            placeholder={isFr ? "Indice (optionnel)" : "Hint (optional)"}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingCard(null)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={savingCard}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {savingCard ? s.common.loading : s.common.save}
            </button>
          </div>
        </form>
      </ModalContainer>

      {/* AI Generate Modal */}
      <ModalContainer
        open={Boolean(aiDeckId)}
        onClose={() => setAiDeckId(null)}
        title={isFr ? "Générer des fiches par IA" : "AI Flashcard Generator"}
        maxWidthClass="max-w-md"
      >
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isFr ? "Générer des fiches par IA" : "AI Flashcard Generator"}
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
          {isFr
            ? "Indiquez le chapitre exact pour générer des fiches ciblées."
            : "Specify a syllabus topic to generate exam-focused SM-2 cards."}
        </p>
        <form onSubmit={handleGenerateAi} className="mt-4 space-y-4">
          <input
            type="text"
            required
            value={aiTopic}
            onChange={(e) => setAiTopic(e.target.value)}
            placeholder={isFr ? "Ex : Équations différentielles" : "e.g. Hess's Law & Born-Haber Cycles"}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
              {isFr ? "Nombre de fiches :" : "Number of cards:"} {aiCount}
            </label>
            <input
              type="range"
              min={2}
              max={10}
              value={aiCount}
              onChange={(e) => setAiCount(Number(e.target.value))}
              className="mt-1 w-full accent-indigo-600"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAiDeckId(null)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={aiLoading}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {aiLoading ? s.common.loading : isFr ? "Générer" : "Generate"}
            </button>
          </div>
        </form>
      </ModalContainer>

      {/* AI PDF Import Modal */}
      <ModalContainer
        open={showPdfImport}
        onClose={() => setShowPdfImport(false)}
        title={isFr ? "Créer des fiches depuis un PDF" : "Create Flashcards from PDF"}
        maxWidthClass="max-w-md"
      >
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {isFr ? "Créer des fiches depuis un PDF (IA)" : "Create Flashcards from PDF (AI)"}
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
          {isFr
            ? "Importez votre cours (PDF ou TXT) pour générer automatiquement un paquet SM-2."
            : "Upload your notes (PDF or TXT) to automatically build an SM-2 flashcard deck."}
        </p>
        <form onSubmit={handleImportPdfFlashcards} className="mt-4 space-y-4">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center hover:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
            <FileUp className="h-6 w-6 text-indigo-600 dark:text-[#818CF8]" />
            <span className="mt-2 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {pdfFile
                ? `${pdfFile.name} (${Math.max(1, Math.round(pdfFile.size / 1024))} KB)`
                : isFr
                  ? "Choisir un PDF ou fichier texte"
                  : "Select a PDF or text file"}
            </span>
            <input
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
          <BottomSheetPicker
            label={isFr ? "Matière" : "Subject"}
            sheetTitle={isFr ? "Choisir la matière" : "Select Subject"}
            value={pdfSubject}
            searchable={state.settings.mergedSubjects.length > 6}
            searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
            icon={<BookOpen className="h-4 w-4" />}
            options={state.settings.mergedSubjects.map((sub) => ({ value: sub, label: sub }))}
            onSelect={setPdfSubject}
          />
          <BottomSheetPicker
            label={isFr ? "Paquet de destination" : "Destination deck"}
            sheetTitle={isFr ? "Paquet de destination" : "Destination deck"}
            value={pdfTargetDeckId}
            icon={<Layers className="h-4 w-4" />}
            options={[
              {
                value: "",
                label: isFr
                  ? "Créer un nouveau paquet automatiquement"
                  : "Create a new deck automatically",
              },
              ...state.decks.map((d) => ({
                value: d.id,
                label: isFr ? `Ajouter à : ${d.title}` : `Add to: ${d.title}`,
                subtitle: `${d.subject} · ${d.cards.length} ${isFr ? "fiches" : "cards"}`,
              })),
            ]}
            onSelect={setPdfTargetDeckId}
          />
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]">
              {isFr ? "Fiches à générer :" : "Cards to generate:"} {pdfCardCount}
            </label>
            <input
              type="range"
              min={3}
              max={12}
              value={pdfCardCount}
              onChange={(e) => setPdfCardCount(Number(e.target.value))}
              className="mt-1 w-full accent-indigo-600"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPdfImport(false)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={pdfImporting || !pdfFile}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {pdfImporting ? s.common.loading : isFr ? "Analyser & Générer" : "Analyze & Generate"}
            </button>
          </div>
        </form>
      </ModalContainer>

      {/* Inspect / Manage Cards Modal */}
      <ModalContainer
        open={Boolean(inspectedDeck)}
        onClose={() => setInspectDeckId(null)}
        title={inspectedDeck?.title || (isFr ? "Fiches" : "Cards")}
        maxWidthClass="max-w-xl"
      >
        {inspectedDeck && (
          <div className="flex max-h-[75dvh] flex-col">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {inspectedDeck.title}
              </h3>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setInspectDeckId(null)}
                className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {inspectedDeck.cards.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2 border-b border-slate-100 pb-3 dark:border-[#2D3748]">
                <button
                  type="button"
                  disabled={Boolean(exportingFormat)}
                  onClick={() => handleExportDeck(inspectedDeck, "pdf")}
                  className="btn-interactive inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-[#818CF8]"
                >
                  {exportingFormat === "pdf" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>{isFr ? "Exporter en PDF" : "Export as PDF"}</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(exportingFormat)}
                  onClick={() => handleExportDeck(inspectedDeck, "txt")}
                  className="btn-interactive inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                >
                  {exportingFormat === "txt" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileText className="h-3.5 w-3.5" />
                  )}
                  <span>{isFr ? "Exporter en fiche texte" : "Export as Text Sheet"}</span>
                </button>
              </div>
            )}
            <div className="flex-1 space-y-2.5 overflow-y-auto">
              {inspectedDeck.cards.map((card) => (
                <div
                  key={card.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs dark:border-[#2D3748]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white">{card.front}</p>
                    <p className="mt-1 text-slate-600 dark:text-[#94A3B8]">{card.back}</p>
                    <p className="mt-1 text-[11px] text-indigo-600 tabular-nums dark:text-[#818CF8]">
                      SM-2 · Reps: {card.repetitions} · Interval: {card.intervalDays}d · EF:{" "}
                      {card.easeFactor}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={isFr ? "Modifier la fiche" : "Edit card"}
                      onClick={() => openEditCard(inspectedDeck.id, card)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 dark:text-[#94A3B8] dark:hover:bg-[#1E2433]"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={isFr ? "Supprimer la fiche" : "Delete card"}
                      onClick={() => deleteCard(inspectedDeck.id, card.id)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-[#94A3B8] dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </ModalContainer>

      {/* Detailed SM-2 Statistics Modal */}
      <ResponsiveModal
        open={Boolean(statsDeck && statsDeckMetrics)}
        onClose={() => setStatsDeckId(null)}
        title={statsDeck?.title || (isFr ? "Statistiques SM-2" : "SM-2 Stats")}
        subtitle={
          statsDeck
            ? `${statsDeck.subject} · ${statsDeck.cards.length} ${isFr ? "fiches" : "cards"}`
            : undefined
        }
        maxWidthClass="max-w-lg"
      >
        {statsDeck && statsDeckMetrics && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl bg-emerald-50/80 p-3 dark:bg-emerald-950/30">
                <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  {isFr ? "Maîtrisées" : "Mastered"}
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                  {statsDeckMetrics.masteredCount}
                </p>
              </div>
              <div className="rounded-xl bg-indigo-50/80 p-3 dark:bg-indigo-950/30">
                <p className="text-[11px] font-semibold text-indigo-700 dark:text-[#818CF8]">
                  {isFr ? "En cours" : "In Progress"}
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                  {statsDeckMetrics.inProgressCount}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50/80 p-3 dark:bg-amber-950/30">
                <p className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  {isFr ? "À revoir" : "Due"}
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold text-amber-600 tabular-nums dark:text-[#FBBF24]">
                  {statsDeckMetrics.dueCount}
                </p>
              </div>
              <div className="rounded-xl bg-slate-100 p-3 dark:bg-[#1E2433]">
                <p className="text-[11px] font-semibold text-slate-600 dark:text-[#94A3B8]">
                  {isFr ? "Rétention" : "Retention"}
                </p>
                <p className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums dark:text-white">
                  {statsDeckMetrics.retentionRate !== null
                    ? `${statsDeckMetrics.retentionRate}%`
                    : "—"}
                </p>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-slate-200 p-3.5 text-xs dark:border-[#2D3748]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-[#E2E8F0]">
                  <CalendarClock className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                  {isFr ? "Prochaine révision :" : "Next review:"}
                </span>
                <span className="font-mono font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                  {formatNextReviewLabel(
                    statsDeckMetrics.nextReviewAt,
                    statsDeckMetrics.dueCount,
                    isFr
                  )}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 tabular-nums dark:text-[#94A3B8]">
                {isFr ? "Facteur de facilité moyen :" : "Average Ease Factor:"}{" "}
                <span className="font-mono font-semibold text-slate-800 dark:text-white">
                  {statsDeckMetrics.avgEaseFactor}
                </span>{" "}
                · {isFr ? "Intervalle moyen :" : "Avg interval:"}{" "}
                <span className="font-mono font-semibold text-slate-800 dark:text-white">
                  {statsDeckMetrics.avgIntervalDays}d
                </span>
              </p>
            </div>

            {/* 7-day SM-2 schedule forecast */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-slate-700 dark:text-[#E2E8F0]">
                {isFr ? "Charge prévue sur 7 jours" : "7-Day Review Forecast"}
              </p>
              <div className="grid grid-cols-7 gap-1.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
                {(() => {
                  const maxCount = Math.max(
                    1,
                    ...statsDeckMetrics.forecast7Days.map((d) => d.count)
                  );
                  return statsDeckMetrics.forecast7Days.map((bucket) => {
                    const barH = Math.max(8, Math.round((bucket.count / maxCount) * 48));
                    return (
                      <div key={bucket.dayOffset} className="flex flex-col items-center gap-1">
                        <span className="font-mono text-[10px] font-bold text-slate-600 tabular-nums dark:text-[#E2E8F0]">
                          {bucket.count}
                        </span>
                        <div className="flex h-12 w-full items-end justify-center">
                          <div
                            className={`w-4 rounded-t-md transition-all ${
                              bucket.dayOffset === 0 && bucket.count > 0
                                ? "bg-amber-500"
                                : bucket.count > 0
                                  ? "bg-indigo-600 dark:bg-[#818CF8]"
                                  : "bg-slate-200 dark:bg-[#1E2433]"
                            }`}
                            style={{ height: `${bucket.count > 0 ? barH : 4}px` }}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-[#94A3B8]">
                          {bucket.label}
                        </span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>

            {statsDeck.cards.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-700 dark:text-[#E2E8F0]">
                  {isFr ? "Détail par fiche" : "Per-Card SM-2 State"}
                </p>
                <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
                  {statsDeck.cards.map((card) => {
                    const tier = classifySm2Card(card);
                    const tierLabel =
                      tier === "mastered"
                        ? isFr
                          ? "Maîtrisée"
                          : "Mastered"
                        : tier === "in_progress"
                          ? isFr
                            ? "En cours"
                            : "In Progress"
                          : isFr
                            ? "À revoir"
                            : "Due";
                    const tierCls =
                      tier === "mastered"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : tier === "in_progress"
                          ? "text-indigo-600 dark:text-[#818CF8]"
                          : "text-amber-600 dark:text-[#FBBF24]";
                    return (
                      <div
                        key={card.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-[#2D3748]"
                      >
                        <span className="min-w-0 flex-1 truncate font-medium text-slate-800 dark:text-white">
                          {card.front}
                        </span>
                        <span className={`shrink-0 font-mono text-[11px] font-semibold tabular-nums ${tierCls}`}>
                          {tierLabel} · {card.intervalDays}d · EF {card.easeFactor}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={statsDeck.cards.length === 0}
                onClick={() => {
                  const targetId = statsDeck.id;
                  setStatsDeckId(null);
                  navigate(`/flashcards/review/${targetId}`);
                }}
                className="btn-interactive min-h-[48px] w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {statsDeckMetrics.dueCount > 0
                  ? isFr
                    ? `Réviser maintenant (${statsDeckMetrics.dueCount} dues)`
                    : `Study Due Cards (${statsDeckMetrics.dueCount})`
                  : isFr
                    ? "Lancer une session libre"
                    : "Practice Deck"}
              </button>
              {statsDeck.cards.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={Boolean(exportingFormat)}
                    onClick={() => handleExportDeck(statsDeck, "pdf")}
                    className="btn-interactive inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-[#818CF8]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{isFr ? "Exporter en PDF" : "Export PDF"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(exportingFormat)}
                    onClick={() => handleExportDeck(statsDeck, "txt")}
                    className="btn-interactive inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>{isFr ? "Exporter en fiche texte" : "Export Text"}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* Share Deck Modal */}
      {shareDeck && (
        <ShareResourceModal
          open={Boolean(shareDeck)}
          onClose={() => setShareDeckId(null)}
          resourceType="flashcard_deck"
          resourceId={shareDeck.id}
          resourceTitle={shareDeck.title}
          resourceSubtitle={`${shareDeck.subject} · ${shareDeck.cards.length} ${isFr ? "fiches" : "cards"}`}
        />
      )}

      {/* Deck Export Sheet */}
      <ResponsiveModal
        open={Boolean(exportSheetDeck)}
        onClose={() => setExportSheetDeckId(null)}
        title={isFr ? "Exporter la fiche de révision" : "Export Study Sheet"}
        subtitle={
          exportSheetDeck
            ? `${exportSheetDeck.title} · ${exportSheetDeck.cards.length} ${isFr ? "fiches" : "cards"} · ${
                isFr ? "Disponible hors-ligne" : "Works offline"
              }`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {exportSheetDeck && (
          <div className="space-y-3">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8]">
              {isFr
                ? "Choisissez votre format : titre, date, questions (recto) et réponses (verso) inclus. Sur Android, la fiche est sauvegardée localement puis prête à partager."
                : "Choose your format: includes title, export date, prompts, and answers. On Android, files are stored locally and ready to share."}
            </p>
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExportDeck(exportSheetDeck, "pdf")}
              className="btn-interactive flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl bg-indigo-600 px-4 py-3 text-left text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <span className="flex items-center gap-2.5">
                {exportingFormat === "pdf" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{isFr ? "Exporter en PDF" : "Export as PDF"}</span>
              </span>
              <span className="font-mono text-xs opacity-85">.pdf</span>
            </button>
            <button
              type="button"
              disabled={Boolean(exportingFormat)}
              onClick={() => handleExportDeck(exportSheetDeck, "txt")}
              className="btn-interactive flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            >
              <span className="flex items-center gap-2.5">
                {exportingFormat === "txt" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                <span>{isFr ? "Exporter en fiche texte" : "Export as Text Sheet"}</span>
              </span>
              <span className="font-mono text-xs text-slate-500 dark:text-[#94A3B8]">.txt</span>
            </button>
          </div>
        )}
      </ResponsiveModal>
    </PullToRefresh>
  );
};

export const FlashcardReviewView: React.FC<{ deckId: string }> = ({ deckId }) => {
  const { state, goBack, reviewCard } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const deck = state.decks.find((d) => d.id === deckId);

  const initialQueue = useMemo(() => {
    if (!deck) return [];
    const due = deck.cards.filter((c) => Sm2Engine.isDue(c));
    return (due.length > 0 ? due : deck.cards).map((c) => c.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckId]);

  const [queueIds, setQueueIds] = useState<string[]>(initialQueue);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [mode, setMode] = useState<ReviewMode>("flashcard");
  const [speaking, setSpeaking] = useState(false);
  const [swipeDirHint, setSwipeDirHint] = useState<"left" | "right" | null>(null);
  const draggingRef = useRef(false);

  // QCM mode state
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

  // Write mode state
  const [typedAnswer, setTypedAnswer] = useState("");
  const [typedChecked, setTypedChecked] = useState<boolean | null>(null);

  useEffect(() => {
    return () => {
      if (isCapacitorNative()) {
        TextToSpeech.stop().catch(() => {});
      } else if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const currentCardId = queueIds[0];
  const currentCard = deck?.cards.find((c) => c.id === currentCardId);
  const totalSession = reviewedCount + queueIds.length;
  const progressPct = totalSession > 0 ? Math.round((reviewedCount / totalSession) * 100) : 100;

  const qcmChoices = useMemo(() => {
    if (!currentCard || !deck) return [];
    const others = deck.cards
      .filter((c) => c.id !== currentCard.id && c.back.trim() !== currentCard.back.trim())
      .map((c) => c.back.trim());
    const fallbackDistractors = isFr
      ? [
          "Aucune de ces réponses",
          "Loi de conservation inversée",
          "Hypothèse non vérifiée",
        ]
      : [
          "None of the above",
          "Inverse conservation principle",
          "Unverified auxiliary lemma",
        ];
    const pool = [...others, ...fallbackDistractors].slice(0, 3);
    const items = [currentCard.back.trim(), ...pool];
    // Deterministic sort per card + queue position
    return items.sort((a, b) => (a + currentCard.id).localeCompare(b + currentCard.id));
  }, [currentCard, deck, isFr]);

  if (!deck) {
    return <PageHeader title="Deck not found" onBack={goBack} />;
  }

  const stopSpeech = () => {
    setSpeaking(false);
    if (isCapacitorNative()) {
      TextToSpeech.stop().catch(() => {});
    } else if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const handleToggleSpeak = async (e: React.MouseEvent, text: string) => {
    e.stopPropagation();
    if (speaking) {
      stopSpeech();
      return;
    }
    const cleanText = text.replace(/\*\*/g, "").trim();
    if (!cleanText) return;
    setSpeaking(true);
    if (isCapacitorNative()) {
      try {
        await TextToSpeech.speak({
          text: cleanText,
          lang: isFr ? "fr-FR" : "en-US",
          rate: 0.96,
        });
      } catch {
        // Fallback if Android TTS engine unavailable
      } finally {
        setSpeaking(false);
      }
      return;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = isFr ? "fr-FR" : "en-US";
      utter.onend = () => setSpeaking(false);
      utter.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utter);
    } else {
      setSpeaking(false);
    }
  };

  const handleGrade = (quality: number) => {
    if (!currentCard) return;
    stopSpeech();
    triggerHaptic(12);
    reviewCard(deck.id, currentCard.id, quality);
    setFlipped(false);
    setShowHint(false);
    setSelectedChoice(null);
    setTypedAnswer("");
    setTypedChecked(null);
    setSwipeDirHint(null);
    setReviewedCount((n) => n + 1);
    setQueueIds((prev) => {
      const rest = prev.slice(1);
      if (quality < 3) return [...rest, currentCard.id];
      return rest;
    });
  };

  if (!currentCard) {
    const updatedStats = computeSm2DeckStats(deck.cards, isFr);
    return (
      <div className="mx-auto max-w-lg space-y-6 py-8 text-center">
        <PageHeader
          title={deck.title}
          subtitle={isFr ? "Bilan de session SM-2" : "SM-2 Session Summary"}
          onBack={goBack}
        />
        <MindoraCard className="space-y-4 p-6 sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {isFr ? "Session SM-2 terminée !" : "SM-2 Review Complete!"}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {isFr
              ? `Vous avez révisé ${reviewedCount} fiche(s). Vos intervalles SuperMemo-2 sont mis à jour.`
              : `You completed ${reviewedCount} review(s). SuperMemo-2 intervals have been scheduled.`}
          </p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-xl bg-emerald-50/80 p-2.5 dark:bg-emerald-950/30">
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                {isFr ? "Maîtrisées" : "Mastered"}
              </p>
              <p className="font-mono text-base font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                {updatedStats.masteredCount}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50/80 p-2.5 dark:bg-indigo-950/30">
              <p className="font-semibold text-indigo-700 dark:text-[#818CF8]">
                {isFr ? "En cours" : "Learning"}
              </p>
              <p className="font-mono text-base font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                {updatedStats.inProgressCount}
              </p>
            </div>
            <div className="rounded-xl bg-slate-100 p-2.5 dark:bg-[#1E2433]">
              <p className="font-semibold text-slate-600 dark:text-[#94A3B8]">
                {isFr ? "Rétention" : "Retention"}
              </p>
              <p className="font-mono text-base font-bold text-slate-900 tabular-nums dark:text-white">
                {updatedStats.retentionRate !== null ? `${updatedStats.retentionRate}%` : "—"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={goBack}
            className="btn-interactive min-h-[48px] w-full rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            {isFr ? "Retour aux paquets" : "Back to Decks"}
          </button>
        </MindoraCard>
      </div>
    );
  }

  const ratings = [
    { q: 1, label: isFr ? "À revoir" : "Again", cls: "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300" },
    { q: 3, label: isFr ? "Difficile" : "Hard", cls: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300" },
    { q: 4, label: isFr ? "Bien" : "Good", cls: "border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300" },
    { q: 5, label: isFr ? "Facile" : "Easy", cls: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" },
  ];

  const activeTextToRead = flipped ? currentCard.back : currentCard.front;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader
        title={deck.title}
        subtitle={`${reviewedCount} ${isFr ? "révisées" : "reviewed"} · ${queueIds.length} ${isFr ? "restantes" : "left"}`}
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={(e) => handleToggleSpeak(e, activeTextToRead)}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              speaking
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            }`}
          >
            {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span>{speaking ? (isFr ? "Stop" : "Stop") : (isFr ? "Écouter" : "Listen")}</span>
          </button>
        }
      />

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "flashcard" as const, icon: Layers, label: "Flashcard" },
            { id: "qcm" as const, icon: ListChecks, label: isFr ? "QCM" : "Quiz" },
            { id: "write" as const, icon: Keyboard, label: isFr ? "Écriture" : "Write" },
          ]
        ).map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setFlipped(false);
                setSelectedChoice(null);
                setTypedAnswer("");
                setTypedChecked(null);
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      <ProgressBar value={progressPct} />

      {mode === "flashcard" && (
        <>
          <div className="perspective-1000 relative overflow-hidden rounded-3xl">
            {swipeDirHint && (
              <div
                className={`pointer-events-none absolute inset-x-4 top-3 z-20 flex justify-between text-xs font-bold ${
                  swipeDirHint === "left" ? "text-rose-600" : "text-emerald-600"
                }`}
              >
                <span className={swipeDirHint === "left" ? "opacity-100" : "opacity-0"}>
                  ← {isFr ? "À revoir" : "Again"}
                </span>
                <span className={swipeDirHint === "right" ? "opacity-100" : "opacity-0"}>
                  {isFr ? "Bien maîtrisé" : "Good"} →
                </span>
              </div>
            )}
            <motion.div
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.45}
              onDragStart={() => {
                draggingRef.current = true;
              }}
              onDrag={(_, info) => {
                if (info.offset.x < -45) setSwipeDirHint("left");
                else if (info.offset.x > 45) setSwipeDirHint("right");
                else setSwipeDirHint(null);
              }}
              onDragEnd={(_, info) => {
                setSwipeDirHint(null);
                setTimeout(() => {
                  draggingRef.current = false;
                }, 40);
                if (info.offset.x < -90) {
                  handleGrade(1);
                } else if (info.offset.x > 90) {
                  handleGrade(4);
                }
              }}
              onClick={() => {
                if (draggingRef.current) return;
                triggerHaptic(8);
                setFlipped((f) => !f);
              }}
              className={`grid min-h-[280px] cursor-pointer transition-transform duration-500 transform-style-3d ${
                flipped ? "rotate-y-180" : ""
              }`}
            >
              {/* Front (CSS Grid overlap avoids inset-0 text clipping) */}
              <div className="col-start-1 row-start-1 backface-hidden flex max-h-[420px] flex-col justify-between overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2D3748] dark:bg-[#131824] sm:p-7">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                  <span>{isFr ? "RECTO · QUESTION" : "FRONT · PROMPT"}</span>
                  <span>
                    Reps: {currentCard.repetitions} · EF {currentCard.easeFactor}
                  </span>
                </div>
                <p className="my-5 whitespace-pre-wrap break-words text-center font-display text-lg font-bold leading-relaxed text-slate-900 dark:text-white sm:text-2xl">
                  {currentCard.front}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  {currentCard.hint ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowHint((h) => !h);
                      }}
                      className="font-semibold text-amber-600 hover:underline dark:text-amber-400"
                    >
                      {showHint ? currentCard.hint : isFr ? "Afficher l'indice" : "Show hint"}
                    </button>
                  ) : (
                    <span />
                  )}
                  <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                    <RotateCw className="h-3.5 w-3.5" />
                    {isFr ? "Toucher pour retourner · Glisser ←/→" : "Tap to flip · Swipe ←/→"}
                  </span>
                </div>
              </div>

              {/* Back */}
              <div className="col-start-1 row-start-1 backface-hidden rotate-y-180 flex max-h-[420px] flex-col justify-between overflow-y-auto rounded-3xl border border-indigo-200 bg-indigo-50/40 p-6 shadow-sm dark:border-indigo-800 dark:bg-indigo-950/30 sm:p-7">
                <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <span>{isFr ? "VERSO · RÉPONSE" : "BACK · ANSWER"}</span>
                  <span>
                    {isFr ? "Intervalle actuel :" : "Current interval:"} {currentCard.intervalDays}d
                  </span>
                </div>
                <p className="my-5 whitespace-pre-wrap break-words text-center font-display text-base font-semibold leading-relaxed text-slate-900 dark:text-white sm:text-xl">
                  {currentCard.back}
                </p>
                <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                  {isFr ? "Évaluez votre rappel ci-dessous ou glissez ←/→" : "Rate your recall below or swipe ←/→"}
                </p>
              </div>
            </motion.div>
          </div>

          {flipped ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {ratings.map((r) => {
                const preview = Sm2Engine.update(currentCard, r.q);
                return (
                  <button
                    key={r.q}
                    type="button"
                    onClick={() => handleGrade(r.q)}
                    className={`btn-interactive min-h-[48px] rounded-2xl border p-3 text-center transition hover:opacity-90 ${r.cls}`}
                  >
                    <p className="text-sm font-bold">{r.label}</p>
                    <p className="mt-0.5 font-mono text-[11px] tabular-nums opacity-85">
                      {preview.intervalDays}d
                    </p>
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setFlipped(true);
              }}
              className="btn-interactive min-h-[48px] w-full rounded-2xl bg-indigo-600 py-3.5 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {isFr ? "Afficher la réponse" : "Show Answer"}
            </button>
          )}
        </>
      )}

      {mode === "qcm" && (
        <MindoraCard className="space-y-4 p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
            {isFr ? "Choix multiple" : "Multiple Choice"}
          </p>
          <p className="font-display text-lg font-bold leading-relaxed text-slate-900 dark:text-white">
            {currentCard.front}
          </p>
          <div className="space-y-2.5">
            {qcmChoices.map((choice) => {
              const isCorrect = choice === currentCard.back.trim();
              const isPicked = selectedChoice === choice;
              let cls =
                "border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]";
              if (selectedChoice) {
                if (isCorrect) {
                  cls =
                    "border-emerald-500 bg-emerald-50 font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200";
                } else if (isPicked) {
                  cls =
                    "border-rose-500 bg-rose-50 font-semibold text-rose-800 dark:bg-rose-950/40 dark:text-rose-200";
                }
              }
              return (
                <button
                  key={choice}
                  type="button"
                  disabled={Boolean(selectedChoice)}
                  onClick={() => {
                    triggerHaptic(10);
                    setSelectedChoice(choice);
                  }}
                  className={`min-h-[48px] w-full rounded-xl border px-4 py-3 text-left text-sm transition active:scale-[0.99] ${cls}`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
          {selectedChoice && (
            <button
              type="button"
              onClick={() => handleGrade(selectedChoice === currentCard.back.trim() ? 4 : 1)}
              className="btn-interactive min-h-[48px] w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {isFr ? "Fiche suivante" : "Next Card"}
            </button>
          )}
        </MindoraCard>
      )}

      {mode === "write" && (
        <MindoraCard className="space-y-4 p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
            {isFr ? "Rappel actif écrit" : "Typed Active Recall"}
          </p>
          <p className="font-display text-lg font-bold leading-relaxed text-slate-900 dark:text-white">
            {currentCard.front}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!typedAnswer.trim()) return;
              setTypedChecked(checkTypedMatch(typedAnswer, currentCard.back));
            }}
            className="space-y-3"
          >
            <textarea
              rows={3}
              disabled={typedChecked !== null}
              value={typedAnswer}
              onChange={(e) => setTypedAnswer(e.target.value)}
              placeholder={isFr ? "Saisissez votre réponse..." : "Type your answer..."}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
            {typedChecked === null ? (
              <button
                type="submit"
                disabled={!typedAnswer.trim()}
                className="btn-interactive min-h-[48px] w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Vérifier ma réponse" : "Check Answer"}
              </button>
            ) : (
              <div className="space-y-3">
                <div
                  className={`rounded-xl border p-3.5 text-xs ${
                    typedChecked
                      ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                      : "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
                  }`}
                >
                  <p className="font-bold">
                    {typedChecked
                      ? isFr
                        ? "Bien joué ! Réponse validée :"
                        : "Great recall! Official answer:"
                      : isFr
                        ? "Réponse attendue :"
                        : "Expected answer:"}
                  </p>
                  <p className="mt-1 text-sm">{currentCard.back}</p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {ratings.map((r) => {
                    const preview = Sm2Engine.update(currentCard, r.q);
                    return (
                      <button
                        key={r.q}
                        type="button"
                        onClick={() => handleGrade(r.q)}
                        className={`btn-interactive min-h-[48px] rounded-2xl border p-3 text-center transition hover:opacity-90 ${r.cls}`}
                      >
                        <p className="text-sm font-bold">{r.label}</p>
                        <p className="mt-0.5 font-mono text-[11px] tabular-nums opacity-85">
                          {preview.intervalDays}d
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </form>
        </MindoraCard>
      )}
    </div>
  );
};
