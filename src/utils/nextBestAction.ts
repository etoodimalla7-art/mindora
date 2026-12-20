import { BattleRecord, StudySession } from "../types/mindora";

export type NextBestActionKind =
  | "battle_invite"
  | "exam_urgent_flashcards"
  | "streak_protect"
  | "mistakes_review"
  | "today_session"
  | "due_flashcards"
  | "exam_urgent_express"
  | "plan_week"
  | "add_friend"
  | "mock_exam";

export interface NextBestAction {
  kind: NextBestActionKind;
  title: string;
  description: string;
  ctaLabel: string;
  route: string;
  urgency: "high" | "medium" | "normal";
  reasonLabel: string;
}

export interface NextBestActionInput {
  isFr: boolean;
  userId: string;
  daysUntilExam: number | null;
  totalDueFlashcards: number;
  pendingMistakesCount: number;
  streakDays: number;
  streakShieldAvailable: boolean;
  streakShieldActiveToday: boolean;
  todaySessions: StudySession[];
  incomingBattles: BattleRecord[];
  friendsCount: number;
  totalPlansCount: number;
}

export function computeNextBestAction(input: NextBestActionInput): NextBestAction {
  const {
    isFr,
    daysUntilExam,
    totalDueFlashcards,
    pendingMistakesCount,
    streakDays,
    streakShieldAvailable,
    streakShieldActiveToday,
    todaySessions,
    incomingBattles,
    friendsCount,
    totalPlansCount,
  } = input;

  // 1. Incoming live battle invite takes top priority
  if (incomingBattles.length > 0) {
    const first = incomingBattles[0];
    const qCount = first.questionCount || first.questions.length || 10;
    return {
      kind: "battle_invite",
      urgency: "high",
      reasonLabel: isFr ? "Défi reçu" : "Battle invite",
      title: isFr
        ? `${first.challengerName} t'a défié en duel !`
        : `${first.challengerName} challenged you!`,
      description: isFr
        ? `${first.subject} · ${qCount} questions. Réponds pour tenter de gagner +60 XP.`
        : `${first.subject} · ${qCount} questions. Accept now to compete for +60 XP.`,
      ctaLabel: isFr ? "Relever le défi" : "Accept Challenge",
      route: `/battles/${first.id}`,
    };
  }

  // 2. Imminent exam (<= 7 days) + due flashcards
  if (daysUntilExam !== null && daysUntilExam >= 0 && daysUntilExam <= 7 && totalDueFlashcards > 0) {
    const criticalCount = Math.min(totalDueFlashcards, 10);
    return {
      kind: "exam_urgent_flashcards",
      urgency: "high",
      reasonLabel: isFr ? `Examen dans J-${daysUntilExam}` : `Exam in ${daysUntilExam}d`,
      title: isFr
        ? `Il te reste ${daysUntilExam} jour${daysUntilExam > 1 ? "s" : ""} avant ton examen — révise ${criticalCount} cartes critiques`
        : `${daysUntilExam} day${daysUntilExam === 1 ? "" : "s"} until your exam — review ${criticalCount} critical cards`,
      description: isFr
        ? `${totalDueFlashcards} carte(s) dues en répétition espacée SM-2 pour ancrer l'essentiel avant le jour J.`
        : `${totalDueFlashcards} SM-2 flashcard(s) are due now to lock in key concepts before exam day.`,
      ctaLabel: isFr ? "Réviser maintenant" : "Review Cards",
      route: "/flashcards",
    };
  }

  // 3. Streak risk (active streak >= 2, no activity yet protected today, and pending session today)
  if (streakDays >= 2 && !streakShieldActiveToday && todaySessions.length > 0) {
    const nextSess = todaySessions[0];
    return {
      kind: "streak_protect",
      urgency: "high",
      reasonLabel: isFr ? `Série de ${streakDays}j` : `${streakDays}-day streak`,
      title: isFr
        ? `Garde ta série de ${streakDays} jours vivante`
        : `Keep your ${streakDays}-day streak alive`,
      description: isFr
        ? `Termine « ${nextSess.topic} » (${nextSess.durationMinutes} min)${
            streakShieldAvailable ? " ou active ton bouclier de série hebdomadaire." : "."
          }`
        : `Complete "${nextSess.topic}" (${nextSess.durationMinutes} min)${
            streakShieldAvailable ? " or arm your weekly streak shield." : "."
          }`,
      ctaLabel: isFr ? "Lancer la séance" : "Start Session",
      route: `/session/${nextSess.id}`,
    };
  }

  // 4. Pending mistakes waiting in the Mistake Notebook
  if (pendingMistakesCount > 0) {
    return {
      kind: "mistakes_review",
      urgency: "medium",
      reasonLabel: isFr ? "Carnet d'erreurs" : "Mistake Notebook",
      title: isFr
        ? `Tu as ${pendingMistakesCount} erreur${pendingMistakesCount > 1 ? "s" : ""} à revoir`
        : `You have ${pendingMistakesCount} mistake${pendingMistakesCount === 1 ? "" : "s"} to review`,
      description: isFr
        ? "Rejoue tes erreurs récentes pour ne plus les refaire le jour de l'examen."
        : "Replay your recent missed questions so they turn into mastered points.",
      ctaLabel: isFr ? "Corriger mes erreurs" : "Review Mistakes",
      route: "/mistakes",
    };
  }

  // 5. Today's scheduled session
  if (todaySessions.length > 0) {
    const nextSess = todaySessions[0];
    return {
      kind: "today_session",
      urgency: "medium",
      reasonLabel: isFr ? "Séance du jour" : "Today's plan",
      title: isFr
        ? `Prochaine séance : ${nextSess.topic}`
        : `Next session: ${nextSess.topic}`,
      description: isFr
        ? `${nextSess.subject} · ${nextSess.scheduledTime} · ${nextSess.durationMinutes} min.`
        : `${nextSess.subject} · ${nextSess.scheduledTime} · ${nextSess.durationMinutes} min.`,
      ctaLabel: isFr ? "Commencer" : "Start Session",
      route: `/session/${nextSess.id}`,
    };
  }

  // 6. Due flashcards (normal exam horizon)
  if (totalDueFlashcards > 0) {
    return {
      kind: "due_flashcards",
      urgency: "medium",
      reasonLabel: isFr ? "Répétition espacée" : "Spaced repetition",
      title: isFr
        ? `${totalDueFlashcards} carte${totalDueFlashcards > 1 ? "s" : ""} mémoire prête${totalDueFlashcards > 1 ? "s" : ""} à réviser`
        : `${totalDueFlashcards} flashcard${totalDueFlashcards === 1 ? "" : "s"} due for review`,
      description: isFr
        ? "Quelques minutes de rappel actif SM-2 renforcent durablement ta mémoire."
        : "A few minutes of SM-2 active recall locks concepts into long-term memory.",
      ctaLabel: isFr ? "Ouvrir les fiches" : "Open Flashcards",
      route: "/flashcards",
    };
  }

  // 7. Imminent exam without due cards -> Express Revision
  if (daysUntilExam !== null && daysUntilExam >= 0 && daysUntilExam <= 7) {
    return {
      kind: "exam_urgent_express",
      urgency: "high",
      reasonLabel: isFr ? `Examen dans J-${daysUntilExam}` : `Exam in ${daysUntilExam}d`,
      title: isFr
        ? `Sprint pré-examen : Révision Express (5 min)`
        : `Pre-exam sprint: 5-Minute Express Revision`,
      description: isFr
        ? "Repasse tes cartes critiques, formules clés et points sensibles avec minuteur."
        : "Quickly drill your critical cards, key formulas, and weak spots with a timer.",
      ctaLabel: isFr ? "Lancer l'Express" : "Start Express",
      route: "/express-revision",
    };
  }

  // 8. No study plan created yet
  if (totalPlansCount === 0) {
    return {
      kind: "plan_week",
      urgency: "normal",
      reasonLabel: isFr ? "Organisation" : "Planner",
      title: isFr ? "Planifie ta semaine de révisions" : "Plan your study week",
      description: isFr
        ? "Crée un planning adapté à ta date d'examen pour recevoir des séances guidées chaque jour."
        : "Generate a schedule around your exam date to get focused daily sessions.",
      ctaLabel: isFr ? "Créer un planning" : "Create Study Plan",
      route: "/planner/create",
    };
  }

  // 9. No friends added yet
  if (friendsCount === 0) {
    return {
      kind: "add_friend",
      urgency: "normal",
      reasonLabel: isFr ? "Communauté" : "Social",
      title: isFr
        ? "Ajoute un camarade pour réviser ensemble"
        : "Add a classmate to study together",
      description: isFr
        ? "Comparez vos séries, échangez des fiches et lancez des duels 1v1 en temps réel."
        : "Compare streaks, share resources, and challenge each other to 1v1 quiz battles.",
      ctaLabel: isFr ? "Trouver des amis" : "Find Friends",
      route: "/leaderboard",
    };
  }

  // 10. All caught up -> Practice Mock Exam
  return {
    kind: "mock_exam",
    urgency: "normal",
    reasonLabel: isFr ? "À jour" : "All caught up",
    title: isFr
      ? "Tout est à jour — teste-toi en examen blanc"
      : "All caught up — test yourself with a Mock Exam",
    description: isFr
      ? "Évalue ton niveau en conditions réelles pour cibler tes prochains progrès."
      : "Measure your readiness under real exam conditions and discover weak topics.",
    ctaLabel: isFr ? "Créer un examen blanc" : "Create Mock Exam",
    route: "/mock-exams/create",
  };
}
