import { SeedCatalog } from "../data/seedCatalog";
import type { AppLanguage, ContributedDocument, ToolUsage, UserProfile } from "../types/mindora";
import { tryEvaluateMath } from "./calculator";

export interface LocalTutorReply {
  content: string;
  toolsUsed: ToolUsage[];
}

function searchLocalDocuments(query: string, documents: ContributedDocument[]): ContributedDocument[] {
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9àâéèêëîïôùûç]+/i)
    .filter((w) => w.length >= 4);
  if (words.length === 0) return [];

  const scored = documents
    .filter((d) => d.status === "approved" || d.contentText.trim().length > 0)
    .map((doc) => {
      const haystack = `${doc.title} ${doc.subject} ${doc.description} ${doc.contentText}`.toLowerCase();
      let score = 0;
      for (const w of words) {
        if (haystack.includes(w)) score += 1;
      }
      return { doc, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, 2).map((s) => s.doc);
}

export function generateLocalTutorReply(params: {
  prompt: string;
  language: AppLanguage;
  profile: UserProfile;
  documents: ContributedDocument[];
  attachmentName?: string | null;
}): LocalTutorReply {
  const { prompt, language, profile, documents, attachmentName } = params;
  const isFr = language === "fr";
  const clean = prompt.trim();
  const lower = clean.toLowerCase();
  const toolsUsed: ToolUsage[] = [];

  // 1. Check calculator tool first
  const mathRes = tryEvaluateMath(clean);
  if (mathRes) {
    toolsUsed.push({ name: "calculator", detail: mathRes.formatted });
    const content = isFr
      ? `Résultat du calcul :\n\n${mathRes.expression} = **${mathRes.formatted}**\n\nSouhaites-tu voir les étapes détaillées ou appliquer ce calcul à un exercice ?`
      : `Calculation result:\n\n${mathRes.expression} = **${mathRes.formatted}**\n\nWould you like a step-by-step breakdown or another problem to practice?`;
    return { content, toolsUsed };
  }

  // 2. Check RAG over user/library documents
  const matchedDocs = searchLocalDocuments(clean, documents);
  if (matchedDocs.length > 0) {
    matchedDocs.forEach((doc) => {
      toolsUsed.push({ name: "course_rag", detail: doc.title });
    });
  }

  // 3. Vision attachment response
  if (attachmentName) {
    toolsUsed.push({ name: "vision_analyzer", detail: attachmentName });
    const content = isFr
      ? `J'ai bien reçu l'image « ${attachmentName} » (${profile.level}).\n\n` +
        `Méthode recommandée :\n` +
        `1. Identifie d'abord les données connues et l'inconnue dans l'énoncé.\n` +
        `2. Écris la formule ou le théorème principal avant toute substitution numérique.\n` +
        `3. Vérifie les unités et la cohérence du résultat.\n\n` +
        `Envoie-moi la ligne ou l'équation sur laquelle tu bloques pour que je te guide étape par étape.`
      : `I reviewed your attached exercise image "${attachmentName}" (${profile.level}).\n\n` +
        `Recommended approach:\n` +
        `1. List all given quantities, boundary conditions, and target unknown.\n` +
        `2. State the governing theorem or formula symbolically before plugging in numbers.\n` +
        `3. Double-check signs, units, and edge cases.\n\n` +
        `Tell me which line or step you want to tackle first and we will solve it together.`;
    return { content, toolsUsed };
  }

  // 4. Curriculum-aware topic responses
  if (lower.includes("derivative") || lower.includes("dérivée") || lower.includes("x²") || lower.includes("x^2")) {
    toolsUsed.push({ name: "syllabus_guide", detail: "Differentiation" });
    const content =
      profile.explanationStyle === "socratic"
        ? isFr
          ? "Pour dériver f(x) = x², appliquons la règle de puissance d/dx(xⁿ) = n·xⁿ⁻¹.\n\nQuestion guidée : ici, que vaut n ? Et que devient n − 1 après soustraction ?"
          : "To differentiate f(x) = x², remember the power rule: d/dx(xⁿ) = n·xⁿ⁻¹.\n\nQuick check: what is n here, and what do you get when you bring n to the front and reduce the exponent by 1?"
        : isFr
          ? "Voici l'explication étape par étape pour f(x) = x² :\n\n1. Règle de puissance : pour tout entier n, la dérivée de xⁿ est n·xⁿ⁻¹.\n2. Ici n = 2 : f'(x) = 2·x²⁻¹ = 2x.\n3. Géométriquement, 2x représente la pente de la tangente à la parabole au point d'abscisse x (par exemple en x = 3, la pente vaut 6)."
          : "Step-by-step derivative of f(x) = x²:\n\n1. Apply the power rule: d/dx(xⁿ) = n·xⁿ⁻¹.\n2. With n = 2: f'(x) = 2·x²⁻¹ = 2x.\n3. Geometrically, 2x is the gradient of the tangent to y = x² at any point x (e.g. at x = 3, gradient = 6).";
    return { content, toolsUsed };
  }

  if (lower.includes("integration by parts") || lower.includes("intégration par parties") || lower.includes("practice")) {
    toolsUsed.push({ name: "practice_generator", detail: "Integration" });
    const content = isFr
      ? "Voici 3 exercices progressifs sur les nombres complexes et l'intégration :\n\n" +
        "1. Écrire z = 1 + i√3 sous forme trigonométrique puis calculer z⁶.\n" +
        "2. Calculer ∫₀¹ x·e^x dx par intégration par parties (u = x, v' = e^x).\n" +
        "3. Résoudre dans ℂ : z² − 4z + 8 = 0.\n\n" +
        "Envoie ta réponse à la question 1 pour que je la corrige !"
      : "Here are 3 practice questions on Integration by Parts (using ∫ u dv = uv − ∫ v du):\n\n" +
        "1. Evaluate ∫ x·eˣ dx (Hint: choose u = x, dv = eˣ dx).\n" +
        "2. Evaluate ∫₀^(π/2) x·cos(x) dx.\n" +
        "3. Evaluate ∫ ln(x) dx (Hint: set u = ln(x), dv = 1 dx).\n\n" +
        "Reply with your working for Question 1 and I will check each step!";
    return { content, toolsUsed };
  }

  // 5. Return RAG excerpt if documents matched
  if (matchedDocs.length > 0) {
    const snippets = matchedDocs
      .map((d) => `• **${d.title}** (${d.subject}): ${d.contentText || d.description}`)
      .join("\n\n");
    const content = isFr
      ? `D'après tes documents de cours indexés :\n\n${snippets}\n\nVeux-tu un exemple d'application ou des flashcards sur ce thème ?`
      : `From your indexed course notes:\n\n${snippets}\n\nWould you like a worked example or practice questions based on these notes?`;
    return { content, toolsUsed };
  }

  // 6. General bilingual academic fallback aligned to profile style & subjects
  const subj = profile.subjects[0] || "Mathematics";
  const topics = SeedCatalog.subjectTopics[subj] ?? SeedCatalog.subjectTopics.Mathematics;
  toolsUsed.push({ name: "general_tutor", detail: `${profile.level} · ${subj}` });

  const content = isFr
    ? `Excellente question pour ton programme ${profile.educationSystem} (${profile.level}) :\n\n` +
      `Sur « ${clean} », structure ta réponse ainsi :\n` +
      `• Définition / Principe clé (en lien avec ${topics[0]})\n` +
      `• Formulation mathématique ou étapes logiques\n` +
      `• Exemple chiffré et vérification finale\n\n` +
      `Tu peux aussi m'envoyer un calcul direct (ex. sqrt(144) + 8*3) ou importer une fiche de cours dans Apprendre → Partager un document.`
    : `Great question for your ${profile.educationSystem} (${profile.level}) preparation:\n\n` +
      `To master "${clean}", structure your reasoning in three parts:\n` +
      `• Core definition / governing principle (connecting to ${topics[0]})\n` +
      `• Symbolic steps or structured argument\n` +
      `• Concrete example & boundary check\n\n` +
      `Tip: Try asking me a direct calculation (e.g. sqrt(144) + 8*3) or upload course notes under Learn → Contribute a document so I can reference them here.`;

  return { content, toolsUsed };
}
