import {
  QuestionType,
  type AboutMetadata,
  type AchievementCatalogItem,
  type FaqEntry,
  type OfficialFlashcardDeck,
  type OfficialMockExam,
  type PastPaper,
  type QuotaConfig,
  type SubscriptionPlan,
  type SupportContact,
} from "../src/types/mindora";

export interface CountryCatalogItem {
  code: string;
  name: string;
  nameFr: string;
  systems: string[];
}

export interface EducationSystemItem {
  id: string;
  nameEn: string;
  nameFr: string;
  category: "Anglophone" | "Francophone" | "Professional" | "International";
  language: "EN" | "FR" | "BOTH";
  countries: string[];
}

export interface EducationLevelItem {
  id: string;
  name: string;
  nameFr: string;
  systemId: string;
  category: "Anglophone" | "Francophone" | "Professional" | "International";
  cycle: string;
  cycleFr: string;
  source: "MINESEC" | "MINESUP" | "INTERNATIONAL";
  order: number;
  language: "EN" | "FR" | "BOTH";
}

export interface SpecialtyItem {
  id: string;
  nameEn: string;
  nameFr: string;
  categories: Array<"Anglophone" | "Francophone" | "Professional" | "International">;
}

export const COUNTRIES_CATALOG: CountryCatalogItem[] = [
  {
    code: "CM",
    name: "Cameroon",
    nameFr: "Cameroun",
    systems: ["Anglophone", "Francophone", "Professional"],
  },
  {
    code: "NG",
    name: "Nigeria",
    nameFr: "Nigéria",
    systems: ["Anglophone", "International"],
  },
  {
    code: "FR",
    name: "France",
    nameFr: "France",
    systems: ["Francophone", "Professional"],
  },
  {
    code: "GB",
    name: "United Kingdom",
    nameFr: "Royaume-Uni",
    systems: ["Anglophone", "International"],
  },
  {
    code: "US",
    name: "United States",
    nameFr: "États-Unis",
    systems: ["Anglophone", "International"],
  },
  {
    code: "INTL",
    name: "International",
    nameFr: "International",
    systems: ["Anglophone", "Francophone", "Professional", "International"],
  },
];

