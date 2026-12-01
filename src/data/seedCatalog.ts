import type {
  AppNotification,
  ContributedDocument,
  Deck,
  HeatmapDay,
  PastPaper,
  StudyGroup,
  StudyPlan,
  SubscriptionPlan,
  TopicMasteryItem,
} from "../types/mindora";

export const SeedCatalog = {
  subjectTopics: {
    Mathematics: [
      "Algebra & Quadratics",
      "Trigonometry",
      "Differentiation",
      "Integration",
      "Differential Equations",
      "Vectors & Matrices",
      "Probability & Statistics",
    ],
    Physics: [
      "Kinematics & Dynamics",
      "Waves & Optics",
      "Electricity & Circuits",
      "Gravitational & Electric Fields",
      "Thermodynamics",
      "Quantum & Nuclear Physics",
    ],
    Chemistry: [
      "Atomic Structure & Bonding",
      "Stoichiometry & Moles",
      "Chemical Energetics",
      "Reaction Kinetics",
      "Equilibrium & Acids",
      "Organic Chemistry",
    ],
    Biology: [
      "Cell Structure & Transport",
      "Enzymes & Metabolism",
      "Genetics & Inheritance",
      "Human Physiology",
      "Ecology & Ecosystems",
    ],
    "Computer Science": [
      "Data Structures & Algorithms",
      "Boolean Logic & Gates",
      "Computer Architecture",
      "Database Normalization",
      "Networking & Security",
    ],
    Economics: [
      "Supply & Demand Elasticity",
      "Market Structures",
      "Macroeconomic Indicators",
      "Monetary & Fiscal Policy",
      "International Trade",
    ],
    Mathématiques: [
      "Suites numériques",
      "Étude de fonctions",
      "Nombres complexes",
      "Probabilités conditionnelles",
      "Géométrie dans l'espace",
    ],
    English: [
      "Reading Comprehension",
      "Summary Writing",
      "Grammar & Syntax",
      "Argumentative Essay",
    ],
    French: [
      "Compréhension de texte",
      "Dissertation",
      "Grammaire et conjugaison",
      "Analyse littéraire",
    ],
  } as Record<string, string[]>,
};

export interface SeedQuestionEntry {
  topic: string;
  questionType: "mcq" | "true_false";
  prompt: string;
  options: { label: string; text: string }[];
  correctAnswer: string;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
}

