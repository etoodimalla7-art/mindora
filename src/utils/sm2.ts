import type { Flashcard } from "../types/mindora";

/**
 * SuperMemo 2 (SM-2) spaced repetition engine matching MindoraModels.kt and backend sm2.py.
 */
export function updateCardSm2(
  card: Flashcard,
  quality: number,
  nowMillis: number = Date.now()
): Flashcard {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  const rawEase = card.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  const newEase = Math.round(Math.max(1.3, rawEase) * 100) / 100;

  let newReps: number;
  let newInterval: number;

  if (q < 3) {
    newReps = 0;
    newInterval = 1;
  } else {
    newReps = card.repetitions + 1;
    if (newReps === 1) {
      newInterval = 1;
    } else if (newReps === 2) {
      newInterval = 6;
    } else {
      newInterval = Math.max(1, Math.round(card.intervalDays * newEase));
    }
  }

  return {
    ...card,
    easeFactor: newEase,
    intervalDays: newInterval,
    repetitions: newReps,
    nextReviewAtMillis: nowMillis + newInterval * 86_400_000,
  };
}

export function isCardDue(card: Flashcard, nowMillis: number = Date.now()): boolean {
  return card.nextReviewAtMillis <= nowMillis;
}
