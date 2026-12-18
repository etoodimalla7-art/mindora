import { Sm2Engine, type Flashcard, type FlashcardDeck } from "../types/mindora";

export type Sm2CardTier = "mastered" | "in_progress" | "due";

export interface Sm2DeckStats {
  total: number;
  masteredCount: number;
  inProgressCount: number;
  dueCount: number;
  newCount: number;
  reviewedCount: number;
  retentionRate: number | null;
  avgEaseFactor: number;
  avgIntervalDays: number;
  nextReviewAt: number | null;
  forecast7Days: Array<{ dayOffset: number; label: string; count: number }>;
}

export function classifySm2Card(card: Flashcard, nowMs: number = Date.now()): Sm2CardTier {
  if (Sm2Engine.isDue(card, nowMs) || card.repetitions === 0 || (card.lastQuality !== undefined && card.lastQuality < 3)) {
    return "due";
  }
  if (card.repetitions >= 2 && card.intervalDays >= 6) {
    return "mastered";
  }
  return "in_progress";
}

export function computeSm2DeckStats(
  cards: Flashcard[],
  isFr: boolean,
  nowMs: number = Date.now()
): Sm2DeckStats {
  const total = cards.length;
  let masteredCount = 0;
  let inProgressCount = 0;
  let dueCount = 0;
  let newCount = 0;
  let reviewedCount = 0;
  let passedCount = 0;
  let easeSum = 0;
  let intervalSum = 0;
  let nextReviewAt: number | null = null;

  const dayMs = 24 * 60 * 60 * 1000;
  const forecastBuckets = [0, 0, 0, 0, 0, 0, 0];

  for (const card of cards) {
    const tier = classifySm2Card(card, nowMs);
    if (tier === "mastered") masteredCount += 1;
    else if (tier === "in_progress") inProgressCount += 1;
    else dueCount += 1;

    if (card.repetitions === 0 && card.lastQuality === undefined) {
      newCount += 1;
    }
    if (card.lastQuality !== undefined || card.repetitions > 0) {
      reviewedCount += 1;
      const q = card.lastQuality ?? 4;
      if (q >= 3) passedCount += 1;
    }

    easeSum += card.easeFactor || 2.5;
    intervalSum += card.intervalDays || 0;

    if (typeof card.nextReviewAt === "number") {
      if (nextReviewAt === null || card.nextReviewAt < nextReviewAt) {
        nextReviewAt = card.nextReviewAt;
      }
      const diffDays = Math.max(0, Math.floor((card.nextReviewAt - nowMs) / dayMs));
      if (diffDays >= 0 && diffDays < 7) {
        forecastBuckets[diffDays] += 1;
      }
    }
  }

  const retentionRate = reviewedCount > 0 ? Math.round((passedCount / reviewedCount) * 100) : null;
  const avgEaseFactor = total > 0 ? Math.round((easeSum / total) * 100) / 100 : 2.5;
  const avgIntervalDays = total > 0 ? Math.round((intervalSum / total) * 10) / 10 : 0;

  const forecast7Days = forecastBuckets.map((count, idx) => ({
    dayOffset: idx,
    label:
      idx === 0
        ? isFr
          ? "Auj."
          : "Today"
        : idx === 1
          ? isFr
            ? "Dem."
            : "Tmrw"
          : `+${idx}${isFr ? "j" : "d"}`,
    count,
  }));

  return {
    total,
    masteredCount,
    inProgressCount,
    dueCount,
    newCount,
    reviewedCount,
    retentionRate,
    avgEaseFactor,
    avgIntervalDays,
    nextReviewAt,
    forecast7Days,
  };
}

export function computeGlobalSm2Stats(decks: FlashcardDeck[], isFr: boolean, nowMs: number = Date.now()): Sm2DeckStats {
  const allCards = decks.flatMap((d) => d.cards);
  return computeSm2DeckStats(allCards, isFr, nowMs);
}

export function formatNextReviewLabel(
  nextReviewAt: number | null,
  dueCount: number,
  isFr: boolean,
  nowMs: number = Date.now()
): string {
  if (dueCount > 0) {
    return isFr ? `Maintenant (${dueCount} due${dueCount > 1 ? "s" : ""})` : `Now (${dueCount} due)`;
  }
  if (nextReviewAt === null) {
    return isFr ? "Aucune carte" : "No cards";
  }
  const diffMs = Math.max(0, nextReviewAt - nowMs);
  const hours = Math.round(diffMs / 3_600_000);
  if (hours < 1) return isFr ? "Dans < 1 h" : "In < 1h";
  if (hours < 24) return isFr ? `Dans ${hours} h` : `In ${hours}h`;
  const days = Math.round(hours / 24);
  if (days === 1) return isFr ? "Demain" : "Tomorrow";
  return isFr ? `Dans ${days} j` : `In ${days}d`;
}