export const QUESTION_BANK: Record<string, SeedQuestionEntry[]> = {
  Mathematics: [
    {
      topic: "Differentiation",
      questionType: "mcq",
      prompt: "What is the derivative of f(x) = 3x⁴ − 2x² + 5 with respect to x?",
      options: [
        { label: "A", text: "12x³ − 4x" },
        { label: "B", text: "12x⁴ − 4x" },
        { label: "C", text: "3x³ − 4x" },
        { label: "D", text: "12x³ − 2x + 5" },
      ],
      correctAnswer: "A",
      explanation: "Using the power rule d/dx(xⁿ) = n·xⁿ⁻¹: d/dx(3x⁴) = 12x³, d/dx(−2x²) = −4x, and constant 5 differentiates to 0.",
      difficulty: "easy",
    },
    {
      topic: "Integration",
      questionType: "mcq",
      prompt: "Evaluate ∫ (2x + 3) dx from x = 0 to x = 2.",
      options: [
        { label: "A", text: "7" },
        { label: "B", text: "10" },
        { label: "C", text: "8" },
        { label: "D", text: "12" },
      ],
      correctAnswer: "B",
      explanation: "Antiderivative is x² + 3x. Evaluating at 2 gives 4 + 6 = 10, and at 0 gives 0.",
      difficulty: "medium",
    },
    {
      topic: "Trigonometry",
      questionType: "true_false",
      prompt: "True or False: For all real angles θ, sin²(θ) + cos²(θ) = 1.",
      options: [
        { label: "True", text: "True" },
        { label: "False", text: "False" },
      ],
      correctAnswer: "True",
      explanation: "This is the Pythagorean trigonometric identity derived directly from the unit circle equation x² + y² = 1.",
      difficulty: "easy",
    },
    {
      topic: "Algebra & Quadratics",
      questionType: "mcq",
      prompt: "If the quadratic equation x² − 6x + k = 0 has equal real roots, what is the value of k?",
      options: [
        { label: "A", text: "3" },
        { label: "B", text: "6" },
        { label: "C", text: "9" },
        { label: "D", text: "12" },
      ],
      correctAnswer: "C",
      explanation: "Equal roots occur when discriminant Δ = b² − 4ac = 0 ⇒ (−6)² − 4(1)(k) = 0 ⇒ 36 = 4k ⇒ k = 9.",
      difficulty: "medium",
    },
    {
      topic: "Differential Equations",
      questionType: "mcq",
      prompt: "What is the general solution of dy/dx = 2y?",
      options: [
        { label: "A", text: "y = C·e^(2x)" },
        { label: "B", text: "y = 2x + C" },
        { label: "C", text: "y = C·e^(x²)" },
        { label: "D", text: "y = ln(2x) + C" },
      ],
      correctAnswer: "A",
      explanation: "Separating variables: (1/y) dy = 2 dx ⇒ ln|y| = 2x + c ⇒ y = C·e^(2x).",
      difficulty: "hard",
    },
    {
      topic: "Vectors & Matrices",
      questionType: "mcq",
      prompt: "Given vectors u = (2, −1, 3) and v = (1, 4, −2), what is the dot product u · v?",
      options: [
        { label: "A", text: "-8" },
        { label: "B", text: "0" },
        { label: "C", text: "4" },
        { label: "D", text: "-4" },
      ],
      correctAnswer: "A",
      explanation: "u · v = (2)(1) + (−1)(4) + (3)(−2) = 2 − 4 − 6 = −8.",
      difficulty: "medium",
    },
  ],
  Physics: [
    {
      topic: "Kinematics & Dynamics",
      questionType: "mcq",
      prompt: "Which SI unit measures force?",
      options: [
        { label: "A", text: "Newton (N)" },
        { label: "B", text: "Joule (J)" },
        { label: "C", text: "Watt (W)" },
        { label: "D", text: "Pascal (Pa)" },
      ],
      correctAnswer: "A",
      explanation: "By Newton's second law F = m·a, force is measured in kg·m/s², defined as the Newton (N).",
      difficulty: "easy",
    },
    {
      topic: "Electricity & Circuits",
      questionType: "mcq",
      prompt: "Two resistors of 6 Ω and 3 Ω are connected in parallel. What is their equivalent resistance?",
      options: [
        { label: "A", text: "9 Ω" },
        { label: "B", text: "2 Ω" },
        { label: "C", text: "4.5 Ω" },
        { label: "D", text: "1.5 Ω" },
      ],
      correctAnswer: "B",
      explanation: "1/Req = 1/6 + 1/3 = 3/6 = 1/2, therefore Req = 2 Ω.",
      difficulty: "medium",
    },
    {
      topic: "Waves & Optics",
      questionType: "true_false",
      prompt: "True or False: Sound waves can travel through a vacuum.",
      options: [
        { label: "True", text: "True" },
        { label: "False", text: "False" },
      ],
      correctAnswer: "False",
      explanation: "Sound is a mechanical longitudinal wave and requires a material medium (solid, liquid, or gas) to propagate.",
      difficulty: "easy",
    },
    {
      topic: "Thermodynamics",
      questionType: "mcq",
      prompt: "For an ideal gas at constant temperature, doubling the pressure causes the volume to:",
      options: [
        { label: "A", text: "Double" },
        { label: "B", text: "Halve" },
        { label: "C", text: "Quadruple" },
        { label: "D", text: "Remain unchanged" },
      ],
      correctAnswer: "B",
      explanation: "Boyle's Law states P₁V₁ = P₂V₂ at constant temperature, so pressure and volume are inversely proportional.",
      difficulty: "medium",
    },
  ],
  "Computer Science": [
    {
      topic: "Data Structures & Algorithms",
      questionType: "mcq",
      prompt: "What is the worst-case time complexity of binary search on a sorted array of n elements?",
      options: [
        { label: "A", text: "O(n)" },
        { label: "B", text: "O(log n)" },
        { label: "C", text: "O(n log n)" },
        { label: "D", text: "O(1)" },
      ],
      correctAnswer: "B",
      explanation: "Binary search halves the search interval at each comparison step, yielding O(log₂ n) worst-case complexity.",
      difficulty: "easy",
    },
    {
      topic: "Database Normalization",
      questionType: "mcq",
      prompt: "Which normal form removes transitive functional dependencies between non-key attributes?",
      options: [
        { label: "A", text: "1NF" },
        { label: "B", text: "2NF" },
        { label: "C", text: "3NF" },
        { label: "D", text: "UNF" },
      ],
      correctAnswer: "C",
      explanation: "Third Normal Form (3NF) requires 2NF plus no non-key attribute transitively dependent on a candidate key.",
      difficulty: "medium",
    },
    {
      topic: "Boolean Logic & Gates",
      questionType: "true_false",
      prompt: "True or False: A NAND gate is functionally complete and can implement AND, OR, and NOT gates.",
      options: [
        { label: "True", text: "True" },
        { label: "False", text: "False" },
      ],
      correctAnswer: "True",
      explanation: "Both NAND and NOR are universal logic gates capable of constructing any Boolean function.",
      difficulty: "easy",
    },
  ],
  Chemistry: [
    {
      topic: "Stoichiometry & Moles",
      questionType: "mcq",
      prompt: "How many moles are present in 36 g of water (H₂O, molar mass = 18 g/mol)?",
      options: [
        { label: "A", text: "0.5 mol" },
        { label: "B", text: "1.0 mol" },
        { label: "C", text: "2.0 mol" },
        { label: "D", text: "4.0 mol" },
      ],
      correctAnswer: "C",
      explanation: "n = mass / molar mass = 36 / 18 = 2.0 mol.",
      difficulty: "easy",
    },
    {
      topic: "Equilibrium & Acids",
      questionType: "mcq",
      prompt: "What is the pH of a 0.01 mol/L aqueous HCl solution at 25°C?",
      options: [
        { label: "A", text: "1" },
        { label: "B", text: "2" },
        { label: "C", text: "3" },
        { label: "D", text: "12" },
      ],
      correctAnswer: "B",
      explanation: "HCl is a strong acid completely dissociated: [H⁺] = 10⁻² mol/L ⇒ pH = −log₁₀(10⁻²) = 2.",
      difficulty: "medium",
    },
  ],
  Biology: [
    {
      topic: "Cell Structure & Transport",
      questionType: "mcq",
      prompt: "Which organelle is primarily responsible for ATP synthesis via aerobic respiration?",
      options: [
        { label: "A", text: "Ribosome" },
        { label: "B", text: "Golgi apparatus" },
        { label: "C", text: "Mitochondrion" },
        { label: "D", text: "Lysosome" },
      ],
      correctAnswer: "C",
      explanation: "Mitochondria host the Krebs cycle and oxidative phosphorylation to generate cellular ATP.",
      difficulty: "easy",
    },
  ],
  Economics: [
    {
      topic: "Supply & Demand Elasticity",
      questionType: "mcq",
      prompt: "If price elasticity of demand (PED) is −2.5, demand is classified as:",
      options: [
        { label: "A", text: "Price elastic" },
        { label: "B", text: "Price inelastic" },
        { label: "C", text: "Unitary elastic" },
        { label: "D", text: "Perfectly inelastic" },
      ],
      correctAnswer: "A",
      explanation: "Because |PED| = 2.5 > 1, quantity demanded changes proportionally more than price.",
      difficulty: "easy",
    },
  ],
  Mathématiques: [
    {
      topic: "Nombres complexes",
      questionType: "mcq",
      prompt: "Quelle est la valeur de e^(i·π) + 1 ?",
      options: [
        { label: "A", text: "0" },
        { label: "B", text: "2" },
        { label: "C", text: "i" },
        { label: "D", text: "-1" },
      ],
      correctAnswer: "A",
      explanation: "D'après l'identité d'Euler, e^(iπ) = −1, donc e^(iπ) + 1 = 0.",
      difficulty: "easy",
    },
    {
      topic: "Étude de fonctions",
      questionType: "mcq",
      prompt: "Quelle est la dérivée de f(x) = ln(x) pour x > 0 ?",
      options: [
        { label: "A", text: "e^x" },
        { label: "B", text: "1/x" },
        { label: "C", text: "x·ln(x)" },
        { label: "D", text: "-1/x²" },
      ],
      correctAnswer: "B",
      explanation: "La fonction logarithme népérien ln(x) a pour dérivée 1/x sur ]0, +∞[.",
      difficulty: "easy",
    },
  ],
};

