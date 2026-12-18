import {
  ExpressRevisionCard,
  ExpressRevisionFormula,
  ExpressRevisionPayload,
  FlashcardDeck,
  MistakeEntry,
  SessionStatus,
  StudyPlan,
} from "../types/mindora";

const FORMULA_BANK: Array<{
  keywords: string[];
  formulas: Array<{
    id: string;
    nameEn: string;
    nameFr: string;
    expression: string;
    noteEn: string;
    noteFr: string;
  }>;
}> = [
  {
    keywords: ["math", "alg", "calc", "analyse", "géométrie", "mathématiques"],
    formulas: [
      {
        id: "m-quad",
        nameEn: "Quadratic Formula",
        nameFr: "Formule quadratique (Discriminant)",
        expression: "Δ = b² − 4ac ; x = (−b ± √Δ) / (2a)",
        noteEn: "2 real roots if Δ > 0, 1 double root if Δ = 0, complex roots if Δ < 0.",
        noteFr: "2 racines réelles si Δ > 0, 1 racine double si Δ = 0, complexes si Δ < 0.",
      },
      {
        id: "m-deriv",
        nameEn: "Product & Quotient Rules",
        nameFr: "Dérivée d'un produit & quotient",
        expression: "(uv)' = u'v + uv'  |  (u/v)' = (u'v − uv') / v²",
        noteEn: "Always verify v ≠ 0 before applying the quotient rule.",
        noteFr: "Toujours vérifier v ≠ 0 avant de dériver un quotient.",
      },
      {
        id: "m-trig",
        nameEn: "Pythagorean Identity",
        nameFr: "Identité trigonométrique fondamentale",
        expression: "sin²(x) + cos²(x) = 1  |  tan(x) = sin(x)/cos(x)",
        noteEn: "Fast check for simplifying trig equations and integrals.",
        noteFr: "Indispensable pour simplifier les équations et primitives.",
      },
    ],
  },
  {
    keywords: ["phys", "physique", "mécanique", "mechanics", "elec"],
    formulas: [
      {
        id: "p-newton",
        nameEn: "Newton's Second Law",
        nameFr: "2ᵉ loi de Newton (PFD)",
        expression: "ΣF = m · a",
        noteEn: "Project vectors onto each axis and keep units in SI (N, kg, m/s²).",
        noteFr: "Projeter chaque force sur les axes en unités SI (N, kg, m/s²).",
      },
      {
        id: "p-energy",
        nameEn: "Kinetic & Potential Energy",
        nameFr: "Énergie cinétique & potentielle",
        expression: "Ec = ½mv²  |  Ep = mgh  |  Em = Ec + Ep",
        noteEn: "Without friction, mechanical energy Em stays conserved.",
        noteFr: "Sans frottements, l'énergie mécanique Em se conserve.",
      },
      {
        id: "p-ohm",
        nameEn: "Ohm's Law & Electric Power",
        nameFr: "Loi d'Ohm & puissance électrique",
        expression: "U = R · I  |  P = U · I = R · I²",
        noteEn: "Check series vs parallel equivalent resistance first.",
        noteFr: "Vérifier d'abord le montage en série ou en dérivation.",
      },
    ],
  },
  {
    keywords: ["chem", "chimie", "mole", "stoich"],
    formulas: [
      {
        id: "c-mol",
        nameEn: "Amount of Substance",
        nameFr: "Quantité de matière",
        expression: "n = m / M  |  n = C · V  |  n = V / Vm",
        noteEn: "Convert volumes to litres (L) and masses to grams (g).",
        noteFr: "Convertir les volumes en litres (L) et les masses en grammes (g).",
      },
      {
        id: "c-ideal",
        nameEn: "Ideal Gas Law",
        nameFr: "Équation des gaz parfaits",
        expression: "P · V = n · R · T",
        noteEn: "Use Kelvin for T: T(K) = T(°C) + 273.15.",
        noteFr: "Température toujours en Kelvin : T(K) = T(°C) + 273,15.",
      },
      {
        id: "c-ph",
        nameEn: "pH Definition",
        nameFr: "Définition du pH",
        expression: "pH = −log₁₀([H₃O⁺])  |  [H₃O⁺] = 10^(−pH)",
        noteEn: "At 25°C, neutral solution has pH = 7 and [H₃O⁺][OH⁻] = 10⁻¹⁴.",
        noteFr: "À 25 °C, solution neutre : pH = 7 et Ke = 10⁻¹⁴.",
      },
    ],
  },
  {
    keywords: ["bio", "svt", "biology", "life"],
    formulas: [
      {
        id: "b-photo",
        nameEn: "Photosynthesis Equation",
        nameFr: "Équation de la photosynthèse",
        expression: "6CO₂ + 6H₂O + lumière → C₆H₁₂O₆ + 6O₂",
        noteEn: "Occurs in chloroplasts (light & Calvin cycle phases).",
        noteFr: "Se déroule dans les chloroplastes (phase claire + cycle de Calvin).",
      },
      {
        id: "b-resp",
        nameEn: "Cellular Respiration",
        nameFr: "Respiration cellulaire",
        expression: "C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP",
        noteEn: "Main energy release occurs in mitochondria.",
        noteFr: "Production principale d'ATP dans les mitochondries.",
      },
      {
        id: "b-mag",
        nameEn: "Microscope Magnification",
        nameFr: "Grandissement / Échelle",
        expression: "G = Taille image / Taille réelle",
        noteEn: "Convert both measurements to the exact same unit first.",
        noteFr: "Toujours convertir les deux tailles dans la même unité.",
      },
    ],
  },
  {
    keywords: ["econ", "éco", "commerce", "account", "comptabilité"],
    formulas: [
      {
        id: "e-elas",
        nameEn: "Price Elasticity of Demand",
        nameFr: "Élasticité-prix de la demande",
        expression: "Ed = (%ΔQ) / (%ΔP)",
        noteEn: "|Ed| > 1 elastic, |Ed| < 1 inelastic.",
        noteFr: "|Ed| > 1 demande élastique, |Ed| < 1 inélastique.",
      },
      {
        id: "e-gdp",
        nameEn: "GDP Expenditure Approach",
        nameFr: "PIB (approche dépense)",
        expression: "Y = C + I + G + (X − M)",
        noteEn: "Sum of consumption, investment, gov spending, and net exports.",
        noteFr: "Consommation + Investissement + Dépenses publiques + Exportations nettes.",
      },
      {
        id: "e-margin",
        nameEn: "Profit & Margin Rate",
        nameFr: "Résultat & taux de marge",
        expression: "Profit = CA − Coûts  |  Taux = (Profit / CA) × 100",
        noteEn: "Always verify fixed vs variable costs.",
        noteFr: "Distinguer les charges fixes des charges variables.",
      },
    ],
  },
];

