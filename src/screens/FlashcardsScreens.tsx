import React, { useMemo, useState } from "react";
import { CheckCircle2, Layers, Plus, RotateCw, Sparkles } from "lucide-react";
import {
  AppBadge,
  AppEmptyState,
  AppSurface,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { SeedCatalog } from "../data/seedCatalog";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";
import { isCardDue } from "../utils/sm2";

export const FlashcardsScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ onNavigate, onBack }) => {
  const { state, createDeck, addFlashcard, generateFlashcardsForDeck } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  const [newDeckOpen, setNewDeckOpen] = useState(false);
  const [deckTitle, setDeckTitle] = useState("");
  const [deckSubject, setDeckSubject] = useState("Mathematics");
  const [deckDesc, setDeckDesc] = useState("");

  const [addCardDeckId, setAddCardDeckId] = useState<string | null>(null);
  const [cardFront, setCardFront] = useState("");
  const [cardBack, setCardBack] = useState("");

  const subjects = Object.keys(SeedCatalog.subjectTopics);

  const handleCreateDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim()) return;
    createDeck(deckTitle, deckSubject, deckDesc);
    setDeckTitle("");
    setDeckDesc("");
    setNewDeckOpen(false);
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addCardDeckId || !cardFront.trim() || !cardBack.trim()) return;
    addFlashcard(addCardDeckId, cardFront, cardBack);
    setCardFront("");
    setCardBack("");
    setAddCardDeckId(null);
  };

  return (
    <div className="pb-8">
      <MindoraTopBar
        title={s.flashcards}
        onBack={onBack}
        rightContent={
          <button
            type="button"
            onClick={() => setNewDeckOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? "Nouveau paquet" : "New Deck"}</span>
          </button>
        }
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {state.decks.length === 0 ? (
          <AppEmptyState
            icon={<Layers className="w-6 h-6" />}
            title={isFr ? "Aucun paquet de flashcards" : "No flashcard decks yet"}
            description={
              isFr ? "Crée un paquet ou génère des cartes SM-2 avec l'IA." : "Create a deck to start SM-2 spaced repetition."
            }
            actionLabel={isFr ? "Créer un paquet" : "New Deck"}
            onAction={() => setNewDeckOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.decks.map((deck) => {
              const dueCount = deck.cards.filter((c) => isCardDue(c)).length;
              return (
                <AppSurface key={deck.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <AppBadge label={deck.subject} tone="primary" />
                      <AppBadge
                        label={`${dueCount} ${isFr ? "à revoir" : "due"} / ${deck.cards.length}`}
                        tone={dueCount > 0 ? "warning" : "success"}
                      />
                    </div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 pt-1">
                      {deck.title}
                    </h3>
                    {deck.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{deck.description}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={deck.cards.length === 0}
                      onClick={() => onNavigate({ name: "flashcards-review", deckId: deck.id })}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-semibold transition"
                    >
                      {isFr ? "Réviser" : "Review"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddCardDeckId(deck.id)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      {isFr ? "+ Carte" : "+ Card"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void generateFlashcardsForDeck(deck.id, deck.subject)}
                      className="px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 text-xs font-semibold text-indigo-700 dark:text-indigo-300 inline-flex items-center gap-1 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isFr ? "Générer 3 cartes" : "AI Generate 3"}</span>
                    </button>
                  </div>
                </AppSurface>
              );
            })}
          </div>
        )}
      </div>

      {/* New Deck Modal */}
      {newDeckOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateDeck}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              {isFr ? "Créer un paquet" : "Create Flashcard Deck"}
            </h3>
            <input
              type="text"
              required
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              placeholder={isFr ? "Titre du paquet" : "Deck title"}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            <select
              value={deckSubject}
              onChange={(e) => setDeckSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={deckDesc}
              onChange={(e) => setDeckDesc(e.target.value)}
              placeholder={isFr ? "Description (optionnel)" : "Description (optional)"}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewDeckOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                {s.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                {s.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Card Modal */}
      {addCardDeckId && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddCard}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              {isFr ? "Ajouter une flashcard" : "Add Flashcard"}
            </h3>
            <textarea
              rows={2}
              required
              value={cardFront}
              onChange={(e) => setCardFront(e.target.value)}
              placeholder={isFr ? "Recto (Question / Formule)" : "Front (Prompt / Formula)"}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={3}
              required
              value={cardBack}
              onChange={(e) => setCardBack(e.target.value)}
              placeholder={isFr ? "Verso (Réponse)" : "Back (Answer)"}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddCardDeckId(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                {s.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                {s.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const FlashcardReviewScreen: React.FC<{
  deckId: string;
  onBack: () => void;
  onCelebrate: () => void;
}> = ({ deckId, onBack, onCelebrate }) => {
  const { state, reviewFlashcard } = useMindora();
  const isFr = state.language === "fr";
  const deck = state.decks.find((d) => d.id === deckId);
  const [flipped, setFlipped] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [reviewedInSession, setReviewedInSession] = useState(0);

  const reviewQueue = useMemo(() => {
    if (!deck) return [];
    const due = deck.cards.filter((c) => isCardDue(c));
    return due.length > 0 ? due : deck.cards;
  }, [deck]);

  if (!deck) {
    return (
      <div>
        <MindoraTopBar title="Review" onBack={onBack} />
        <div className="p-6 text-center text-sm text-slate-500">Deck not found.</div>
      </div>
    );
  }

  const done = cursor >= reviewQueue.length;
  const activeCard = !done ? reviewQueue[cursor] : null;

  const rate = (quality: number) => {
    if (!activeCard) return;
    reviewFlashcard(deck.id, activeCard.id, quality);
    setReviewedInSession((n) => n + 1);
    setFlipped(false);
    if (cursor + 1 >= reviewQueue.length) {
      onCelebrate();
    }
    setCursor((c) => c + 1);
  };

  return (
    <div className="pb-8">
      <MindoraTopBar title={deck.title} onBack={onBack} />
      <div className="max-w-xl mx-auto px-4 pt-6 space-y-5">
        {done || !activeCard ? (
          <AppSurface className="p-8 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {isFr ? "Session de révision terminée !" : "Review session complete!"}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {isFr
                ? `${reviewedInSession} cartes mises à jour avec l'algorithme SM-2.`
                : `${reviewedInSession} cards updated using SM-2 spaced repetition.`}
            </p>
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
            >
              {isFr ? "Retour aux paquets" : "Back to Decks"}
            </button>
          </AppSurface>
        ) : (
          <>
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>
                {isFr ? "Carte" : "Card"} {cursor + 1} / {reviewQueue.length}
              </span>
              <span className="tabular-nums">
                EF {activeCard.easeFactor.toFixed(2)} · {activeCard.intervalDays}d
              </span>
            </div>

            <AppSurface
              onClick={() => setFlipped((f) => !f)}
              className="p-7 sm:p-10 min-h-[250px] flex flex-col items-center justify-center text-center gap-4"
            >
              <AppBadge label={flipped ? (isFr ? "Réponse" : "Answer") : (isFr ? "Question" : "Prompt")} tone={flipped ? "success" : "primary"} />
              <div className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 whitespace-pre-wrap leading-relaxed">
                {flipped ? activeCard.back : activeCard.front}
              </div>
              <div className="text-xs text-slate-400 inline-flex items-center gap-1 pt-2">
                <RotateCw className="w-3.5 h-3.5" />
                <span>{isFr ? "Cliquer pour retourner" : "Click card to flip"}</span>
              </div>
            </AppSurface>

            {flipped ? (
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => rate(1)}
                  className="py-3 px-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 font-semibold text-sm transition active:scale-95"
                >
                  {isFr ? "Difficile (1j)" : "Hard (1d)"}
                </button>
                <button
                  type="button"
                  onClick={() => rate(3)}
                  className="py-3 px-3 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-semibold text-sm transition active:scale-95"
                >
                  {isFr ? "Correct (3)" : "Good (3)"}
                </button>
                <button
                  type="button"
                  onClick={() => rate(5)}
                  className="py-3 px-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-semibold text-sm transition active:scale-95"
                >
                  {isFr ? "Facile (5)" : "Easy (5)"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition"
              >
                {isFr ? "Afficher la réponse" : "Show Answer"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