export function createSeedPlans(): StudyPlan[] {
  const now = Date.now();
  const dayMs = 86_400_000;
  return [
    {
      id: "plan-seed-1",
      planType: "exam",
      title: "GCE A-Level STEM Intensive",
      subject: "Mathematics",
      examSystem: "GCE",
      examLevel: "Advanced Level",
      targetDateMillis: now + 42 * dayMs,
      dailyMinutes: 45,
      isActive: true,
      sessions: [
        {
          id: "sess-1",
          planId: "plan-seed-1",
          title: "Differentiation & Chain Rule",
          subject: "Mathematics",
          topic: "Differentiation",
          objective: "Master product, quotient, and chain rule problems from GCE Paper 1.",
          scheduledForMillis: now + 2 * 3_600_000,
          durationMinutes: 35,
          status: "scheduled",
        },
        {
          id: "sess-2",
          planId: "plan-seed-1",
          title: "Integration by Parts & Substitution",
          subject: "Mathematics",
          topic: "Integration",
          objective: "Solve definite integrals and area-under-curve questions.",
          scheduledForMillis: now + dayMs,
          durationMinutes: 40,
          status: "scheduled",
        },
        {
          id: "sess-3",
          planId: "plan-seed-1",
          title: "Algebra & Quadratic Discriminants",
          subject: "Mathematics",
          topic: "Algebra & Quadratics",
          objective: "Analyze roots using Δ = b² − 4ac and factor theorem.",
          scheduledForMillis: now - dayMs,
          durationMinutes: 30,
          status: "completed",
        },
      ],
    },
  ];
}