const GENERAL_FORMULAS = [
  {
    id: "g-plan",
    nameEn: "5-Minute Exam Triage",
    nameFr: "Méthode Triage 5 minutes",
    expression: "1. Lire tout  →  2. Points faciles  →  3. Problèmes longs",
    noteEn: "Secure easy marks first to build momentum and save time.",
    noteFr: "Assurer d'abord les points rapides pour garder du temps sur le reste.",
  },
  {
    id: "g-check",
    nameEn: "Sanity-Check Rule",
    nameFr: "Règle de vérification",
    expression: "Unité + Signe + Ordre de grandeur",
    noteEn: "Catch 80% of silly mistakes in 10 seconds before handing in.",
    noteFr: "Évite l'essentiel des erreurs d'inattention avant de rendre la copie.",
  },
  {
    id: "g-struct",
    nameEn: "Answer Structure (PEEL)",
    nameFr: "Structure de réponse claire",
    expression: "Idée clé → Formule / Preuve → Calcul / Exemple → Conclusion",
    noteEn: "Show intermediate steps clearly to earn partial credit.",
    noteFr: "Toujours détailler les étapes pour obtenir les points intermédiaires.",
  },
];

export function getKeyFormulasForSubject(
  subject: string,
  isFr: boolean
): ExpressRevisionFormula[] {
  const lower = (subject || "").toLowerCase();
  const matched = FORMULA_BANK.find((group) =>
    group.keywords.some((kw) => lower.includes(kw))
  );
  const chosen = matched ? matched.formulas : GENERAL_FORMULAS;
  return chosen.map((f) => ({
    id: f.id,
    subject: subject || (isFr ? "Méthodologie" : "General"),
    name: isFr ? f.nameFr : f.nameEn,
    expression: f.expression,
    note: isFr ? f.noteFr : f.noteEn,
  }));
}

