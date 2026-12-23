import type {
  ShowcaseQaCategory,
  ShowcaseQaEntry,
  ShowcaseQaGraphDiagnostics,
} from "../src/types/mindora";

export const SHOWCASE_QA_CATEGORIES: ShowcaseQaCategory[] = [
  "Gratuité",
  "Examens",
  "Téléchargement",
  "Fonctionnalités",
  "Compte",
  "Support",
  "Hors-ligne",
  "Confidentialité",
];

const SEED_DATE = "2026-12-23";

/**
 * Seed initial du catalogue Q/R déterministe de l'assistant vitrine MINDORA.
 * - Distinct du Tuteur IA de l'application mobile (aucun appel LLM).
 * - Chaque entrée propose 2 à 4 questions suivantes pertinentes (nextQuestionIds).
 * - Toutes les entrées actives sont atteignables depuis les questions racines (isRoot).
 */
export const DEFAULT_SHOWCASE_QA_ENTRIES: ShowcaseQaEntry[] = [
  {
    id: "qa-what-is-mindora",
    questionFr: "C'est quoi MINDORA ?",
    questionEn: "What is MINDORA?",
    answerFr:
      "MINDORA est l'application mobile de révision tout-en-un pensée pour les élèves et étudiants francophones et anglophones (secondaire, technique et supérieur).\nElle réunit dans une même app : annales officielles avec corrigés, flashcards intelligentes (SM-2), examens blancs chronométrés, carnet d'erreurs, planning de révision, Tuteur IA pédagogique et groupes d'étude.",
    answerEn:
      "MINDORA is an all-in-one mobile study companion designed for Francophone and Anglophone students (secondary, technical, and higher education).\nIt combines official past papers with mark schemes, SM-2 spaced-repetition flashcards, timed mock exams, an automatic mistake notebook, a study planner, an AI study tutor, and study groups.",
    category: "Fonctionnalités",
    nextQuestionIds: ["qa-exams-covered", "qa-is-free", "qa-how-download"],
    order: 1,
    isRoot: true,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-is-free",
    questionFr: "Est-ce gratuit ?",
    questionEn: "Is it free?",
    answerFr:
      "Oui ! L'offre Découverte (Starter) est gratuite et donne accès à la bibliothèque de fiches SM-2, au planning de révision, aux annales de base et au carnet d'erreurs.\nPendant la phase Bêta actuelle, les quotas étendus sont également ouverts gratuitement pour recueillir les retours des étudiants. Des offres optionnelles (Scholar Plus et Distinction Pro) prendront le relais après la Bêta pour les usages intensifs.",
    answerEn:
      "Yes! The Starter plan is free and gives access to SM-2 flashcards, the study planner, core past papers, and the mistake notebook.\nDuring our current Beta phase, expanded quotas are also free so students can test everything and share feedback. Optional plans (Scholar Plus and Distinction Pro) will follow after Beta for heavy study usage.",
    category: "Gratuité",
    nextQuestionIds: ["qa-beta-mode", "qa-how-download", "qa-exams-covered"],
    order: 2,
    isRoot: true,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-exams-covered",
    questionFr: "Quels examens sont couverts ?",
    questionEn: "Which exams are covered?",
    answerFr:
      "MINDORA couvre les principaux examens et diplômes bilingues :\n• Secondaire francophone : BEPC, Probatoire, Baccalauréat (séries C, D, A4, TI…)\n• Secondaire anglophone : GCE O-Level, GCE A-Level\n• Technique et professionnel : CAP, BTS, HND\n• Enseignement supérieur : Licence (L1–L3), Bachelor",
    answerEn:
      "MINDORA covers the main bilingual national and higher-education tracks:\n• Francophone secondary: BEPC, Probatoire, Baccalauréat (C, D, A4, TI…)\n• Anglophone secondary: GCE O-Level, GCE A-Level\n• Technical & vocational: CAP, BTS, HND\n• University: Licence (L1–L3), Bachelor",
    category: "Examens",
    nextQuestionIds: ["qa-mistake-notebook", "qa-flashcards", "qa-ai-tutor"],
    order: 3,
    isRoot: true,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-how-download",
    questionFr: "Comment télécharger l'app ?",
    questionEn: "How do I download the app?",
    answerFr:
      "MINDORA est une application mobile native (Android & iOS) :\n• Android : téléchargez l'APK officiel depuis la page Télécharger (/download). La version Google Play est en préparation.\n• iOS : inscrivez-vous à la liste d'attente sur la page Télécharger pour recevoir l'accès TestFlight / App Store dès sa sortie.",
    answerEn:
      "MINDORA is a native mobile app (Android & iOS):\n• Android: download the official APK from the Download page (/download). Google Play distribution is in preparation.\n• iOS: join the waitlist on the Download page to get TestFlight / App Store access as soon as it launches.",
    category: "Téléchargement",
    nextQuestionIds: ["qa-ios-release", "qa-offline-mode", "qa-contact"],
    order: 4,
    isRoot: true,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-offline-mode",
    questionFr: "Est-ce que ça marche hors-ligne ?",
    questionEn: "Does it work offline?",
    answerFr:
      "Oui, l'essentiel de vos révisions reste disponible sans connexion Internet : vos flashcards enregistrées, les annales téléchargées, votre carnet d'erreurs et votre planning local.\nSeules les fonctions connectées (Tuteur IA, synchronisation cloud, messages de groupe et duels en ligne) nécessitent une connexion.",
    answerEn:
      "Yes, your core study workflow stays available without Internet: saved flashcards, downloaded past papers, your mistake notebook, and your local study schedule.\nOnly cloud features (AI Tutor, cloud sync, group messages, and live battles) require a connection.",
    category: "Hors-ligne",
    nextQuestionIds: ["qa-flashcards", "qa-how-download", "qa-data-privacy"],
    order: 5,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-ai-tutor",
    questionFr: "Comment fonctionne le Tuteur IA ?",
    questionEn: "How does the AI Tutor work?",
    answerFr:
      "Dans l'application mobile, le Tuteur IA aide à comprendre vos cours pas à pas (mode Standard, mode Socratique par indices, et mode RAG basé sur vos propres PDF). Vous pouvez même photographier un exercice manuscrit.\nÀ noter : cet assistant sur la vitrine est différent — il répond uniquement par Q/R prédéfinies sans aucun modèle IA.",
    answerEn:
      "Inside the mobile app, the AI Tutor explains concepts step by step (Standard mode, Socratic hint mode, and RAG mode grounded in your own PDFs). You can even snap a photo of a handwritten exercise.\nNote: this showcase assistant is separate — it uses predefined Q&As only, with no AI model.",
    category: "Fonctionnalités",
    nextQuestionIds: ["qa-data-privacy", "qa-mistake-notebook", "qa-beta-mode"],
    order: 6,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-mistake-notebook",
    questionFr: "Qu'est-ce que le carnet d'erreurs ?",
    questionEn: "What is the mistake notebook?",
    answerFr:
      "À chaque quiz ou examen blanc, MINDORA enregistre automatiquement les questions que vous avez ratées dans votre Carnet d'erreurs.\nVous pouvez ensuite les filtrer par matière ou par examen, relire l'explication détaillée et relancer des sessions ciblées jusqu'à maîtriser chaque point faible.",
    answerEn:
      "After every quiz or mock exam, MINDORA automatically saves missed questions into your Mistake Notebook.\nYou can filter them by subject or exam, review the worked explanations, and replay targeted drills until every weak spot is mastered.",
    category: "Examens",
    nextQuestionIds: ["qa-flashcards", "qa-exams-covered", "qa-offline-mode"],
    order: 7,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-flashcards",
    questionFr: "Comment réviser avec les flashcards ?",
    questionEn: "How do flashcards work?",
    answerFr:
      "Les flashcards MINDORA utilisent l'algorithme de répétition espacée SM-2 : après chaque carte, vous indiquez votre niveau de maîtrise et l'app calcule automatiquement la date idéale de prochaine révision.\nVous pouvez créer vos propres paquets, utiliser les paquets officiels et même exporter vos fiches en PDF ou texte pour réviser ailleurs.",
    answerEn:
      "MINDORA flashcards run on the SM-2 spaced-repetition algorithm: after each card you rate how well you knew it, and the app schedules the optimal next review date.\nYou can create custom decks, study official decks, and export your sheets to PDF or text anytime.",
    category: "Fonctionnalités",
    nextQuestionIds: ["qa-offline-mode", "qa-mistake-notebook", "qa-friends-chat"],
    order: 8,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-friends-chat",
    questionFr: "Est-ce que je peux discuter avec des amis ?",
    questionEn: "Can I chat with friends?",
    answerFr:
      "Oui ! L'app intègre des groupes d'étude par matière/examen, une messagerie directe privée (DM), des duels de quiz 1 contre 1 et un fil communautaire pour partager des ressources utiles.\nVotre adresse e-mail et votre numéro de téléphone restent strictement privés et ne sont jamais affichés aux autres élèves.",
    answerEn:
      "Yes! The app includes subject/exam study groups, private 1-to-1 direct messages, head-to-head quiz battles, and a community feed to share study resources.\nYour email address and phone number stay strictly private and are never shown to other students.",
    category: "Compte",
    nextQuestionIds: ["qa-data-privacy", "qa-leave-review", "qa-how-download"],
    order: 9,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-data-privacy",
    questionFr: "Comment sont protégées mes données ?",
    questionEn: "How is my data protected?",
    answerFr:
      "Vos mots de passe sont chiffrés, vos échanges passent par HTTPS et vos coordonnées personnelles (téléphone, e-mail) ne sont jamais publiques.\nL'app vous demande un consentement explicite avant d'envoyer une requête au Tuteur IA. Aucune mesure d'audience n'est activée sur la vitrine sans votre accord cookies.",
    answerEn:
      "Passwords are securely hashed, traffic is encrypted over HTTPS, and personal details (phone, email) are never public.\nThe mobile app asks for explicit consent before sending data to the AI Tutor. No analytics tracking runs on the showcase without your cookie consent.",
    category: "Confidentialité",
    nextQuestionIds: ["qa-friends-chat", "qa-contact", "qa-ai-tutor"],
    order: 10,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-contact",
    questionFr: "Comment vous contacter ?",
    questionEn: "How can I contact you?",
    answerFr:
      "Notre équipe support est joignable directement via :\n• La page Contact (/contact) pour envoyer un message\n• WhatsApp (lien direct depuis le pied de page ou la page Contact)\n• E-mail : support@mindora.cm\nNous répondons généralement sous 24 à 48 heures ouvrées.",
    answerEn:
      "You can reach our support team directly via:\n• The Contact page (/contact) message form\n• WhatsApp (direct link in the footer and Contact page)\n• Email: support@mindora.cm\nWe usually respond within 24 to 48 business hours.",
    category: "Support",
    nextQuestionIds: ["qa-leave-review", "qa-how-download", "qa-is-free"],
    order: 11,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-leave-review",
    questionFr: "Comment laisser un avis ?",
    questionEn: "How do I leave a review?",
    answerFr:
      "Rendez-vous sur la page Avis (/reviews) depuis le menu de la vitrine et connectez-vous avec votre compte MINDORA pour publier une note de 1 à 5 étoiles accompagnée d'un commentaire.\nLes avis sont modérés avant publication afin de garantir des retours authentiques et respectueux.",
    answerEn:
      "Visit the Reviews page (/reviews) from the showcase navigation and sign in with your MINDORA account to submit a 1–5 star rating and comment.\nReviews are moderated before publishing to keep feedback genuine and respectful.",
    category: "Compte",
    nextQuestionIds: ["qa-beta-mode", "qa-contact", "qa-what-is-mindora"],
    order: 12,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-beta-mode",
    questionFr: "C'est quoi le mode Bêta ?",
    questionEn: "What is Beta mode?",
    answerFr:
      "Le mode Bêta permet aux premiers étudiants d'utiliser MINDORA gratuitement avec des fonctionnalités complètes pendant que l'équipe finalise la stabilité Android/iOS et enrichit les contenus officiels.\nVos retours et suggestions dans l'app guident directement les prochaines mises à jour.",
    answerEn:
      "Beta mode lets early students use MINDORA for free with full study tools while our team polishes Android/iOS stability and expands official content.\nYour in-app feedback directly shapes upcoming releases.",
    category: "Gratuité",
    nextQuestionIds: ["qa-is-free", "qa-leave-review", "qa-ios-release"],
    order: 13,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
  {
    id: "qa-ios-release",
    questionFr: "Quand sortira l'app sur iOS ?",
    questionEn: "When will the iOS app launch?",
    answerFr:
      "La version Android est prioritaire pour la Bêta actuelle. La version iOS (TestFlight puis App Store) est en préparation avec le même socle fonctionnel.\nInscrivez-vous à la liste d'attente sur la page Télécharger (/download) pour être prévenu par e-mail dès l'ouverture de la Bêta iOS.",
    answerEn:
      "Android is our primary platform during the current Beta. The iOS version (TestFlight followed by the App Store) is in preparation with the same feature set.\nJoin the waitlist on the Download page (/download) to receive an email alert as soon as iOS Beta opens.",
    category: "Téléchargement",
    nextQuestionIds: ["qa-how-download", "qa-beta-mode", "qa-contact"],
    order: 14,
    isRoot: false,
    isActive: true,
    viewCount: 0,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  },
];

/**
 * Analyse le graphe Q/R pour détecter :
 * - questions orphelines (actives mais non atteignables depuis une racine active)
 * - références cassées (ID absent ou inactif)
 * - boucles / cycles (DFS 3 couleurs)
 * - culs-de-sac (aucune question suivante active)
 */
export function analyzeShowcaseQaGraph(entries: ShowcaseQaEntry[]): ShowcaseQaGraphDiagnostics {
  const byId = new Map<string, ShowcaseQaEntry>();
  for (const e of entries) byId.set(e.id, e);

  const activeEntries = entries.filter((e) => e.isActive);
  const rootEntries = activeEntries.filter((e) => e.isRoot);

  const brokenRefs: ShowcaseQaGraphDiagnostics["brokenRefs"] = [];
  const deadEndIds: string[] = [];

  for (const e of entries) {
    let validActiveOutgoing = 0;
    for (const nextId of e.nextQuestionIds || []) {
      const target = byId.get(nextId);
      if (!target) {
        brokenRefs.push({ fromId: e.id, missingId: nextId, reason: "missing" });
      } else if (!target.isActive) {
        if (e.isActive) {
          brokenRefs.push({ fromId: e.id, missingId: nextId, reason: "inactive" });
        }
      } else {
        validActiveOutgoing += 1;
      }
    }
    if (e.isActive && validActiveOutgoing === 0) {
      deadEndIds.push(e.id);
    }
  }

  // BFS reachability from active roots
  const reachable = new Set<string>();
  const queue = rootEntries.map((r) => r.id);
  for (const id of queue) reachable.add(id);

  while (queue.length > 0) {
    const currId = queue.shift()!;
    const node = byId.get(currId);
    if (!node || !node.isActive) continue;
    for (const nextId of node.nextQuestionIds || []) {
      const target = byId.get(nextId);
      if (target && target.isActive && !reachable.has(nextId)) {
        reachable.add(nextId);
        queue.push(nextId);
      }
    }
  }

  const orphanIds = activeEntries
    .filter((e) => !e.isRoot && !reachable.has(e.id))
    .map((e) => e.id);

  // Cycle detection via 3-color DFS (cap at 25 unique cycles to keep payload small)
  const color = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const cycleSet = new Set<string>();
  const cyclePaths: string[][] = [];

  const dfs = (id: string) => {
    if (cyclePaths.length >= 25) return;
    color.set(id, 1);
    stack.push(id);
    const node = byId.get(id);
    for (const nextId of node?.nextQuestionIds || []) {
      const target = byId.get(nextId);
      if (!target || !target.isActive) continue;
      const state = color.get(nextId) ?? 0;
      if (state === 1) {
        const idx = stack.indexOf(nextId);
        if (idx !== -1) {
          const cycle = [...stack.slice(idx), nextId];
          const key = cycle.join(">");
          if (!cycleSet.has(key)) {
            cycleSet.add(key);
            cyclePaths.push(cycle);
          }
        }
      } else if (state === 0) {
        dfs(nextId);
      }
    }
    stack.pop();
    color.set(id, 2);
  };

  for (const e of activeEntries) {
    if ((color.get(e.id) ?? 0) === 0) {
      dfs(e.id);
    }
  }

  const totalViews = entries.reduce((sum, e) => sum + (Number(e.viewCount) || 0), 0);

  return {
    totalCount: entries.length,
    activeCount: activeEntries.length,
    rootCount: rootEntries.length,
    totalViews,
    orphanIds,
    deadEndIds,
    brokenRefs,
    cyclePaths,
  };
}