export function createSeedDecks(): Deck[] {
  const now = Date.now();
  return [
    {
      id: "deck-maths-1",
      title: "Calculus & Core Theorems",
      subject: "Mathematics",
      description: "Essential derivatives, integrals, and Euler identities for A-Level & Bac.",
      cards: [
        {
          id: "card-1",
          deckId: "deck-maths-1",
          front: "Derivative of sin(x) and cos(x)?",
          back: "d/dx(sin x) = cos(x)\nd/dx(cos x) = −sin(x)",
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          nextReviewAtMillis: now - 1000,
        },
        {
          id: "card-2",
          deckId: "deck-maths-1",
          front: "Integration by parts formula?",
          back: "∫ u dv = u·v − ∫ v du",
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          nextReviewAtMillis: now - 1000,
        },
        {
          id: "card-3",
          deckId: "deck-maths-1",
          front: "Euler's Identity?",
          back: "e^(iπ) + 1 = 0",
          easeFactor: 2.6,
          intervalDays: 1,
          repetitions: 1,
          nextReviewAtMillis: now - 1000,
        },
      ],
    },
    {
      id: "deck-physics-1",
      title: "Mechanics & Electromagnetism",
      subject: "Physics",
      description: "Newton's laws, Ohm's law, wave equations, and field intensity.",
      cards: [
        {
          id: "card-4",
          deckId: "deck-physics-1",
          front: "State Newton's Second Law of Motion.",
          back: "F = dp/dt = m·a (for constant mass), in Newtons (kg·m/s²).",
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          nextReviewAtMillis: now - 1000,
        },
        {
          id: "card-5",
          deckId: "deck-physics-1",
          front: "Equivalent resistance of R₁ and R₂ in parallel?",
          back: "1/Req = 1/R₁ + 1/R₂  ⇒  Req = (R₁·R₂) / (R₁ + R₂)",
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          nextReviewAtMillis: now - 1000,
        },
      ],
    },
  ];
}

