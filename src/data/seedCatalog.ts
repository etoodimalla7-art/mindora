import type {
  CountryOption,
  EducationLevelOption,
  EducationSystemOption,
  PublicSettingsCatalog,
  SpecialtyOption,
  SubscriptionPlan,
  FaqEntry,
} from "../types/mindora";

export const COUNTRIES_CATALOG: CountryOption[] = [
  { code: "CM", name: "Cameroon", nameFr: "Cameroun", systems: ["Anglophone", "Francophone", "Professional"] },
  { code: "NG", name: "Nigeria", nameFr: "Nigéria", systems: ["Anglophone", "International"] },
  { code: "FR", name: "France", nameFr: "France", systems: ["Francophone", "Professional"] },
  { code: "GB", name: "United Kingdom", nameFr: "Royaume-Uni", systems: ["Anglophone", "International"] },
  { code: "US", name: "United States", nameFr: "États-Unis", systems: ["Anglophone", "International"] },
  { code: "INTL", name: "International", nameFr: "International", systems: ["Anglophone", "Francophone", "Professional", "International"] },
];

export const EDUCATION_SYSTEMS_CATALOG: EducationSystemOption[] = [
  {
    id: "Anglophone",
    nameEn: "Anglophone System (GCE / Secondary / Higher Ed)",
    nameFr: "Système Anglophone (GCE / Secondaire / Supérieur)",
    category: "Anglophone",
    language: "EN",
    countries: ["Cameroon", "Nigeria", "United Kingdom", "United States", "International"],
  },
  {
    id: "Francophone",
    nameEn: "Francophone System (BEPC / Probatoire / Bac / Supérieur)",
    nameFr: "Système Francophone (BEPC / Probatoire / Bac / Supérieur)",
    category: "Francophone",
    language: "FR",
    countries: ["Cameroon", "France", "International"],
  },
  {
    id: "Professional",
    nameEn: "Technical & Professional Track (CAP / BEP / BREF / BTS / HND)",
    nameFr: "Filière Technique & Professionnelle (CAP / BEP / BREF / BTS / HND)",
    category: "Professional",
    language: "BOTH",
    countries: ["Cameroon", "France", "International"],
  },
  {
    id: "International",
    nameEn: "International Curricula (IB / IGCSE / AP / SAT)",
    nameFr: "Programmes Internationaux (IB / IGCSE / AP / SAT)",
    category: "International",
    language: "BOTH",
    countries: ["Nigeria", "United Kingdom", "United States", "International"],
  },
];

