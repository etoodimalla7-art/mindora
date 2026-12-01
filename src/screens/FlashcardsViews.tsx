import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, Sm2Engine } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  MindoraCard,
  ModalContainer,
  PageHeader,
  ProgressBar,
} from "../components/MindoraComponents";
import { triggerHaptic } from "../utils/feedback";

export const FlashcardsListView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    createDeck,
    addCard,
    deleteCard,
    generateAiFlashcards,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [showCreateDeck, setShowCreateDeck] = useState(false);
  const [deckTitle, setDeckTitle] = useState("");
  const [deckSubject, setDeckSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [deckDesc, setDeckDesc] = useState("");
  const [creatingDeck, setCreatingDeck] = useState(false);

  const [addCardDeckId, setAddCardDeckId] = useState<string | null>(null);
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");
  const [cardHint, setCardHint] = useState("");

  const [aiDeckId, setAiDeckId] = useState<string | null>(null);
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState(5);
  const [aiLoading, setAiLoading] = useState(false);

  const [inspectDeckId, setInspectDeckId] = useState<string | null>(null);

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

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCardDeckId || !cardFront.trim() || !cardBack.trim()) return;
    addCard(addCardDeckId, cardFront, cardBack, cardHint);
    setCardFront("");
    setCardBack("");
    setCardHint("");
    setAddCardDeckId(null);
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

  const inspectedDeck = state.decks.find((d) => d.id === inspectDeckId);

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.learn.flashcards}
        subtitle={s.learn.flashcardsDesc}
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => setShowCreateDeck(true)}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            <Plus className="h-4 w-4" />
            <span>{isFr ? "Nouveau paquet" : "New Deck"}</span>
          </button>
        }
      />

      {state.decks.length === 0 ? (
        <EmptyState
          illustration="flashcards"
          title={isFr ? "Aucun paquet" : "No flashcard decks"}
          description={s.learn.flashcardsDesc}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {state.decks.map((deck) => {
            const dueCount = deck.cards.filter((c) => Sm2Engine.isDue(c)).length;
            return (
              <MindoraCard key={deck.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-indigo-600 dark:text-indigo-400">{deck.subject}</span>
                    <span
                      className={`font-mono tabular-nums ${
                        dueCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600"
                      }`}
                    >
                      {dueCount} {isFr ? "dues" : "due"} · {deck.cards.length}{" "}
                      {isFr ? "fiches" : "cards"}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {deck.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {deck.description}
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={deck.cards.length === 0}
                    onClick={() => navigate(`/flashcards/review/${deck.id}`)}
                    className="btn-interactive min-h-[44px] w-full rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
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
                      className="btn-interactive min-h-[40px] flex-1 rounded-xl border border-slate-200 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                    >
                      + {isFr ? "Fiche" : "Add Card"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiDeckId(deck.id)}
                      className="btn-interactive inline-flex min-h-[40px] flex-1 items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 py-1.5 font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-[#FBBF24]"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>AI</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInspectDeckId(deck.id)}
                      aria-label={isFr ? "Voir les fiches" : "Manage cards"}
                      className="btn-interactive inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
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
            value={deckTitle}
            onChange={(e) => setDeckTitle(e.target.value)}
            placeholder={isFr ? "Titre du paquet" : "Deck title"}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <select
            value={deckSubject}
            onChange={(e) => setDeckSubject(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          >
            {state.settings.mergedSubjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={deckDesc}
            onChange={(e) => setDeckDesc(e.target.value)}
            placeholder={isFr ? "Description courte" : "Short description"}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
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
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {s.common.save}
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

      {/* Inspect / Manage Cards Modal */}
      <ModalContainer
        open={Boolean(inspectedDeck)}
        onClose={() => setInspectDeckId(null)}
        title={inspectedDeck?.title || (isFr ? "Fiches" : "Cards")}
        maxWidthClass="max-w-xl"
      >
        {inspectedDeck && (
          <div className="flex max-h-[75vh] flex-col">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {inspectedDeck.title}
              </h3>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setInspectDeckId(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto">
              {inspectedDeck.cards.map((card) => (
                <div
                  key={card.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 p-3 text-xs dark:border-[#2D3748]"
                >
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{card.front}</p>
                    <p className="mt-1 text-slate-600 dark:text-[#94A3B8]">{card.back}</p>
                    <p className="mt-1 text-[11px] text-indigo-600 tabular-nums dark:text-[#818CF8]">
                      SM-2 · Reps: {card.repetitions} · Interval: {card.intervalDays}d · EF:{" "}
                      {card.easeFactor}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={isFr ? "Supprimer la fiche" : "Delete card"}
                    onClick={() => deleteCard(inspectedDeck.id, card.id)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </ModalContainer>
    </div>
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

  if (!deck) {
    return <PageHeader title="Deck not found" onBack={goBack} />;
  }

  const currentCardId = queueIds[0];
  const currentCard = deck.cards.find((c) => c.id === currentCardId);
  const totalSession = reviewedCount + queueIds.length;
  const progressPct = totalSession > 0 ? Math.round((reviewedCount / totalSession) * 100) : 100;

  const handleGrade = (quality: number) => {
    if (!currentCard) return;
    triggerHaptic(12);
    reviewCard(deck.id, currentCard.id, quality);
    setFlipped(false);
    setShowHint(false);
    setReviewedCount((n) => n + 1);
    setQueueIds((prev) => {
      const rest = prev.slice(1);
      // Re-queue failed ("Again") card once in session for immediate reinforcement
      if (quality < 3) return [...rest, currentCard.id];
      return rest;
    });
  };

  if (!currentCard) {
    return (
      <div className="mx-auto max-w-lg space-y-6 py-8 text-center">
        <PageHeader title={deck.title} onBack={goBack} />
        <MindoraCard className="p-8">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {isFr ? "Session SM-2 terminée !" : "SM-2 Review Complete!"}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {isFr
              ? `Vous avez révisé ${reviewedCount} fiche(s). Vos intervalles SuperMemo-2 sont mis à jour.`
              : `You completed ${reviewedCount} review(s). SuperMemo-2 intervals have been scheduled.`}
          </p>
          <button
            type="button"
            onClick={goBack}
            className="mt-6 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={deck.title}
        subtitle={`${reviewedCount} ${isFr ? "révisées" : "reviewed"} · ${queueIds.length} ${isFr ? "restantes" : "left"}`}
        onBack={goBack}
      />

      <ProgressBar value={progressPct} />

      <div className="perspective-1000">
        <div
          onClick={() => {
            triggerHaptic(8);
            setFlipped((f) => !f);
          }}
          className={`relative min-h-[280px] cursor-pointer transition-transform duration-500 transform-style-3d ${
            flipped ? "rotate-y-180" : ""
          }`}
        >
          {/* Front */}
          <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>{isFr ? "RECTO · QUESTION" : "FRONT · PROMPT"}</span>
              <span>
                Reps: {currentCard.repetitions} · EF {currentCard.easeFactor}
              </span>
            </div>
            <p className="my-auto text-center font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
              {currentCard.front}
            </p>
            <div className="flex items-center justify-between text-xs text-slate-500">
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
                {isFr ? "Cliquer pour retourner" : "Tap card to flip"}
              </span>
            </div>
          </div>

          {/* Back */}
          <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border border-indigo-200 bg-indigo-50/40 p-7 shadow-sm dark:border-indigo-800 dark:bg-indigo-950/30">
            <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              <span>{isFr ? "VERSO · RÉPONSE" : "BACK · ANSWER"}</span>
              <span>
                {isFr ? "Intervalle actuel :" : "Current interval:"} {currentCard.intervalDays}d
              </span>
            </div>
            <p className="my-auto whitespace-pre-wrap text-center font-display text-lg font-semibold text-slate-900 dark:text-white sm:text-xl">
              {currentCard.back}
            </p>
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">
              {isFr ? "Évaluez votre rappel ci-dessous" : "Rate your recall quality below"}
            </p>
          </div>
        </div>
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
    </div>
  );
};