export function createSeedPastPapers(): PastPaper[] {
  return [
    {
      id: "pap-gce-math-2024",
      title: "GCE A-Level Further Mathematics Paper 1 (Pure)",
      subject: "Mathematics",
      examSystem: "GCE",
      examLevel: "A-Level",
      examYear: 2024,
      session: "June Official",
      language: "en",
      fileName: "gce-al-maths-2024-p1.pdf",
      fileSizeLabel: "1.4 MB",
      downloadCount: 142,
      samplePages: [
        "MINESEC / CAMEROON GCE BOARD — June 2024\nAdvanced Level Mathematics — Paper 1 (Pure Mathematics)\nTime Allowed: 3 Hours\n\nSection A (Compulsory):\n1. Solve the differential equation dy/dx + 2y = e^(−x) given y(0) = 2.\n2. Find the stationary points of f(x) = x³ − 3x² − 9x + 4 and classify each point.",
        "Section B (Calculus & Vectors):\n3. Evaluate ∫₀^(π/2) x·cos(x) dx using integration by parts.\n4. Two planes Π₁: 2x − y + z = 5 and Π₂: x + y − 2z = 1 intersect along line L. Determine the vector equation of L.",
      ],
    },
    {
      id: "pap-bac-math-2024",
      title: "Baccalauréat C & D — Mathématiques Épreuve Officielle",
      subject: "Mathématiques",
      examSystem: "Francophone",
      examLevel: "Bac",
      examYear: 2024,
      session: "Session Normale",
      language: "fr",
      fileName: "bac-c-maths-2024.pdf",
      fileSizeLabel: "1.1 MB",
      downloadCount: 98,
      samplePages: [
        "MINESEC / OFFICE DU BACCALAURÉAT — Session 2024\nSérie C — Épreuve de Mathématiques (Durée : 4h, Coef : 7)\n\nExercice 1 (Nombres complexes & Géométrie):\n1. Résoudre dans ℂ l'équation z² − 2(1 + √3)z + 4 + 2√3 = 0.\n2. Écrire les solutions sous forme trigonométrique et exponentielle.",
        "Problème (Étude de fonction et suites):\nSoit f(x) = (x − 1)·e^x définie sur ℝ.\na) Étudier les limites en −∞ et +∞.\nb) Dresser le tableau de variations complet et tracer la courbe (C).",
      ],
    },
    {
      id: "pap-gce-phys-2023",
      title: "GCE O-Level Physics Paper 2 (Structured)",
      subject: "Physics",
      examSystem: "GCE",
      examLevel: "O-Level",
      examYear: 2023,
      session: "June Official",
      language: "en",
      fileName: "gce-ol-physics-2023-p2.pdf",
      fileSizeLabel: "890 KB",
      downloadCount: 215,
      samplePages: [
        "GCE Ordinary Level — Physics Paper 2 (2023)\n1. (a) Define acceleration and state its SI unit.\n(b) A car accelerates uniformly from rest to 24 m/s in 8 s. Calculate the acceleration and distance covered.",
        "2. Draw a labelled circuit diagram showing two 6 Ω resistors in parallel connected to a 12 V battery and an ammeter measuring total current.",
      ],
    },
    {
      id: "pap-bepc-fr-2024",
      title: "BEPC — Mathématiques & Raisonnement",
      subject: "Mathématiques",
      examSystem: "Francophone",
      examLevel: "BEPC",
      examYear: 2024,
      session: "Session Juin",
      language: "fr",
      fileName: "bepc-maths-2024.pdf",
      fileSizeLabel: "640 KB",
      downloadCount: 74,
      samplePages: [
        "BEPC Session 2024 — Mathématiques (Durée : 2h)\nPartie A : Activités Numériques\n1. Calculer A = (3/4 − 1/2) ÷ 5/8 sous forme de fraction irréductible.\n2. Factoriser P(x) = (2x − 3)² − 16.",
      ],
    },
  ];
}

export function createSeedDocuments(): ContributedDocument[] {
  const now = Date.now();
  return [
    {
      id: "doc-seed-1",
      title: "Differential Equations Summary Sheet",
      subject: "Mathematics",
      examSystem: "GCE",
      examLevel: "A-Level",
      description:
        "First-order separable and linear integrating factor differential equations with worked boundary value examples.",
      contentText:
        "Differential equations relate a function to its derivatives. For separable dy/dx = g(x)h(y), integrate (1/h(y))dy = g(x)dx. For linear first-order dy/dx + P(x)y = Q(x), multiply by integrating factor I(x) = exp(integral P(x) dx).",
      fileName: "differential_equations_guide.txt",
      status: "approved",
      creditsAwarded: 5,
      createdAtMillis: now - 3 * 86_400_000,
    },
    {
      id: "doc-seed-2",
      title: "Integration by Parts & Trigonometric Substitutions",
      subject: "Mathematics",
      examSystem: "GCE",
      examLevel: "A-Level",
      description: "LIATE priority rule and standard reduction steps for GCE & Baccalauréat calculus.",
      contentText:
        "Integration by parts follows integral(u dv) = u*v - integral(v du). Choose u via LIATE: Logarithmic, Inverse trig, Algebraic, Trigonometric, Exponential.",
      fileName: "integration_by_parts_notes.txt",
      status: "approved",
      creditsAwarded: 5,
      createdAtMillis: now - 86_400_000,
    },
  ];
}