export const EDUCATION_LEVELS_CATALOG: EducationLevelOption[] = [
  { id: "ang-form-1", name: "Form 1", nameFr: "Form 1", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 1, language: "EN" },
  { id: "ang-form-2", name: "Form 2", nameFr: "Form 2", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 2, language: "EN" },
  { id: "ang-form-3", name: "Form 3", nameFr: "Form 3", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 3, language: "EN" },
  { id: "ang-form-4", name: "Form 4", nameFr: "Form 4", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 4, language: "EN" },
  { id: "ang-form-5", name: "Form 5", nameFr: "Form 5", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 5, language: "EN" },
  { id: "ang-gce-ol", name: "GCE O-Level", nameFr: "GCE O-Level", systemId: "Anglophone", category: "Anglophone", cycle: "National Exam", cycleFr: "Examen National", source: "MINESEC", order: 6, language: "EN" },
  { id: "ang-l6", name: "Lower Sixth", nameFr: "Lower Sixth", systemId: "Anglophone", category: "Anglophone", cycle: "Second Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 7, language: "EN" },
  { id: "ang-u6", name: "Upper Sixth", nameFr: "Upper Sixth", systemId: "Anglophone", category: "Anglophone", cycle: "Second Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 8, language: "EN" },
  { id: "ang-gce-al", name: "GCE A-Level", nameFr: "GCE A-Level", systemId: "Anglophone", category: "Anglophone", cycle: "National Exam", cycleFr: "Examen National", source: "MINESEC", order: 9, language: "EN" },
  { id: "ang-hnd", name: "HND", nameFr: "HND", systemId: "Anglophone", category: "Anglophone", cycle: "Higher Education", cycleFr: "Supérieur", source: "MINESUP", order: 10, language: "EN" },
  { id: "ang-bachelor", name: "Bachelor", nameFr: "Bachelor / Licence", systemId: "Anglophone", category: "Anglophone", cycle: "Undergraduate", cycleFr: "1er Cycle Univ.", source: "MINESUP", order: 11, language: "EN" },
  { id: "ang-master", name: "Master", nameFr: "Master", systemId: "Anglophone", category: "Anglophone", cycle: "Postgraduate", cycleFr: "2ème Cycle Univ.", source: "MINESUP", order: 12, language: "EN" },
  { id: "ang-phd", name: "PhD", nameFr: "PhD / Doctorat", systemId: "Anglophone", category: "Anglophone", cycle: "Doctorate", cycleFr: "Doctorat", source: "MINESUP", order: 13, language: "EN" },
  { id: "fr-6e", name: "6ème", nameFr: "6ème", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 20, language: "FR" },
  { id: "fr-5e", name: "5ème", nameFr: "5ème", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 21, language: "FR" },
  { id: "fr-4e", name: "4ème", nameFr: "4ème", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 22, language: "FR" },
  { id: "fr-3e", name: "3ème", nameFr: "3ème", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 23, language: "FR" },
  { id: "fr-bepc", name: "BEPC", nameFr: "BEPC", systemId: "Francophone", category: "Francophone", cycle: "Examen", cycleFr: "Examen National", source: "MINESEC", order: 24, language: "FR" },
  { id: "fr-2nde", name: "2nde", nameFr: "2nde", systemId: "Francophone", category: "Francophone", cycle: "2nd Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 25, language: "FR" },
  { id: "fr-1ere", name: "1ère", nameFr: "1ère", systemId: "Francophone", category: "Francophone", cycle: "2nd Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 26, language: "FR" },
  { id: "fr-probatoire", name: "Probatoire", nameFr: "Probatoire", systemId: "Francophone", category: "Francophone", cycle: "Examen", cycleFr: "Examen National", source: "MINESEC", order: 27, language: "FR" },
  { id: "fr-tle", name: "Terminale", nameFr: "Terminale", systemId: "Francophone", category: "Francophone", cycle: "2nd Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 28, language: "FR" },
  { id: "fr-bac", name: "Baccalauréat", nameFr: "Baccalauréat", systemId: "Francophone", category: "Francophone", cycle: "Examen", cycleFr: "Examen National", source: "MINESEC", order: 29, language: "FR" },
  { id: "fr-bts", name: "BTS", nameFr: "BTS", systemId: "Francophone", category: "Francophone", cycle: "Supérieur", cycleFr: "Supérieur Court", source: "MINESUP", order: 30, language: "FR" },
  { id: "fr-bref", name: "BREF", nameFr: "BREF", systemId: "Francophone", category: "Francophone", cycle: "Supérieur", cycleFr: "Qualification Pro", source: "MINESUP", order: 31, language: "FR" },
  { id: "fr-licence", name: "Licence", nameFr: "Licence", systemId: "Francophone", category: "Francophone", cycle: "Univ. 1er Cycle", cycleFr: "1er Cycle Univ.", source: "MINESUP", order: 32, language: "FR" },
  { id: "fr-master", name: "Master", nameFr: "Master", systemId: "Francophone", category: "Francophone", cycle: "Univ. 2ème Cycle", cycleFr: "2ème Cycle Univ.", source: "MINESUP", order: 33, language: "FR" },
  { id: "fr-doctorat", name: "Doctorat", nameFr: "Doctorat", systemId: "Francophone", category: "Francophone", cycle: "Univ. 3ème Cycle", cycleFr: "Doctorat", source: "MINESUP", order: 34, language: "FR" },
  { id: "pro-cap", name: "CAP", nameFr: "CAP", systemId: "Professional", category: "Professional", cycle: "Vocational", cycleFr: "Formation Pro", source: "MINESEC", order: 40, language: "BOTH" },
  { id: "pro-bep", name: "BEP", nameFr: "BEP", systemId: "Professional", category: "Professional", cycle: "Vocational", cycleFr: "Formation Pro", source: "MINESEC", order: 41, language: "BOTH" },
  { id: "pro-bref", name: "BREF", nameFr: "BREF", systemId: "Professional", category: "Professional", cycle: "Technical", cycleFr: "Qualification Tech.", source: "MINESUP", order: 42, language: "BOTH" },
  { id: "pro-bts", name: "BTS", nameFr: "BTS", systemId: "Professional", category: "Professional", cycle: "Higher Tech.", cycleFr: "Supérieur Tech.", source: "MINESUP", order: 43, language: "FR" },
  { id: "pro-hnd", name: "HND", nameFr: "HND", systemId: "Professional", category: "Professional", cycle: "Higher Tech.", cycleFr: "Supérieur Tech.", source: "MINESUP", order: 44, language: "EN" },
  { id: "intl-igcse", name: "Cambridge IGCSE", nameFr: "Cambridge IGCSE", systemId: "International", category: "International", cycle: "Secondary", cycleFr: "Secondaire", source: "INTERNATIONAL", order: 50, language: "EN" },
  { id: "intl-ib", name: "IB Diploma (DP1 / DP2)", nameFr: "Baccalauréat International (IB)", systemId: "International", category: "International", cycle: "High School", cycleFr: "Lycée", source: "INTERNATIONAL", order: 51, language: "BOTH" },
  { id: "intl-waec", name: "WAEC / SS3", nameFr: "WAEC / SS3", systemId: "International", category: "International", cycle: "National Exam", cycleFr: "Examen National", source: "INTERNATIONAL", order: 52, language: "EN" },
  { id: "intl-sat", name: "AP / SAT Prep", nameFr: "AP / SAT Prep", systemId: "International", category: "International", cycle: "College Prep", cycleFr: "Prépa Univ.", source: "INTERNATIONAL", order: 53, language: "EN" },
];

export const SPECIALTIES_CATALOG: SpecialtyOption[] = [
  { id: "sciences", nameEn: "Sciences (Math, Physics, Chemistry, Biology)", nameFr: "Sciences (Maths, Physique, Chimie, SVT)", categories: ["Anglophone", "Francophone", "International"] },
  { id: "arts", nameEn: "Arts & Humanities (Literature, History, Philosophy)", nameFr: "Lettres & Sciences Humaines (A4 / Littéraire)", categories: ["Anglophone", "Francophone", "International"] },
  { id: "commerce", nameEn: "Commerce, Accounting & Economics", nameFr: "Économie, Gestion & Comptabilité", categories: ["Anglophone", "Francophone", "Professional", "International"] },
  { id: "cs_it", nameEn: "Computer Science, IT & Software Engineering", nameFr: "Informatique, Réseaux & Génie Logiciel (TI)", categories: ["Anglophone", "Francophone", "Professional", "International"] },
  { id: "technical", nameEn: "Technical, Civil & Industrial Engineering", nameFr: "Technique, Génie Civil & Industriel", categories: ["Anglophone", "Francophone", "Professional"] },
  { id: "health", nameEn: "Health, Nursing & Biomedical Sciences", nameFr: "Santé, Soins Infirmiers & Biomédical", categories: ["Anglophone", "Francophone", "Professional"] },
  { id: "law", nameEn: "Law, Political Science & Governance", nameFr: "Droit & Sciences Politiques", categories: ["Anglophone", "Francophone"] },
  { id: "general", nameEn: "General / Core Curriculum", nameFr: "Tronc Commun / Général", categories: ["Anglophone", "Francophone", "Professional", "International"] },
];

export const OFFICIAL_SUBJECTS: string[] = [
  "Mathematics",
  "Further Mathematics",
  "Mathématiques",
  "Physics",
  "Physique-Chimie",
  "Chemistry",
  "Biology",
  "SVT (Sciences de la Vie et de la Terre)",
  "Computer Science",
  "Informatique",
  "Economics",
  "Économie",
  "Accounting / Comptabilité",
  "English Language",
  "English Literature",
  "Français",
  "Philosophie",
  "History",
  "Histoire-Géographie",
  "Geography",
  "Droit / Law",
  "Business Management",
  "Engineering Science",
];

export const STUDY_GOALS = [
  { id: "distinction", en: "Achieve top distinction (A* / Mention Très Bien)", fr: "Obtenir une mention Très Bien (A*)" },
  { id: "pass_strong", en: "Secure strong passes across all core subjects", fr: "Réussir solidement toutes les matières principales" },
  { id: "catch_up", en: "Close weak topic gaps systematically", fr: "Combler mes lacunes sur les chapitres difficiles" },
  { id: "university", en: "Qualify for competitive university entrance", fr: "Préparer un concours d'entrée universitaire" },
];

export const AI_STYLES = [
  {
    id: "Socratic",
    en: "Socratic Mentor — guides step-by-step with hints first",
    fr: "Mentor Socratique — guide étape par étape avec des indices",
  },
  {
    id: "Concise",
    en: "Exam-Focused — concise formulas, marking points & worked steps",
    fr: "Orienté Examen — formules clés, barème et résolution directe",
  },
  {
    id: "Deep",
    en: "Deep Intuitive — thorough conceptual intuition & analogies",
    fr: "Approfondi — explications intuitives détaillées et analogies",
  },
];

export const SUBSCRIPTION_PLANS_FALLBACK: SubscriptionPlan[] = [];

export const DEFAULT_PUBLIC_SETTINGS: PublicSettingsCatalog = {
  countries: COUNTRIES_CATALOG,
  educationSystems: EDUCATION_SYSTEMS_CATALOG,
  educationLevels: EDUCATION_LEVELS_CATALOG,
  specialties: SPECIALTIES_CATALOG,
  officialSubjects: OFFICIAL_SUBJECTS,
  customSubjects: [],
  mergedSubjects: OFFICIAL_SUBJECTS,
  studyGoals: STUDY_GOALS,
  aiStyles: AI_STYLES,
  subscriptionPlans: SUBSCRIPTION_PLANS_FALLBACK,
};

export function getSmartAiPrompts(lang: "EN" | "FR", level: string, subject: string): string[] {
  if (lang === "FR") {
    return [
      `Explique les notions essentielles de ${subject} pour le niveau ${level || "d'examen"}`,
      `Résous étape par étape : 2x² - 5x - 3 = 0`,
      `Donne-moi 3 questions type examen en ${subject} (${level || "programme officiel"})`,
      `Résume la méthode pour réussir un sujet de ${subject}`,
    ];
  }
  return [
    `Explain key ${subject} concepts tailored for ${level || "my exam"}`,
    `Solve step by step: 2x² - 5x - 3 = 0`,
    `Quiz me with 3 ${level || "exam"}-level ${subject} practice questions`,
    `How do examiners award full method marks in ${subject}?`,
  ];
}

export const DEFAULT_CLIENT_FAQ_ENTRIES: FaqEntry[] = [
  {
    id: "faq-gce-1",
    category: "GCE",
    displayOrder: 1,
    isPublished: true,
    questionEn: "Are Cameroon GCE O-Level & A-Level past papers and marking guides available offline?",
    questionFr: "Les annales du GCE O-Level & A-Level avec corrigés sont-elles disponibles hors-ligne ?",
    answerEn:
      "Open Learn -> Past Papers, tap Save/Offline on any GCE paper to store its PDF and marking scheme locally on your phone.",
    answerFr:
      "Ouvrez Apprendre -> Annales PDF, puis appuyez sur Enregistrer sur un sujet GCE pour sauvegarder le PDF et son corrigé sur votre téléphone.",
  },
  {
    id: "faq-gce-2",
    category: "GCE",
    displayOrder: 2,
    isPublished: true,
    questionEn: "How does the AI Tutor grade GCE structured & essay questions?",
    questionFr: "Comment le Tuteur IA évalue-t-il les questions rédigées du GCE ?",
    answerEn:
      "Choose Exam-Focused or Socratic mode in AI Tutor or take a Mock Exam. Grading follows GCE Board marking points with method marks.",
    answerFr:
      "Choisissez le mode Orienté Examen ou Socratique dans le Tuteur IA. La correction suit le barème du GCE Board point par point.",
  },
  {
    id: "faq-bac-1",
    category: "Bac",
    displayOrder: 3,
    isPublished: true,
    questionEn: "Which Baccalauréat, Probatoire & BEPC series are supported?",
    questionFr: "Quelles séries du Baccalauréat, Probatoire et BEPC sont couvertes ?",
    answerEn:
      "MINDORA covers Francophone series C, D, A4, TI, E, F, and G aligned with official MINESEC curricula.",
    answerFr:
      "MINDORA couvre les séries C, D, A4, TI, E, F et G (BEPC, Probatoire, Baccalauréat) alignées sur les programmes MINESEC.",
  },
  {
    id: "faq-bac-2",
    category: "Bac",
    displayOrder: 4,
    isPublished: true,
    questionEn: "Can I revise for the Baccalauréat without an internet connection?",
    questionFr: "Puis-je réviser mon Baccalauréat sans connexion internet ?",
    answerEn:
      "Yes. Your flashcard decks, downloaded Bac PDF past papers, favorites, and offline mock exams work offline and sync upon reconnection.",
    answerFr:
      "Oui. Vos paquets de fiches SM-2, annales PDF téléchargées, favoris et examens blancs fonctionnent hors-ligne et se synchronisent à la reconnexion.",
  },
  {
    id: "faq-pay-1",
    category: "Payments",
    displayOrder: 5,
    isPublished: true,
    questionEn: "How do MINDORA credits and Mobile Money subscriptions work?",
    questionFr: "Comment fonctionnent les crédits MINDORA et le paiement Mobile Money ?",
    answerEn:
      "Plans are priced in XAF (MTN Mobile Money, Orange Money, cards). You also earn free credits by sharing verified study documents (+2 to +10 cr).",
    answerFr:
      "Les offres sont en XAF (MTN Mobile Money, Orange Money, carte bancaire). Vous gagnez aussi des crédits gratuits en partageant des documents (+2 à +10 cr).",
  },
  {
    id: "faq-tech-1",
    category: "Technical",
    displayOrder: 6,
    isPublished: true,
    questionEn: "How does the SM-2 flashcard spaced-repetition system work offline?",
    questionFr: "Comment fonctionne la répétition espacée SM-2 hors-ligne ?",
    answerEn:
      "Your reviews are applied locally with SM-2 intervals (1d -> 6d -> ease factor) and queued for automatic synchronization once back online.",
    answerFr:
      "Vos révisions sont calculées localement selon SM-2 (1j -> 6j -> facteur de facilité) puis synchronisées automatiquement dès le retour du réseau.",
  },
  {
    id: "faq-acc-1",
    category: "Account",
    displayOrder: 7,
    isPublished: true,
    questionEn: "Are my email and phone number hidden from other students?",
    questionFr: "Mon e-mail et mon numéro sont-ils masqués aux autres élèves ?",
    answerEn:
      "Yes. Public profiles, study groups, and leaderboards never expose your personal phone number or email address.",
    answerFr:
      "Oui. Les profils publics, groupes d'étude et classements n'affichent jamais votre e-mail ni votre numéro de téléphone.",
  },
  {
    id: "faq-ai-1",
    category: "AI",
    displayOrder: 8,
    isPublished: true,
    questionEn: "What is the difference between Socratic Mentor and Exam-Focused AI?",
    questionFr: "Quelle est la différence entre Mentor Socratique et Orienté Examen ?",
    answerEn:
      "Socratic Mentor guides you step-by-step with hints first; Exam-Focused gives concise formulas, worked steps, and marking-scheme points.",
    answerFr:
      "Le Mentor Socratique vous guide étape par étape avec des indices ; Orienté Examen fournit directement formules clés, méthode et barème.",
  },
];