export function buildExpressRevisionData(params: {
  studyPlans: StudyPlan[];
  decks: FlashcardDeck[];
  mistakes: MistakeEntry[];
  preferredSubject?: string;
  isFr: boolean;
}): ExpressRevisionPayload {
  const { studyPlans, decks, mistakes, preferredSubject, isFr } = params;
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  // Find the nearest upcoming exam plan
  const scoredPlans = studyPlans
    .map((plan) => {
      const target = new Date(plan.examDate);
      target.setHours(0, 0, 0, 0);
      const diff = Number.isNaN(target.getTime())
        ? 9999
        : Math.round((target.getTime() - now.getTime()) / 86_400_000);
      return { plan, diff };
    })
    .filter((x) => x.diff >= 0)
    .sort((a, b) => a.diff - b.diff);

  const upcomingPlan = scoredPlans[0]?.plan;
  const daysLeft = scoredPlans[0] && scoredPlans[0].diff < 9999 ? scoredPlans[0].diff : undefined;

  const nextPendingSession = upcomingPlan?.sessions.find(
    (s) => s.status !== SessionStatus.COMPLETED && s.status !== SessionStatus.CANCELLED
  );

  const focusSubject =
    preferredSubject ||
    nextPendingSession?.subject ||
    upcomingPlan?.subjects[0] ||
    mistakes[0]?.subject ||
    decks[0]?.subject ||
    (isFr ? "Mathématiques" : "Mathematics");

  // Rank flashcards: due/low-ease/subject-matching cards first, capped at 10
  const allCards: Array<{ score: number; card: ExpressRevisionCard }> = [];
  for (const deck of decks) {
    const subjMatch = deck.subject.toLowerCase() === focusSubject.toLowerCase();
    for (const c of deck.cards || []) {
      const isDue = typeof c.nextReviewAt === "number" && c.nextReviewAt <= Date.now();
      const score =
        (isDue ? 50 : 0) +
        (subjMatch ? 30 : 0) +
        Math.max(0, 3 - (c.easeFactor || 2.5)) * 20 +
        (c.repetitions === 0 ? 15 : 0);
      allCards.push({
        score,
        card: {
          id: c.id,
          deckId: deck.id,
          deckTitle: deck.title,
          subject: deck.subject,
          front: c.front,
          back: c.back,
        },
      });
    }
  }
  const criticalCards = allCards
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((x) => x.card);

  // Pick top 5 frequent/unresolved mistakes prioritizing focus subject
  const frequentMistakes = [...mistakes]
    .sort((a, b) => {
      const aMatch = a.subject.toLowerCase() === focusSubject.toLowerCase() ? 1 : 0;
      const bMatch = b.subject.toLowerCase() === focusSubject.toLowerCase() ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      const aDone = a.status === "mastered" ? 1 : 0;
      const bDone = b.status === "mastered" ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      if ((b.errorCount || 0) !== (a.errorCount || 0)) return (b.errorCount || 0) - (a.errorCount || 0);
      return (b.lastMissedAt || "").localeCompare(a.lastMissedAt || "");
    })
    .slice(0, 5)
    .map((m) => ({
      id: m.id,
      subject: m.subject,
      question: m.prompt,
      correctAnswer: m.correctAnswer,
      explanation: m.explanation,
    }));

  return {
    examName: upcomingPlan?.examName || (isFr ? "Révision Express" : "Express Revision"),
    examDate: upcomingPlan?.examDate,
    daysLeft,
    subject: focusSubject,
    criticalCards,
    keyFormulas: getKeyFormulasForSubject(focusSubject, isFr),
    frequentMistakes,
  };
}