export const EDUCATION_SYSTEMS_CATALOG: EducationSystemItem[] = [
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

export const EDUCATION_LEVELS_CATALOG: EducationLevelItem[] = [
  // Anglophone MINESEC Secondary
  { id: "ang-form-1", name: "Form 1", nameFr: "Form 1 (6ème Anglophone)", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 1, language: "EN" },
  { id: "ang-form-2", name: "Form 2", nameFr: "Form 2 (5ème Anglophone)", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 2, language: "EN" },
  { id: "ang-form-3", name: "Form 3", nameFr: "Form 3 (4ème Anglophone)", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 3, language: "EN" },
  { id: "ang-form-4", name: "Form 4", nameFr: "Form 4 (3ème Anglophone)", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 4, language: "EN" },
  { id: "ang-form-5", name: "Form 5", nameFr: "Form 5", systemId: "Anglophone", category: "Anglophone", cycle: "First Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 5, language: "EN" },
  { id: "ang-gce-ol", name: "GCE O-Level", nameFr: "GCE Ordinary Level", systemId: "Anglophone", category: "Anglophone", cycle: "National Exam", cycleFr: "Examen National", source: "MINESEC", order: 6, language: "EN" },
  { id: "ang-l6", name: "Lower Sixth", nameFr: "Lower Sixth (1ère Anglophone)", systemId: "Anglophone", category: "Anglophone", cycle: "Second Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 7, language: "EN" },
  { id: "ang-u6", name: "Upper Sixth", nameFr: "Upper Sixth (Terminale Anglophone)", systemId: "Anglophone", category: "Anglophone", cycle: "Second Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 8, language: "EN" },
  { id: "ang-gce-al", name: "GCE A-Level", nameFr: "GCE Advanced Level", systemId: "Anglophone", category: "Anglophone", cycle: "National Exam", cycleFr: "Examen National", source: "MINESEC", order: 9, language: "EN" },
  // Anglophone MINESUP Higher Education
  { id: "ang-hnd", name: "HND", nameFr: "HND (Higher National Diploma)", systemId: "Anglophone", category: "Anglophone", cycle: "Higher Education", cycleFr: "Enseignement Supérieur", source: "MINESUP", order: 10, language: "EN" },
  { id: "ang-bachelor", name: "Bachelor", nameFr: "Bachelor / Licence", systemId: "Anglophone", category: "Anglophone", cycle: "Undergraduate", cycleFr: "1er Cycle Universitaire", source: "MINESUP", order: 11, language: "EN" },
  { id: "ang-master", name: "Master", nameFr: "Master", systemId: "Anglophone", category: "Anglophone", cycle: "Postgraduate", cycleFr: "2ème Cycle Universitaire", source: "MINESUP", order: 12, language: "EN" },
  { id: "ang-phd", name: "PhD", nameFr: "PhD / Doctorat", systemId: "Anglophone", category: "Anglophone", cycle: "Doctorate", cycleFr: "3ème Cycle / Doctorat", source: "MINESUP", order: 13, language: "EN" },

  // Francophone MINESEC Secondary
  { id: "fr-6e", name: "6ème", nameFr: "6ème", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 20, language: "FR" },
  { id: "fr-5e", name: "5ème", nameFr: "5ème", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 21, language: "FR" },
  { id: "fr-4e", name: "4ème", nameFr: "4ème", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 22, language: "FR" },
  { id: "fr-3e", name: "3ème", nameFr: "3ème", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle", cycleFr: "1er Cycle", source: "MINESEC", order: 23, language: "FR" },
  { id: "fr-bepc", name: "BEPC", nameFr: "BEPC (Brevet d'Études du Premier Cycle)", systemId: "Francophone", category: "Francophone", cycle: "Examen National", cycleFr: "Examen National", source: "MINESEC", order: 24, language: "FR" },
  { id: "fr-2nde", name: "2nde", nameFr: "Seconde (2nde)", systemId: "Francophone", category: "Francophone", cycle: "2nd Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 25, language: "FR" },
  { id: "fr-1ere", name: "1ère", nameFr: "Première (1ère)", systemId: "Francophone", category: "Francophone", cycle: "2nd Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 26, language: "FR" },
  { id: "fr-probatoire", name: "Probatoire", nameFr: "Probatoire", systemId: "Francophone", category: "Francophone", cycle: "Examen National", cycleFr: "Examen National", source: "MINESEC", order: 27, language: "FR" },
  { id: "fr-tle", name: "Terminale", nameFr: "Terminale (C, D, A4, TI)", systemId: "Francophone", category: "Francophone", cycle: "2nd Cycle", cycleFr: "2nd Cycle", source: "MINESEC", order: 28, language: "FR" },
  { id: "fr-bac", name: "Baccalauréat", nameFr: "Baccalauréat", systemId: "Francophone", category: "Francophone", cycle: "Examen National", cycleFr: "Examen National", source: "MINESEC", order: 29, language: "FR" },
  // Francophone MINESUP Higher Education
  { id: "fr-bts", name: "BTS", nameFr: "BTS (Brevet de Technicien Supérieur)", systemId: "Francophone", category: "Francophone", cycle: "Supérieur Court", cycleFr: "Supérieur Professionnel", source: "MINESUP", order: 30, language: "FR" },
  { id: "fr-bref", name: "BREF", nameFr: "BREF (Brevet Professionnel de Référence)", systemId: "Francophone", category: "Francophone", cycle: "Supérieur / Pro", cycleFr: "Supérieur / Pro", source: "MINESUP", order: 31, language: "FR" },
  { id: "fr-licence", name: "Licence", nameFr: "Licence (L1 / L2 / L3)", systemId: "Francophone", category: "Francophone", cycle: "1er Cycle Universitaire", cycleFr: "1er Cycle Universitaire", source: "MINESUP", order: 32, language: "FR" },
  { id: "fr-master", name: "Master", nameFr: "Master (M1 / M2)", systemId: "Francophone", category: "Francophone", cycle: "2ème Cycle Universitaire", cycleFr: "2ème Cycle Universitaire", source: "MINESUP", order: 33, language: "FR" },
  { id: "fr-doctorat", name: "Doctorat", nameFr: "Doctorat", systemId: "Francophone", category: "Francophone", cycle: "3ème Cycle Universitaire", cycleFr: "3ème Cycle Universitaire", source: "MINESUP", order: 34, language: "FR" },

  // Professional / Vocational
  { id: "pro-cap", name: "CAP", nameFr: "CAP (Certificat d'Aptitude Professionnelle)", systemId: "Professional", category: "Professional", cycle: "Vocational", cycleFr: "Formation Professionnelle", source: "MINESEC", order: 40, language: "BOTH" },
  { id: "pro-bep", name: "BEP", nameFr: "BEP (Brevet d'Études Professionnelles)", systemId: "Professional", category: "Professional", cycle: "Vocational", cycleFr: "Formation Professionnelle", source: "MINESEC", order: 41, language: "BOTH" },
  { id: "pro-bref", name: "BREF", nameFr: "BREF (Formation Professionnelle)", systemId: "Professional", category: "Professional", cycle: "Technical Higher", cycleFr: "Qualification Technique", source: "MINESUP", order: 42, language: "BOTH" },
  { id: "pro-bts", name: "BTS", nameFr: "BTS (Technique & Commerce)", systemId: "Professional", category: "Professional", cycle: "Higher National", cycleFr: "Supérieur Technique", source: "MINESUP", order: 43, language: "FR" },
  { id: "pro-hnd", name: "HND", nameFr: "HND (Higher National Diploma)", systemId: "Professional", category: "Professional", cycle: "Higher National", cycleFr: "Diplôme Supérieur Technique", source: "MINESUP", order: 44, language: "EN" },

  // International
  { id: "intl-igcse", name: "Cambridge IGCSE", nameFr: "Cambridge IGCSE", systemId: "International", category: "International", cycle: "Secondary", cycleFr: "Secondaire", source: "INTERNATIONAL", order: 50, language: "EN" },
  { id: "intl-ib", name: "IB Diploma (DP1 / DP2)", nameFr: "Baccalauréat International (IB)", systemId: "International", category: "International", cycle: "High School", cycleFr: "Lycée International", source: "INTERNATIONAL", order: 51, language: "BOTH" },
  { id: "intl-waec", name: "WAEC / SS3", nameFr: "WAEC / SS3", systemId: "International", category: "International", cycle: "National Exam", cycleFr: "Examen National", source: "INTERNATIONAL", order: 52, language: "EN" },
  { id: "intl-sat", name: "AP / SAT Prep", nameFr: "AP / SAT Prep", systemId: "International", category: "International", cycle: "College Prep", cycleFr: "Prépa Universitaire", source: "INTERNATIONAL", order: 53, language: "EN" },
];

export const SPECIALTIES_CATALOG: SpecialtyItem[] = [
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

export const SUBJECT_TOPICS: Record<string, string[]> = {
  Mathematics: [
    "Calculus: Differentiation & Chain Rule",
    "Integration by Parts & Substitution",
    "Complex Numbers & Argand Diagrams",
    "Matrices, Determinants & Linear Systems",
    "Vectors in 3D Space",
    "Probability Distributions & Bayes Theorem",
    "Differential Equations",
    "Sequences, Series & Mathematical Induction",
  ],
  "Further Mathematics": [
    "Hyperbolic Functions & Reduction Formulae",
    "Polar Coordinates & Conic Sections",
    "Eigenvalues, Eigenvectors & Diagonalization",
    "Second-Order Differential Equations",
    "Group Theory & Modular Arithmetic",
  ],
  Mathématiques: [
    "Suites Numériques et Récurrence",
    "Fonctions Logarithmes et Exponentielles",
    "Nombres Complexes et Géométrie",
    "Calcul Intégral et Primitives",
    "Probabilités Conditionnelles et Loi Binomiale",
    "Équations Différentielles Linéaires",
  ],
  Physics: [
    "Kinematics & Projectile Motion",
    "Newton's Laws & Momentum Conservation",
    "Electrostatics & Electric Fields",
    "Electromagnetic Induction & Faraday's Law",
    "Simple Harmonic Motion & Waves",
    "Thermodynamics & Ideal Gas Laws",
    "Quantum Photoelectric Effect & Nuclear Decay",
  ],
  "Physique-Chimie": [
    "Cinématique et Lois de Newton",
    "Ondes Mécaniques et Diffraction",
    "Cinétique Chimique et Catalyse",
    "Acides, Bases et Courbes de Titrage",
    "Induction Électromagnétique",
  ],
  Chemistry: [
    "Atomic Structure & Periodicity",
    "Chemical Bonding & Molecular Geometry",
    "Chemical Energetics & Hess's Law",
    "Chemical Equilibrium & Le Chatelier's Principle",
    "Acids, Bases, Buffers & pH Titration",
    "Organic Reaction Mechanisms & Isomerism",
    "Electrochemistry & Redox Potentials",
  ],
  Biology: [
    "Cell Ultrastructure & Membrane Transport",
    "Enzymes & Metabolic Kinetics",
    "DNA Replication & Protein Synthesis",
    "Cellular Respiration & Photosynthesis",
    "Mendelian Genetics & Inheritance",
    "Nervous & Hormonal Coordination",
  ],
  "SVT (Sciences de la Vie et de la Terre)": [
    "Génétique et Brassage Chromosomique",
    "Immunologie et Réponse Adaptative",
    "Géodynamique Interne et Tectonique",
    "Métabolisme Énergétique Cellulaire",
  ],
  "Computer Science": [
    "Binary Logic, Gates & Boolean Algebra",
    "Data Structures: Stacks, Queues & Trees",
    "Sorting & Searching Algorithms Complexity",
    "Relational Databases & SQL Normalization",
    "Computer Networks, TCP/IP & Security",
    "Object-Oriented Programming Paradigms",
  ],
  Informatique: [
    "Algorithmique et Structures de Données",
    "Bases de Données Relationnelles et SQL",
    "Architecture des Réseaux et Protocoles TCP/IP",
    "Systèmes d'Exploitation et Logique Booléenne",
  ],
  Economics: [
    "Supply, Demand & Price Elasticity",
    "Market Structures: Monopoly & Oligopoly",
    "National Income Accounting & GDP",
    "Monetary & Fiscal Policy Transmission",
    "International Trade & Comparative Advantage",
  ],
  "English Language": [
    "Critical Essay Structure & Thesis Framing",
    "Comprehension & Inference Analysis",
    "Summary Writing & Register Precision",
    "Grammar, Syntax & Punctuation Mastery",
  ],
  Français: [
    "Méthodologie de la Dissertation",
    "Commentaire Composé & Procédés Stylistiques",
    "Argumentation et Connecteurs Logiques",
    "Synthèse de Documents",
  ],
};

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

export const OFFICIAL_PAST_PAPERS_CATALOG: Omit<PastPaper, "isDownloaded">[] = [
  {
    id: "pp-math-2024",
    title: "GCE A-Level Pure Mathematics Paper 2 — Calculus & Algebra",
    subject: "Mathematics",
    level: "Upper Sixth",
    examBoard: "GCE",
    country: "Cameroon",
    year: 2024,
    session: "June",
    durationMinutes: 180,
    hasMarkScheme: true,
    summary: "Partial fractions, integration by parts, differential equations, complex roots, and 3D vector planes.",
    sampleQuestions: [
      "1. (a) Express (3x + 5) / ((x - 1)(x + 2)) in partial fractions. [4 marks]",
      "   (b) Hence evaluate the definite integral from x = 2 to x = 4, leaving your answer in logarithmic form. [5 marks]",
      "2. Solve the differential equation dy/dx = y * cos(x) given y = 2 when x = 0. [6 marks]",
      "3. Find the Cartesian equation of the plane passing through A(1, 0, 2), B(2, 1, 0), and C(0, 3, 1). [7 marks]",
    ],
    markSchemeHighlights: [
      "Q1(a): M1 for identity 3x+5 = A(x+2) + B(x-1); A1 A=8/3, A1 B=1/3.",
      "Q1(b): M1 ln|x-1| and ln|x+2|; A1 exact form (8/3)ln(3) + (1/3)ln(3/2).",
      "Q2: M1 separating variables (1/y)dy = cos(x)dx; M1 ln|y| = sin(x) + C; A1 y = 2e^(sin x).",
    ],
  },
  {
    id: "pp-phys-2024",
    title: "GCE A-Level Physics Paper 2 — Fields, Waves & Quantum",
    subject: "Physics",
    level: "Upper Sixth",
    examBoard: "GCE",
    country: "Cameroon",
    year: 2024,
    session: "June",
    durationMinutes: 150,
    hasMarkScheme: true,
    summary: "Electrostatic potential graphs, Faraday-Lenz electromagnetic induction, interference fringes, and photoelectric thresholds.",
    sampleQuestions: [
      "1. State Faraday's law and Lenz's law of electromagnetic induction. Explain why Lenz's law is a consequence of energy conservation. [5 marks]",
      "2. Monochromatic light of wavelength 420 nm strikes a metal surface with work function 2.15 eV. Calculate the maximum kinetic energy of emitted photoelectrons. [4 marks]",
      "3. Derive the expression for fringe separation in Young's double-slit experiment, stating all assumptions. [5 marks]",
    ],
    markSchemeHighlights: [
      "Q1: Induced EMF proportional to rate of change of magnetic flux linkage; opposes the change causing it.",
      "Q2: E = hc/λ = 4.73×10⁻¹⁹ J (2.95 eV); K_max = 2.95 - 2.15 = 0.80 eV (1.28×10⁻¹⁹ J).",
    ],
  },
  {
    id: "pp-chem-2023",
    title: "GCE A-Level Chemistry Paper 2 — Energetics, Equilibria & Organic",
    subject: "Chemistry",
    level: "GCE A-Level",
    examBoard: "GCE",
    country: "Cameroon",
    year: 2023,
    session: "June",
    durationMinutes: 150,
    hasMarkScheme: true,
    summary: "Buffer pH calculations, Born-Haber cycles, Kp equilibrium shifts, and nucleophilic substitution mechanisms.",
    sampleQuestions: [
      "1. Calculate the pH of a buffer containing 0.25 mol/dm³ ethanoic acid (Ka = 1.74×10⁻⁵) and 0.15 mol/dm³ sodium ethanoate. [4 marks]",
      "2. Outline the mechanism for the reaction between 2-bromo-2-methylpropane and aqueous OH⁻ ions, naming the rate-determining step. [5 marks]",
    ],
    markSchemeHighlights: [
      "Q1: [H⁺] = Ka × ([acid]/[salt]) = 2.9×10⁻⁵; pH = -log10(2.9×10⁻⁵) = 4.54.",
      "Q2: SN1 unimolecular mechanism: slow heterolytic C-Br fission forming tertiary carbocation intermediate.",
    ],
  },
  {
    id: "pp-cs-2024",
    title: "Computer Science Paper 2 — Algorithms & Databases",
    subject: "Computer Science",
    level: "HND",
    examBoard: "HND",
    country: "Cameroon",
    year: 2024,
    session: "June",
    durationMinutes: 150,
    hasMarkScheme: true,
    summary: "Binary search trees, Big-O sorting trace tables, 3NF database normalization, and SQL joins.",
    sampleQuestions: [
      "1. Trace a breadth-first traversal of the given directed graph starting at node A using a FIFO queue. [5 marks]",
      "2. Normalize the StudentEnrollment table to Third Normal Form (3NF), identifying primary and foreign keys. [6 marks]",
    ],
    markSchemeHighlights: [
      "Q1: Track visited set to prevent revisiting cycles; queue order A -> B, C -> D, E -> F.",
      "Q2: Remove partial dependencies (2NF) and transitive dependency CourseTitle -> DeptHead (3NF).",
    ],
  },
  {
    id: "pp-bac-math-2024",
    title: "Baccalauréat C & D — Mathématiques Sujet Officiel",
    subject: "Mathématiques",
    level: "Baccalauréat",
    examBoard: "Bac",
    country: "Cameroon",
    year: 2024,
    session: "Session Normale",
    durationMinutes: 240,
    hasMarkScheme: true,
    summary: "Suites récurrentes, nombres complexes, probabilités conditionnelles et étude complète d'une fonction exponentielle.",
    sampleQuestions: [
      "Exercice 1 : Soit (uₙ) définie par u₀ = 2 et uₙ₊₁ = (3uₙ + 2)/(uₙ + 4). Montrer par récurrence que 1 < uₙ ≤ 2.",
      "Exercice 2 : Résoudre dans ℂ l'équation z² - (4 + 2i)z + 3 + 4i = 0 et interpréter géométriquement les images des solutions.",
    ],
    markSchemeHighlights: [
      "Ex 1 : Initialisation n=0 vérifiée ; hérédité par étude de f(x) = (3x+2)/(x+4) strictement croissante sur [1;2].",
      "Ex 2 : Δ = (4+2i)² - 4(3+4i) = 0, racine double z₀ = 2 + i.",
    ],
  },
  {
    id: "pp-bac-pc-2023",
    title: "Baccalauréat C & D — Physique-Chimie (Mécanique & Acides)",
    subject: "Physique-Chimie",
    level: "Baccalauréat",
    examBoard: "Bac",
    country: "Cameroon",
    year: 2023,
    session: "Session Normale",
    durationMinutes: 180,
    hasMarkScheme: true,
    summary: "Mouvement d'un projectile dans le champ de pesanteur, oscillateur RLC et dosage pH-métrique d'un acide faible.",
    sampleQuestions: [
      "1. Établir l'équation cartésienne de la trajectoire d'un projectile lancé avec une vitesse initiale v₀ inclinée d'un angle α.",
      "2. Calculer le pH à l'équivalence lors du titrage de 20 mL d'acide éthanoïque 0,1 mol/L par la soude 0,1 mol/L.",
    ],
    markSchemeHighlights: [
      "Q1 : y(x) = -g/(2v₀²cos²α) x² + x tan α.",
      "Q2 : Solution basique à l'équivalence (ions éthanoate), pH > 7.",
    ],
  },
  {
    id: "pp-waec-math-2024",
    title: "WAEC WASSCE Core Mathematics — Algebra, Geometry & Statistics",
    subject: "Mathematics",
    level: "WAEC / SS3",
    examBoard: "WAEC",
    country: "Nigeria",
    year: 2024,
    session: "May/June",
    durationMinutes: 150,
    hasMarkScheme: true,
    summary: "Quadratic graphs, circle theorems, trigonometry, cumulative frequency curves, and surds.",
    sampleQuestions: [
      "1. Simplify (3√2 - √8)² without using tables or calculators. [4 marks]",
      "2. In a circle with center O, chord AB subtends angle 110° at O. Find the angle subtended at the major arc. [4 marks]",
    ],
    markSchemeHighlights: [
      "Q1: √8 = 2√2, so 3√2 - 2√2 = √2; (√2)² = 2.",
      "Q2: Angle at circumference = 1/2 × angle at center = 55°.",
    ],
  },
  {
    id: "pp-waec-eng-2023",
    title: "WAEC WASSCE English Language — Essay, Comprehension & Summary",
    subject: "English Language",
    level: "WAEC / SS3",
    examBoard: "WAEC",
    country: "Nigeria",
    year: 2023,
    session: "May/June",
    durationMinutes: 120,
    hasMarkScheme: true,
    summary: "Formal letter writing, contextual comprehension analysis, grammatical structures, and concise summary sentences.",
    sampleQuestions: [
      "1. Write an article suitable for publication in a national newspaper on improving science laboratories in secondary schools. [50 marks]",
      "2. In three sentences, one for each, summarize the three causes of youth unemployment identified in the passage. [15 marks]",
    ],
    markSchemeHighlights: [
      "Q1: Award marks for Content (10), Organization (10), Expression (20), Mechanical Accuracy (10).",
      "Q2: Direct complete sentences free from lifting long clauses verbatim.",
    ],
  },
  {
    id: "pp-bepc-fr-2024",
    title: "BEPC — Mathématiques & Raisonnement (MINESEC)",
    subject: "Mathématiques",
    level: "BEPC",
    examBoard: "BEPC",
    country: "Cameroon",
    year: 2024,
    session: "Session Normale",
    durationMinutes: 120,
    hasMarkScheme: true,
    summary: "Théorème de Thalès, théorème de Pythagore, équations du premier degré et statistiques descriptives.",
    sampleQuestions: [
      "1. ABC est un triangle rectangle en A tel que AB = 6 cm et AC = 8 cm. Calculer BC.",
      "2. Résoudre dans ℝ l'inéquation 3x - 5 ≤ x + 7 et représenter les solutions sur une droite graduée.",
    ],
    markSchemeHighlights: [
      "Q1 : BC² = AB² + AC² = 36 + 64 = 100 donc BC = 10 cm.",
      "Q2 : 2x ≤ 12 ⟹ x ≤ 6, S = ]-∞ ; 6].",
    ],
  },
  {
    id: "pp-bts-info-2024",
    title: "BTS — Génie Logiciel & Bases de Données (MINESUP)",
    subject: "Informatique",
    level: "BTS",
    examBoard: "BTS",
    country: "Cameroon",
    year: 2024,
    session: "Session Normale",
    durationMinutes: 180,
    hasMarkScheme: true,
    summary: "Modèle conceptuel des données (MERISE), requêtes SQL avancées et architecture client-serveur.",
    sampleQuestions: [
      "1. Établir le MCD puis le MLD d'un système de gestion des inscriptions universitaires.",
      "2. Écrire la requête SQL affichant le nombre d'étudiants inscrits par spécialité pour l'année en cours.",
    ],
    markSchemeHighlights: [
      "Q1 : Entités Étudiant, Filière, Inscription avec cardinalités (1,n)-(1,1).",
      "Q2 : SELECT filiere_id, COUNT(*) FROM inscriptions GROUP BY filiere_id;",
    ],
  },
];

export const SUBSCRIPTION_PLANS_CATALOG: SubscriptionPlan[] = [
  {
    id: "free",
    name: "Starter",
    nameFr: "Découverte",
    priceMonthlyXaf: 0,
    priceMonthlyUsd: 0,
    creditsMonthly: 0,
    featuresEn: [
      "AI Study Tutor & Calculator access",
      "Unlimited SM-2 Flashcard decks",
      "Personalized Study Planner",
      "Past Paper browser & mark schemes",
    ],
    featuresFr: [
      "Accès au Tuteur IA et à la calculatrice",
      "Paquets de fiches SM-2 illimités",
      "Planning de révision personnalisé",
      "Accès aux annales et corrigés",
    ],
  },
  {
    id: "scholar_plus",
    name: "Scholar Plus",
    nameFr: "Scholar Plus",
    priceMonthlyXaf: 3500,
    priceMonthlyUsd: 6,
    badge: "Popular",
    creditsMonthly: 250,
    featuresEn: [
      "250 AI Tutor & Vision credits / month",
      "Unlimited Study Plans & Mock Exams",
      "AI Flashcard & Mock Exam generation",
      "Priority Document RAG indexing",
    ],
    featuresFr: [
      "250 crédits Tuteur IA & Vision / mois",
      "Plannings et examens blancs illimités",
      "Génération IA de fiches et d'épreuves",
      "Indexation RAG prioritaire des cours",
    ],
  },
  {
    id: "exam_pro",
    name: "Distinction Pro",
    nameFr: "Mention Pro",
    priceMonthlyXaf: 6500,
    priceMonthlyUsd: 11,
    creditsMonthly: 750,
    featuresEn: [
      "750 AI credits / month",
      "Full Past Paper offline archive",
      "Advanced subject readiness diagnostics",
      "Priority academic support desk",
    ],
    featuresFr: [
      "750 crédits IA / mois",
      "Archive complète des annales hors ligne",
      "Diagnostics avancés par matière",
      "Support pédagogique prioritaire",
    ],
  },
];

export const ACHIEVEMENTS_CATALOG: AchievementCatalogItem[] = [
  {
    id: "ach-first-session",
    code: "first_step",
    nameEn: "First Focus Step",
    nameFr: "Premier Pas",
    descriptionEn: "Complete your first scheduled study session.",
    descriptionFr: "Terminez votre première séance de révision planifiée.",
    icon: "🎯",
    conditionType: "sessions_completed",
    conditionValue: 1,
    xpReward: 25,
  },
  {
    id: "ach-5-sessions",
    code: "momentum_builder",
    nameEn: "Momentum Builder",
    nameFr: "Régularité en Marche",
    descriptionEn: "Complete 5 study sessions in your planner.",
    descriptionFr: "Complétez 5 séances d'étude dans votre planning.",
    icon: "📘",
    conditionType: "sessions_completed",
    conditionValue: 5,
    xpReward: 60,
  },
  {
    id: "ach-streak-3",
    code: "streak_3",
    nameEn: "3-Day Spark",
    nameFr: "Flamme 3 Jours",
    descriptionEn: "Maintain a 3-day consecutive study streak.",
    descriptionFr: "Maintenez une série de 3 jours consécutifs d'étude.",
    icon: "🔥",
    conditionType: "streak_days",
    conditionValue: 3,
    xpReward: 50,
  },
  {
    id: "ach-streak-7",
    code: "streak_7",
    nameEn: "Weekly Scholar",
    nameFr: "Assidu 7 Jours",
    descriptionEn: "Maintain a 7-day study streak.",
    descriptionFr: "Maintenez une série de 7 jours consécutifs.",
    icon: "⚡",
    conditionType: "streak_days",
    conditionValue: 7,
    xpReward: 120,
  },
  {
    id: "ach-exam-pass",
    code: "exam_pass",
    nameEn: "Exam Contender",
    nameFr: "Cap Réussite",
    descriptionEn: "Score at least 60% on a timed mock exam.",
    descriptionFr: "Obtenez au moins 60% à un examen blanc chronométré.",
    icon: "🎓",
    conditionType: "exam_score",
    conditionValue: 60,
    xpReward: 50,
  },
  {
    id: "ach-exam-ace",
    code: "exam_ace",
    nameEn: "Distinction Mention",
    nameFr: "Mention Très Bien",
    descriptionEn: "Score 90% or higher on a timed mock exam.",
    descriptionFr: "Obtenez 90% ou plus à un examen blanc.",
    icon: "🏆",
    conditionType: "exam_score",
    conditionValue: 90,
    xpReward: 150,
  },
  {
    id: "ach-flashcards-10",
    code: "sm2_adept",
    nameEn: "Memory Architect",
    nameFr: "Maître SM-2",
    descriptionEn: "Review at least 10 spaced-repetition flashcards.",
    descriptionFr: "Révisez au moins 10 fiches SM-2.",
    icon: "🧠",
    conditionType: "flashcards_reviewed",
    conditionValue: 10,
    xpReward: 40,
  },
  {
    id: "ach-contributor",
    code: "knowledge_sharer",
    nameEn: "Syllabus Contributor",
    nameFr: "Contributeur Cours",
    descriptionEn: "Index your first study document for RAG grounding.",
    descriptionFr: "Indexez votre premier document de cours pour le RAG.",
    icon: "📄",
    conditionType: "documents_contributed",
    conditionValue: 1,
    xpReward: 40,
  },
  {
    id: "ach-social-group",
    code: "community_joiner",
    nameEn: "Peer Collaborator",
    nameFr: "Esprit d'Équipe",
    descriptionEn: "Join or create a study group.",
    descriptionFr: "Rejoignez ou créez un groupe d'étude.",
    icon: "👥",
    conditionType: "groups_joined",
    conditionValue: 1,
    xpReward: 30,
  },
  {
    id: "ach-first-dm",
    code: "direct_connect",
    nameEn: "Study Buddy",
    nameFr: "Binôme d'Étude",
    descriptionEn: "Start a 1-to-1 peer conversation via Direct Messages.",
    descriptionFr: "Envoyez votre premier message direct à un camarade.",
    icon: "💬",
    conditionType: "dms_sent",
    conditionValue: 1,
    xpReward: 25,
  },
  {
    id: "ach-battle-complete",
    code: "battle_challenger",
    nameEn: "Arena Challenger",
    nameFr: "Challenger d'Arène",
    descriptionEn: "Complete your first 10-question peer quiz battle.",
    descriptionFr: "Complétez votre premier duel quiz de 10 questions.",
    icon: "⚔️",
    conditionType: "battles_completed",
    conditionValue: 1,
    xpReward: 60,
  },
  {
    id: "ach-battle-victor",
    code: "battle_victor",
    nameEn: "Battle Champion",
    nameFr: "Champion du Duel",
    descriptionEn: "Win a head-to-head knowledge battle.",
    descriptionFr: "Remportez un duel de connaissances face à un pair.",
    icon: "👑",
    conditionType: "battles_won",
    conditionValue: 1,
    xpReward: 100,
  },
];

export interface BattleQuestionSeed {
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

const BATTLE_QUESTION_BANK: Record<string, BattleQuestionSeed[]> = {
  Mathematics: [
    {
      prompt: "If f(x) = x³ - 3x² + 2, what is f'(2)?",
      options: ["0", "2", "4", "-2"],
      correctAnswer: "0",
      explanation: "f'(x) = 3x² - 6x, so f'(2) = 12 - 12 = 0.",
      topic: "Calculus",
    },
    {
      prompt: "Solve 2x² - 5x - 3 = 0 for x > 0.",
      options: ["3", "1.5", "2", "0.5"],
      correctAnswer: "3",
      explanation: "(2x + 1)(x - 3) = 0 gives x = -0.5 or x = 3.",
      topic: "Algebra",
    },
    {
      prompt: "What is ∫₀¹ 3x² dx?",
      options: ["1", "3", "0.5", "2"],
      correctAnswer: "1",
      explanation: "The antiderivative is x³, evaluated from 0 to 1 equals 1.",
      topic: "Integration",
    },
    {
      prompt: "What is the modulus of the complex number z = 3 + 4i?",
      options: ["5", "7", "25", "1"],
      correctAnswer: "5",
      explanation: "|z| = √(3² + 4²) = √25 = 5.",
      topic: "Complex Numbers",
    },
    {
      prompt: "If sin(θ) = 1/2 and 0° < θ < 90°, what is θ?",
      options: ["30°", "45°", "60°", "15°"],
      correctAnswer: "30°",
      explanation: "In the first quadrant, sin(30°) = 0.5.",
      topic: "Trigonometry",
    },
    {
      prompt: "In an arithmetic sequence u₁ = 4, d = 3, what is u₆?",
      options: ["19", "22", "16", "18"],
      correctAnswer: "19",
      explanation: "u₆ = u₁ + 5d = 4 + 15 = 19.",
      topic: "Sequences",
    },
    {
      prompt: "What is ln(e⁵)?",
      options: ["5", "e", "1/5", "25"],
      correctAnswer: "5",
      explanation: "By inverse property of natural logarithms, ln(eⁿ) = n.",
      topic: "Logarithms",
    },
    {
      prompt: "Two vectors u=(2, -1) and v=(k, 4) are orthogonal when k equals:",
      options: ["2", "-2", "4", "8"],
      correctAnswer: "2",
      explanation: "Dot product u·v = 2k - 4 = 0 ⇒ k = 2.",
      topic: "Vectors",
    },
    {
      prompt: "What is the probability of rolling an even number on a fair 6-sided die?",
      options: ["1/2", "1/3", "2/3", "1/6"],
      correctAnswer: "1/2",
      explanation: "Favorable outcomes {2, 4, 6} out of 6 = 3/6 = 1/2.",
      topic: "Probability",
    },
    {
      prompt: "What is the determinant of [[3, 2], [1, 4]]?",
      options: ["10", "14", "8", "6"],
      correctAnswer: "10",
      explanation: "det = (3×4) - (2×1) = 12 - 2 = 10.",
      topic: "Matrices",
    },
  ],
  Physics: [
    {
      prompt: "What is the SI unit of electric flux?",
      options: ["N·m²/C", "Tesla", "Volt/m", "Ampere"],
      correctAnswer: "N·m²/C",
      explanation: "Electric flux Φ = E·A has units (N/C)·m² = N·m²/C.",
      topic: "Electromagnetism",
    },
    {
      prompt: "A 2 kg mass accelerates at 3 m/s². What is the net force?",
      options: ["6 N", "1.5 N", "5 N", "9 N"],
      correctAnswer: "6 N",
      explanation: "Newton's Second Law: F = ma = 2 × 3 = 6 N.",
      topic: "Mechanics",
    },
    {
      prompt: "What is the kinetic energy of a 4 kg object moving at 3 m/s?",
      options: ["18 J", "12 J", "36 J", "6 J"],
      correctAnswer: "18 J",
      explanation: "KE = ½mv² = 0.5 × 4 × 9 = 18 J.",
      topic: "Energy",
    },
    {
      prompt: "Two resistors of 6 Ω and 3 Ω in parallel have equivalent resistance:",
      options: ["2 Ω", "9 Ω", "4.5 Ω", "1.5 Ω"],
      correctAnswer: "2 Ω",
      explanation: "1/R = 1/6 + 1/3 = 3/6 ⇒ R = 2 Ω.",
      topic: "Circuits",
    },
    {
      prompt: "A wave has frequency 50 Hz and wavelength 4 m. What is its speed?",
      options: ["200 m/s", "12.5 m/s", "54 m/s", "0.08 m/s"],
      correctAnswer: "200 m/s",
      explanation: "v = fλ = 50 × 4 = 200 m/s.",
      topic: "Waves",
    },
    {
      prompt: "Which particle has zero electric charge?",
      options: ["Neutron", "Proton", "Electron", "Alpha particle"],
      correctAnswer: "Neutron",
      explanation: "Neutrons are electrically neutral nucleons.",
      topic: "Nuclear Physics",
    },
    {
      prompt: "Which law links voltage, current, and resistance in an ohmic conductor?",
      options: ["Ohm's Law", "Faraday's Law", "Snell's Law", "Boyle's Law"],
      correctAnswer: "Ohm's Law",
      explanation: "Ohm's Law states V = IR.",
      topic: "Electricity",
    },
    {
      prompt: "At constant temperature, gas pressure is inversely proportional to:",
      options: ["Volume", "Mass", "Density", "Molar mass"],
      correctAnswer: "Volume",
      explanation: "Boyle's Law: PV = constant at fixed T and n.",
      topic: "Thermodynamics",
    },
    {
      prompt: "What is the standard acceleration due to gravity near Earth's surface?",
      options: ["9.81 m/s²", "6.67 m/s²", "3.00 m/s²", "12.4 m/s²"],
      correctAnswer: "9.81 m/s²",
      explanation: "Standard g ≈ 9.81 m/s².",
      topic: "Kinematics",
    },
    {
      prompt: "In simple harmonic motion, restoring force is proportional to:",
      options: ["Displacement from equilibrium", "Velocity squared", "Time", "Mass squared"],
      correctAnswer: "Displacement from equilibrium",
      explanation: "Hooke's law: F = -kx.",
      topic: "Oscillations",
    },
  ],
};

export function buildFallbackBattleQuestions(subject: string, count: number = 10): BattleQuestionSeed[] {
  const bank =
    BATTLE_QUESTION_BANK[subject] ||
    (subject.toLowerCase().includes("math")
      ? BATTLE_QUESTION_BANK.Mathematics
      : subject.toLowerCase().includes("phys")
        ? BATTLE_QUESTION_BANK.Physics
        : null);

  if (bank && bank.length >= count) {
    return bank.slice(0, count);
  }

  const topics = SUBJECT_TOPICS[subject] || [
    "Foundations & Definitions",
    "Core Principles",
    "Quantitative Problem Solving",
    "Analytical Methods",
    "Experimental / Case Analysis",
    "Synthesis & Evaluation",
  ];

  const out: BattleQuestionSeed[] = [];
  for (let i = 0; i < count; i++) {
    const topic = topics[i % topics.length];
    const correct = `Apply the formal ${topic} principle in ${subject}, verify boundary conditions, and justify units/terms`;
    out.push({
      prompt: `Question ${i + 1} (${subject} · ${topic}): Which exam approach earns full credit under GCE/BAC marking guidelines?`,
      options: [
        correct,
        `State an unverified guess for ${topic} without intermediate working`,
        `Omit definitions and use unrelated formulas`,
        `Skip boundary checks completely`,
      ],
      correctAnswer: correct,
      explanation: `Official MINESEC/GCE rubrics award full marks when the governing ${topic} rule, working steps, and conclusion are shown.`,
      topic,
    });
  }
  return out;
}

export const CAMEROON_CITIES: string[] = [
  "Yaoundé",
  "Douala",
  "Buea",
  "Bamenda",
  "Bafoussam",
  "Garoua",
  "Maroua",
  "Ngaoundéré",
  "Limbe",
  "Kribi",
  "Ebolowa",
  "Bertoua",
  "Dschang",
  "Kumba",
  "Nkongsamba",
  "Edéa",
  "Mbalmayo",
  "Foumban",
];

export const DEFAULT_SUPPORT_CONTACTS: SupportContact[] = [
  {
    id: "sc-support-mindora",
    name: "Support MINDORA",
    role: "Student Help & Onboarding Desk",
    roleFr: "Support Étudiants & Accompagnement",
    phone: "+237 655 00 11 22",
    whatsapp: "237655001122",
    email: "support@mindora.cm",
    isActive: true,
    displayOrder: 1,
  },
  {
    id: "sc-admin-principal",
    name: "Admin Principal MINDORA",
    role: "Academic Content & Moderation",
    roleFr: "Administration & Modération Pédagogique",
    phone: "+237 677 00 33 44",
    whatsapp: "237677003344",
    email: "admin@mindora.cm",
    isActive: true,
    displayOrder: 2,
  },
];

export const DEFAULT_FAQ_ENTRIES: FaqEntry[] = [
  {
    id: "faq-acc-1",
    category: "Account",
    displayOrder: 1,
    isPublished: true,
    questionEn: "How do I change my education system, level, or specialty?",
    questionFr: "Comment modifier mon système éducatif, mon niveau ou ma spécialité ?",
    answerEn:
      "Open Profile -> Edit Profile and update your country, education system (Anglophone, Francophone, Professional, International), level, and specialty. Your past papers, groups, and AI Tutor automatically adapt.",
    answerFr:
      "Allez dans Profil -> Modifier le profil et mettez à jour votre pays, système éducatif (Anglophone, Francophone, Technique, International), niveau et spécialité. Vos annales, groupes et le Tuteur IA s'adaptent automatiquement.",
  },
  {
    id: "faq-acc-2",
    category: "Account",
    displayOrder: 2,
    isPublished: true,
    questionEn: "Why did my email change ask for a 6-digit OTP code?",
    questionFr: "Pourquoi le changement d'adresse e-mail demande-t-il un code OTP à 6 chiffres ?",
    answerEn:
      "To keep your account secure, MINDORA sends a 6-digit verification code valid for 10 minutes to your new email address before replacing your primary login email.",
    answerFr:
      "Pour sécuriser votre compte, MINDORA envoie un code de vérification à 6 chiffres valable 10 minutes à votre nouvelle adresse e-mail avant de valider la modification.",
  },
  {
    id: "faq-acc-3",
    category: "Account",
    displayOrder: 3,
    isPublished: true,
    questionEn: "Are my phone number and email visible to other students?",
    questionFr: "Mon numéro de téléphone et mon e-mail sont-ils visibles aux autres étudiants ?",
    answerEn:
      "Never. Public profiles, peer search, leaderboards, and 1-to-1 Direct Messages only display your name, level, school, city, bio, and study stats. Your phone and email remain strictly private.",
    answerFr:
      "Jamais. Les profils publics, la recherche de pairs, le classement et la messagerie directe n'affichent que votre nom, niveau, école, ville, bio et statistiques. Votre téléphone et votre e-mail restent strictement privés.",
  },
  {
    id: "faq-ai-1",
    category: "AI",
    displayOrder: 4,
    isPublished: true,
    questionEn: "What is the difference between Standard, Document RAG, and Socratic AI modes?",
    questionFr: "Quelle est la différence entre les modes Standard, RAG Document et Socratique ?",
    answerEn:
      "Standard mode answers freely with optional study note context. Document RAG grounds answers strictly on one document you attach with inline citations. Socratic mode guides you step-by-step with hints so you master the reasoning.",
    answerFr:
      "Le mode Standard répond librement avec vos notes utiles. Le mode RAG Document s'appuie uniquement sur le cours que vous joignez avec citations précises. Le mode Socratique vous guide étape par étape par des indices.",
  },
  {
    id: "faq-ai-2",
    category: "AI",
    displayOrder: 5,
    isPublished: true,
    questionEn: "Can I attach a photo of a handwritten math or physics exercise?",
    questionFr: "Puis-je envoyer la photo d'un exercice manuscrit de maths ou physique ?",
    answerEn:
      "Yes! In the AI Tutor chat, click the Exercise Photo button to upload an image. The Vision Solver reads equations and diagrams and walks through each marking step.",
    answerFr:
      "Oui ! Dans le Tuteur IA, cliquez sur Photo d'exercice pour importer une image. Le module Vision analyse équations et schémas et détaille chaque étape du barème.",
  },
  {
    id: "faq-ai-3",
    category: "AI",
    displayOrder: 6,
    isPublished: true,
    questionEn: "How do I share an AI tutoring conversation with a classmate?",
    questionFr: "Comment partager une discussion avec le Tuteur IA à un camarade ?",
    answerEn:
      "Click Share Chat inside any AI Tutor conversation to create a read-only link. Your classmate can read the full explanation and click Continue in MINDORA to import it into their workspace.",
    answerFr:
      "Cliquez sur Partager dans une discussion du Tuteur IA pour générer un lien en lecture seule. Votre camarade peut lire l'explication et cliquer sur Continuer dans MINDORA pour l'importer.",
  },
  {
    id: "faq-pay-1",
    category: "Payments",
    displayOrder: 7,
    isPublished: true,
    questionEn: "How do MINDORA credits work and how can I earn free credits?",
    questionFr: "Comment fonctionnent les crédits MINDORA et comment en gagner gratuitement ?",
    answerEn:
      "AI Tutor messages, AI flashcard decks, and AI mock exams consume a small number of credits. You can earn free credits by contributing verified study documents (+2 to +10 credits based on pages/type) or upgrading your plan.",
    answerFr:
      "Les messages du Tuteur IA, la génération de fiches et les examens blancs IA utilisent des crédits. Vous pouvez gagner des crédits gratuits en partageant des documents validés (+2 à +10 crédits selon la taille) ou via un abonnement.",
  },
  {
    id: "faq-pay-2",
    category: "Payments",
    displayOrder: 8,
    isPublished: true,
    questionEn: "How many credits are awarded for uploaded documents?",
    questionFr: "Combien de crédits rapporte chaque document contribué ?",
    answerEn:
      "Once approved by an academic moderator: Images (JPG/PNG) earn +2 credits; PDFs under 5 pages earn +3 credits; PDFs with 5–20 pages earn +5 credits; PDFs over 20 pages earn +10 credits.",
    answerFr:
      "Après validation par la modération : une image (JPG/PNG) rapporte +2 crédits ; un PDF de moins de 5 pages +3 crédits ; un PDF de 5 à 20 pages +5 crédits ; un PDF de plus de 20 pages +10 crédits.",
  },
  {
    id: "faq-pay-3",
    category: "Payments",
    displayOrder: 9,
    isPublished: true,
    questionEn: "What payment methods are supported for Scholar Plus and Distinction Pro?",
    questionFr: "Quels moyens de paiement seront disponibles pour Scholar Plus et Mention Pro ?",
    answerEn:
      "Plans are priced in XAF for Cameroon (MTN Mobile Money, Orange Money, cards via Flutterwave in production). In this standalone demo environment, you can preview tier upgrades immediately from Plans & Credits.",
    answerFr:
      "Les offres sont tarifiées en XAF pour le Cameroun (MTN Mobile Money, Orange Money et cartes bancaires via Flutterwave en production). Dans cet environnement de démonstration, le changement d'offre est testable depuis Abonnements & Crédits.",
  },
  {
    id: "faq-tech-1",
    category: "Technical",
    displayOrder: 10,
    isPublished: true,
    questionEn: "My uploaded document was rejected — what should I do?",
    questionFr: "Mon document contribué a été refusé, que dois-je faire ?",
    answerEn:
      "Open the contribution details page to read the moderator's exact rejection reason, then click Fix & Resubmit to upload a clearer scan, correct the subject/title, or add missing context.",
    answerFr:
      "Ouvrez la page de détail de votre contribution pour lire le motif précis indiqué par l'administrateur, puis cliquez sur Corriger & Soumettre à nouveau.",
  },
  {
    id: "faq-tech-2",
    category: "Technical",
    displayOrder: 11,
    isPublished: true,
    questionEn: "How does the SM-2 flashcard algorithm schedule reviews?",
    questionFr: "Comment l'algorithme SM-2 planifie-t-il mes fiches de révision ?",
    answerEn:
      "After each card flip, rate how well you recalled the answer (0–5). Hard cards reset to 1 day; well-recalled cards expand exponentially (1d -> 6d -> interval × ease factor) so you revise right before forgetting.",
    answerFr:
      "Après chaque fiche, notez votre facilité de mémorisation (0 à 5). Les cartes difficiles reviennent le lendemain ; celles maîtrisées s'espacent progressivement pour optimiser la rétention.",
  },
  {
    id: "faq-gce-1",
    category: "GCE",
    displayOrder: 0,
    isPublished: true,
    questionEn: "Are Cameroon GCE O-Level & A-Level past papers and marking guides available offline?",
    questionFr: "Les annales du GCE O-Level & A-Level avec corrigés sont-elles disponibles hors-ligne ?",
    answerEn:
      "Yes! Open Learn -> Past Papers, tap Save/Offline on any GCE O/A-Level paper to store the PDF and marking highlights directly on your phone for revision without internet.",
    answerFr:
      "Oui ! Allez dans Apprendre -> Annales PDF, puis appuyez sur Enregistrer sur un sujet GCE O/A-Level pour sauvegarder le PDF et son corrigé directement sur votre téléphone.",
  },
  {
    id: "faq-gce-2",
    category: "GCE",
    displayOrder: 0,
    isPublished: true,
    questionEn: "How does the AI Tutor grade GCE structured & essay questions?",
    questionFr: "Comment le Tuteur IA évalue-t-il les questions rédigées du GCE ?",
    answerEn:
      "Select Exam-Focused or Socratic mode in AI Tutor or take a Mock Exam. Our grading rubric follows GCE Board marking points, awarding step-by-step method marks.",
    answerFr:
      "Choisissez le mode Orienté Examen ou Socratique dans le Tuteur IA. Nos barèmes suivent la grille officielle du GCE Board avec attribution des points par étape.",
  },
  {
    id: "faq-bac-1",
    category: "Bac",
    displayOrder: 0,
    isPublished: true,
    questionEn: "Which Baccalauréat, Probatoire & BEPC series are supported?",
    questionFr: "Quelles séries du Baccalauréat, Probatoire et BEPC sont couvertes ?",
    answerEn:
      "MINDORA covers Francophone series C, D, A4, TI, E, F, and G (BEPC, Probatoire, Baccalauréat) aligned with the MINESEC curriculum and local past papers.",
    answerFr:
      "MINDORA couvre les séries C, D, A4, TI, E, F et G (BEPC, Probatoire, Baccalauréat) conformes aux programmes officiels MINESEC avec annales et fiches SM-2 dédiées.",
  },
  {
    id: "faq-bac-2",
    category: "Bac",
    displayOrder: 0,
    isPublished: true,
    questionEn: "Can I train for Baccalauréat exams without an internet connection?",
    questionFr: "Puis-je réviser mon Baccalauréat sans connexion internet ?",
    answerEn:
      "Yes. Your flashcard decks, downloaded Bac PDF past papers, favorites, and offline mock exams work offline and automatically sync your scores once you reconnect.",
    answerFr:
      "Oui. Vos paquets de flashcards SM-2, annales PDF téléchargées du Bac, favoris et examens blancs restent utilisables hors-ligne et se synchronisent dès le retour du réseau.",
  },
  {
    id: "faq-tech-3",
    category: "Technical",
    displayOrder: 12,
    isPublished: true,
    questionEn: "Can I use Past Papers and Study Groups across mobile and desktop?",
    questionFr: "Puis-je utiliser les Annales et les Groupes d'étude sur mobile et ordinateur ?",
    answerEn:
      "Yes. Your study plans, saved offline past papers, real-time group chats, direct messages, and peer battles sync instantly across devices with WebSockets.",
    answerFr:
      "Oui. Vos plannings, annales enregistrées, discussions de groupe en temps réel, messages directs et duels quiz sont synchronisés instantanément sur tous vos écrans.",
  },
  {
    id: "faq-offline-1",
    category: "Offline",
    displayOrder: 13,
    isPublished: true,
    questionEn: "Which MINDORA features work completely offline?",
    questionFr: "Quelles fonctionnalités MINDORA fonctionnent complètement hors-ligne ?",
    answerEn:
      "Your SM-2 flashcard decks, downloaded GCE/BAC PDF past papers, saved favorites, Mistake Notebook, study planner schedule, and local offline calculator remain available without internet. Queued actions automatically sync once you reconnect.",
    answerFr:
      "Vos paquets de flashcards SM-2, annales PDF GCE/BAC téléchargées, favoris enregistrés, carnet d'erreurs, planning de révision et calculatrice locale restent disponibles sans connexion. Les actions en file d'attente se synchronisent dès le retour du réseau.",
  },
  {
    id: "faq-offline-2",
    category: "Offline",
    displayOrder: 14,
    isPublished: true,
    questionEn: "How much storage do downloaded papers and flashcards take?",
    questionFr: "Quel espace de stockage occupent les annales et les flashcards ?",
    answerEn:
      "The app itself is lightweight (under 25 MB on Android), flashcards take only a few kilobytes, and each PDF past paper is typically 0.5–4 MB. You can inspect usage and clear cached files anytime in Settings -> Storage.",
    answerFr:
      "L'application est légère (moins de 25 Mo sur Android), les fiches occupent quelques kilo-octets et chaque annale PDF pèse en moyenne 0,5 à 4 Mo. Vous pouvez consulter l'usage et vider le cache à tout moment dans Paramètres -> Stockage.",
  },
];

export const DEFAULT_ABOUT_METADATA: AboutMetadata = {
  appName: "MINDORA",
  version: "1.0.0",
  taglineEn:
    "Bilingual (EN/FR) Smart Exam Mastery & Collaborative AI Study Companion built for Cameroon and international curricula.",
  taglineFr:
    "Compagnon d'étude IA bilingue (FR/EN) pour la réussite aux examens (BEPC, Probatoire, Bac, GCE O/A-Level, BTS, HND, Licence, Master).",
  madeWithLoveFr: "Fait avec ❤️ au Cameroun",
  madeWithLoveEn: "Made with ❤️ in Cameroon",
  team: [
    {
      id: "tm-1",
      name: "Équipe Pédagogique MINDORA",
      roleEn: "Curriculum Architecture & MINESEC / MINESUP Alignment",
      roleFr: "Architecture Pédagogique & Programmes MINESEC / MINESUP",
      location: "Yaoundé, Cameroun",
    },
    {
      id: "tm-2",
      name: "Pôle Ingénierie & IA",
      roleEn: "AI Tutor, Document RAG & Spaced Repetition Systems",
      roleFr: "Tuteur IA, RAG Documentaire & Répétition Espacée SM-2",
      location: "Douala, Cameroun",
    },
    {
      id: "tm-3",
      name: "Communauté & Modération",
      roleEn: "Peer Study Groups, Quiz Battles & Document Review",
      roleFr: "Groupes d'Étude, Duels Quiz & Modération des Cours",
      location: "Buea & Bamenda, Cameroun",
    },
  ],
  changelog: [
    {
      version: "1.0.0",
      date: "2026-12-01",
      notesEn: [
        "Rich Instagram/LinkedIn-style student profiles with cover photo, school, bio, followers & activity tabs",
        "Complete Help & Support center with 1-click WhatsApp/Email/Phone contacts & searchable bilingual FAQ",
        "Moderated Contribute pipeline with PDF/image preview, page-based credit rewards & admin console",
        "Real-time WebSocket study groups, direct messages, achievements & 10-question quiz battles",
      ],
      notesFr: [
        "Profils étudiants complets (couverture, avatar, bio, école, abonnés, onglets Activité/Succès/Duels/Groupes)",
        "Centre d'aide complet avec contacts directs WhatsApp/E-mail/Téléphone en 1 clic et FAQ bilingue",
        "Workflow Contribute modéré avec prévisualisation PDF/image, calcul automatique des crédits et console admin",
        "Groupes d'étude et messages directs en temps réel (WebSockets), succès et duels quiz",
      ],
    },
    {
      version: "0.9.0",
      date: "2026-11-15",
      notesEn: [
        "ChatGPT-grade AI Tutor with Document RAG & Socratic modes plus shareable transcripts",
        "Full MINESEC/MINESUP taxonomy and custom subject management",
      ],
      notesFr: [
        "Tuteur IA avec modes RAG documentaire et Socratique + liens de partage",
        "Taxonomie complète MINESEC/MINESUP et matières personnalisées",
      ],
    },
  ],
  socialLinks: {
    whatsapp: "https://wa.me/237655001122",
    instagram: "https://instagram.com/mindora.cm",
    youtube: "https://youtube.com/@mindora_cm",
    facebook: "https://facebook.com/mindora.cm",
    tiktok: "https://tiktok.com/@mindora.cm",
  },
  legal: {
    privacyPolicyEn:
      "MINDORA collects only account, learning history (plans, flashcards, mock exams, favorites, mistake notebook), AI chat prompts/uploaded study files, and payment metadata required to deliver personalized study tools. AI requests are shared with Google Gemini only with your explicit in-app consent. Email, phone, and birth date are never shown to peers. Export your data or delete your account anytime in Settings, or write to support@mindora.dev.",
    privacyPolicyFr:
      "MINDORA collecte uniquement les données de compte, l'historique d'apprentissage (planning, flashcards, examens blancs, favoris, carnet d'erreurs), les échanges/documents du Tuteur IA et les métadonnées de paiement nécessaires à vos révisions. Les requêtes IA sont transmises à Google Gemini uniquement avec votre consentement explicite. E-mail, téléphone et date de naissance restent privés. Export JSON ou suppression définitive possible à tout moment dans Paramètres, ou via support@mindora.dev.",
    termsOfServiceEn:
      "By using MINDORA, students agree to share respectful, authentic academic materials and avoid spam in study groups or document contributions. Credits earned through verified contributions are non-transferable and used for AI features inside the platform.",
    termsOfServiceFr:
      "En utilisant MINDORA, chaque étudiant s'engage à partager des contenus académiques authentiques et respectueux dans les groupes et contributions. Les crédits attribués après validation servent exclusivement aux fonctionnalités IA de la plateforme.",
    cookiesNoticeEn:
      "MINDORA uses a single HttpOnly session cookie (mindora_sid) strictly for secure authentication plus local UI preference storage (language and theme). No third-party advertising trackers are used.",
    cookiesNoticeFr:
      "MINDORA utilise uniquement un cookie de session sécurisé HttpOnly (mindora_sid) pour l'authentification et vos préférences d'interface (langue et thème). Aucun traceur publicitaire tiers n'est utilisé.",
  },
};

export const DEFAULT_QUOTA_CONFIG: QuotaConfig = {
  betaFreeMode: true,
  tiers: {
    Starter: {
      aiPromptsMonthly: 15,
      flashcardGenMonthly: 5,
      mockExamAiMonthly: 3,
      creditsMonthly: 0,
    },
    "Scholar Plus": {
      aiPromptsMonthly: 250,
      flashcardGenMonthly: 50,
      mockExamAiMonthly: 30,
      creditsMonthly: 250,
    },
    "Distinction Pro": {
      aiPromptsMonthly: 750,
      flashcardGenMonthly: 150,
      mockExamAiMonthly: 100,
      creditsMonthly: 750,
    },
  },
};

export const DEFAULT_OFFICIAL_DECKS: OfficialFlashcardDeck[] = [
  {
    id: "odeck-bac-math-core",
    title: "Bac C & D — Formules Clés (Suites, Complexes, Intégrales)",
    subject: "Mathématiques",
    level: "Baccalauréat",
    description: "Fiches officielles SM-2 des théorèmes et formules indispensables au Baccalauréat.",
    isPublished: true,
    createdAt: "2026-12-01",
    cards: [
      {
        id: "oc-1",
        deckId: "odeck-bac-math-core",
        front: "Formule de Moivre pour (cos θ + i sin θ)ⁿ ?",
        back: "(cos θ + i sin θ)ⁿ = cos(nθ) + i sin(nθ), pour tout entier relatif n.",
        hint: "Pensez à l'écriture exponentielle e^(iθ).",
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: 0,
      },
      {
        id: "oc-2",
        deckId: "odeck-bac-math-core",
        front: "Formule d'intégration par parties sur [a, b] ?",
        back: "∫ₐᵇ u(x)v'(x) dx = [u(x)v(x)]ₐᵇ − ∫ₐᵇ u'(x)v(x) dx.",
        hint: "Dériver u, primitiver v'.",
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: 0,
      },
      {
        id: "oc-3",
        deckId: "odeck-bac-math-core",
        front: "Solution générale de y' + ay = 0 ?",
        back: "y(x) = C · e^(−ax), avec C ∈ ℝ.",
        hint: "Équation différentielle linéaire homogène du 1er ordre.",
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: 0,
      },
    ],
  },
  {
    id: "odeck-gce-phys-core",
    title: "GCE A-Level Physics — Mechanics, Fields & Quantum Essentials",
    subject: "Physics",
    level: "GCE A-Level",
    description: "Official high-yield definitions, laws, and equations aligned with GCE marking schemes.",
    isPublished: true,
    createdAt: "2026-12-01",
    cards: [
      {
        id: "oc-4",
        deckId: "odeck-gce-phys-core",
        front: "State Faraday's law and Lenz's law of electromagnetic induction.",
        back: "Induced EMF is directly proportional to the rate of change of magnetic flux linkage (E = -dΦ/dt), and its direction opposes the change producing it.",
        hint: "Remember the negative sign represents energy conservation.",
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: 0,
      },
      {
        id: "oc-5",
        deckId: "odeck-gce-phys-core",
        front: "Write Einstein's photoelectric equation and define work function Φ.",
        back: "hf = Φ + ½mv²_max, where Φ is the minimum energy required to liberate an electron from the metal surface.",
        hint: "Threshold frequency f₀ = Φ / h.",
        repetitions: 0,
        intervalDays: 1,
        easeFactor: 2.5,
        nextReviewAt: 0,
      },
    ],
  },
];

export const DEFAULT_OFFICIAL_MOCK_EXAMS: OfficialMockExam[] = [
  {
    id: "oexam-gce-math-1",
    title: "GCE A-Level Mathematics — Official Readiness Checkpoint",
    subject: "Mathematics",
    level: "GCE A-Level",
    difficulty: "Standard",
    durationMinutes: 15,
    isPublished: true,
    createdAt: "2026-12-01",
    questions: [
      {
        id: "oq-1",
        prompt: "Evaluate ∫₀¹ (3x² + 2x) dx.",
        type: QuestionType.MCQ,
        options: ["2", "3", "1", "5"],
        correctAnswer: "2",
        explanation: "Antiderivative is x³ + x². At x=1: 1 + 1 = 2; at x=0: 0.",
        topic: "Integration",
        marks: 2,
      },
      {
        id: "oq-2",
        prompt: "Find the modulus of the complex number z = 5 - 12i.",
        type: QuestionType.MCQ,
        options: ["13", "7", "17", "12"],
        correctAnswer: "13",
        explanation: "|z| = √(5² + (-12)²) = √(25 + 144) = √169 = 13.",
        topic: "Complex Numbers",
        marks: 2,
      },
      {
        id: "oq-3",
        prompt: "If dy/dx = 2y and y(0) = 3, what is y(x)?",
        type: QuestionType.MCQ,
        options: ["3e^(2x)", "2e^(3x)", "3e^x", "6x + 3"],
        correctAnswer: "3e^(2x)",
        explanation: "Separating variables gives ln|y| = 2x + C; y(0)=3 gives y = 3e^(2x).",
        topic: "Differential Equations",
        marks: 2,
      },
    ],
  },
  {
    id: "oexam-bac-pc-1",
    title: "Baccalauréat C & D — Sujet Blanc Officiel Physique-Chimie",
    subject: "Physique-Chimie",
    level: "Baccalauréat",
    difficulty: "Standard",
    durationMinutes: 15,
    isPublished: true,
    createdAt: "2026-12-01",
    questions: [
      {
        id: "oq-4",
        prompt: "Dans un circuit RLC série à la résonance d'intensité, l'impédance Z est égale à :",
        type: QuestionType.MCQ,
        options: ["R", "Lω", "1/(Cω)", "R + Lω"],
        correctAnswer: "R",
        explanation: "À la résonance Lω = 1/(Cω), donc Z = √(R² + (Lω - 1/(Cω))²) = R.",
        topic: "Électricité",
        marks: 2,
      },
      {
        id: "oq-5",
        prompt: "Le pH d'une solution aqueuse d'acide fort monoprotique de concentration C = 10⁻² mol/L vaut :",
        type: QuestionType.MCQ,
        options: ["2", "4", "12", "1"],
        correctAnswer: "2",
        explanation: "Pour un acide fort totalement dissocié, pH = -log(C) = -log(10⁻²) = 2.",
        topic: "Acides & Bases",
        marks: 2,
      },
    ],
  },
];

export {
  DEFAULT_SHOWCASE_QA_ENTRIES,
  SHOWCASE_QA_CATEGORIES,
  analyzeShowcaseQaGraph,
} from "./assistantCatalog";