export function createSeedGroups(): StudyGroup[] {
  const now = Date.now();
  return [
    {
      id: "grp-stem-al",
      name: "GCE A-Level Maths & Physics",
      subject: "Mathematics",
      examLevel: "GCE A-Level",
      memberCount: 28,
      isMember: true,
      messages: [
        {
          id: "gm-1",
          senderName: "Nadine K.",
          content: "Has anyone solved Question 3 on integration by parts from the 2024 Paper 1?",
          isMe: false,
          sentAtMillis: now - 3_600_000,
        },
        {
          id: "gm-2",
          senderName: "Samuel T.",
          content: "Yes! Set u = x and dv = cos(x)dx, then evaluate from 0 to pi/2 to get pi/2 - 1.",
          isMe: false,
          sentAtMillis: now - 1_800_000,
        },
      ],
    },
    {
      id: "grp-bac-c",
      name: "Terminale C — Prépa Bac",
      subject: "Mathématiques",
      examLevel: "Baccalauréat",
      memberCount: 19,
      isMember: false,
      messages: [
        {
          id: "gm-3",
          senderName: "Amina B.",
          content: "Révision sur les nombres complexes et suites ce soir à 19h !",
          isMe: false,
          sentAtMillis: now - 7_200_000,
        },
      ],
    },
  ];
}

export function createSeedSubscriptionPlans(): SubscriptionPlan[] {
  return [
    {
      id: "plan-free",
      code: "free",
      name: "Free Explorer",
      description: "Core study planner, flashcards, and daily AI tutor questions.",
      tier: "free",
      amountMinor: 0,
      currency: "XAF",
      billingCycle: "month",
      features: [
        "Daily AI Tutor chat & calculator",
        "SM-2 flashcard decks",
        "Past papers access via credits",
      ],
    },
    {
      id: "plan-pro-monthly",
      code: "pro_monthly",
      name: "MINDORA Pro Monthly",
      description: "Unlimited AI Tutor, vision exercise solver, mock exams, and unlimited past papers.",
      tier: "pro",
      amountMinor: 2500,
      currency: "XAF",
      billingCycle: "month",
      features: [
        "Unlimited AI Tutor & photo exercise analysis",
        "Unlimited timed mock exams",
        "Unlimited past paper downloads",
        "Priority support",
      ],
    },
    {
      id: "plan-pro-yearly",
      code: "pro_yearly",
      name: "MINDORA Pro Annual",
      description: "Full exam-season coverage with 35% annual savings.",
      tier: "pro",
      amountMinor: 19500,
      currency: "XAF",
      billingCycle: "year",
      features: [
        "All Pro features for 12 months",
        "Full analytics & readiness diagnostics",
        "Offline study sync",
      ],
    },
  ];
}

export function createSeedNotifications(): AppNotification[] {
  return [
    {
      id: "notif-1",
      type: "session_reminder",
      title: "Today's study session is ready",
      body: "Differentiation & Chain Rule (35 min) is queued on your home dashboard.",
      isRead: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "notif-2",
      type: "credit_award",
      title: "Contribution credits earned",
      body: "Your Differential Equations Summary Sheet earned +5 download credits.",
      isRead: true,
      createdAt: new Date(Date.now() - 86_400_000).toISOString(),
    },
  ];
}

export function createSeedTopicMasteries(): TopicMasteryItem[] {
  return [
    {
      subject: "Mathematics",
      topic: "Differentiation",
      mastery: 0.78,
      questionsSeen: 18,
      questionsCorrect: 14,
      minutesStudied: 65,
    },
    {
      subject: "Mathematics",
      topic: "Integration",
      mastery: 0.44,
      questionsSeen: 9,
      questionsCorrect: 4,
      minutesStudied: 35,
    },
    {
      subject: "Physics",
      topic: "Electricity & Circuits",
      mastery: 0.56,
      questionsSeen: 12,
      questionsCorrect: 7,
      minutesStudied: 40,
    },
    {
      subject: "Computer Science",
      topic: "Data Structures & Algorithms",
      mastery: 0.85,
      questionsSeen: 14,
      questionsCorrect: 12,
      minutesStudied: 50,
    },
  ];
}

export function createSeedHeatmap(): HeatmapDay[] {
  const days: HeatmapDay[] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86_400_000);
    const iso = d.toISOString().slice(0, 10);
    const active = i % 3 === 0 || i <= 3;
    const minutes = active ? 25 + ((i * 11) % 40) : 0;
    const level = minutes === 0 ? 0 : minutes < 30 ? 1 : minutes < 45 ? 2 : minutes < 55 ? 3 : 4;
    days.push({
      date: iso,
      minutes,
      sessions: active ? 1 : 0,
      flashcards: active ? 5 + (i % 6) : 0,
      exams: i % 7 === 0 ? 1 : 0,
      activityLevel: level,
    });
  }
  return days;
}
