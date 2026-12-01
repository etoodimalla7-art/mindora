import type { AppLanguage } from "../types/mindora";

export interface MindoraStrings {
  appName: string;
  tagline: string;
  tabHome: string;
  tabAiTutor: string;
  tabPlanner: string;
  tabLearn: string;
  tabProfile: string;
  getStarted: string;
  haveAccount: string;
  skip: string;
  next: string;
  back: string;
  done: string;
  signIn: string;
  signUp: string;
  email: string;
  password: string;
  fullName: string;
  verifyEmail: string;
  verifyOtpHint: string;
  resendCode: string;
  todayFocus: string;
  startSession: string;
  examCountdown: string;
  readinessScore: string;
  weakTopics: string;
  recentActivity: string;
  streakDaysLabel: (n: number) => string;
  creditsLabel: (n: number) => string;
  askAnything: string;
  newChat: string;
  chatHistory: string;
  send: string;
  attach: string;
  voiceInput: string;
  listen: string;
  stopListening: string;
  report: string;
  studyPlans: string;
  createPlan: string;
  dailyMinutes: string;
  markCompleted: string;
  pause: string;
  resume: string;
  pastPapers: string;
  flashcards: string;
  mockExams: string;
  studyMaterials: string;
  studyGroups: string;
  progressAnalytics: string;
  subscriptions: string;
  notifications: string;
  support: string;
  settings: string;
  signOut: string;
  theme: string;
  language: string;
  offlineBanner: string;
  cancel: string;
  confirm: string;
  save: string;
  deleteLabel: string;
}

const EN: MindoraStrings = {
  appName: "MINDORA",
  tagline: "Smart exam preparation for secondary & high school students.",
  tabHome: "Home",
  tabAiTutor: "AI Tutor",
  tabPlanner: "Planner",
  tabLearn: "Learn",
  tabProfile: "Profile",
  getStarted: "Get Started",
  haveAccount: "I already have an account",
  skip: "Skip",
  next: "Next",
  back: "Back",
  done: "Done",
  signIn: "Sign In",
  signUp: "Create Account",
  email: "Email",
  password: "Password",
  fullName: "Full Name",
  verifyEmail: "Verify Email",
  verifyOtpHint: "Enter the 6-digit verification code sent to your email.",
  resendCode: "Resend code",
  todayFocus: "Today's Focus",
  startSession: "Start session",
  examCountdown: "Exam Countdown",
  readinessScore: "Exam Readiness",
  weakTopics: "Weak Topics to Review",
  recentActivity: "Recent Activity",
  streakDaysLabel: (n) => `${n}d streak`,
  creditsLabel: (n) => `${n} credits`,
  askAnything: "Ask a concept, paste an exercise, or calculate...",
  newChat: "New chat",
  chatHistory: "History",
  send: "Send",
  attach: "Attach",
  voiceInput: "Voice input",
  listen: "Listen",
  stopListening: "Stop",
  report: "Report",
  studyPlans: "Study Planner",
  createPlan: "Create Plan",
  dailyMinutes: "Daily minutes",
  markCompleted: "Mark completed",
  pause: "Pause",
  resume: "Resume",
  pastPapers: "Past Papers",
  flashcards: "Flashcards",
  mockExams: "Mock Exams",
  studyMaterials: "Study Materials",
  studyGroups: "Study Groups",
  progressAnalytics: "Progress & Readiness",
  subscriptions: "Subscriptions",
  notifications: "Notifications",
  support: "Help & Support",
  settings: "Settings",
  signOut: "Sign Out",
  theme: "Appearance",
  language: "Language",
  offlineBanner: "Offline mode — using local cached study workspace",
  cancel: "Cancel",
  confirm: "Confirm",
  save: "Save",
  deleteLabel: "Delete",
};

const FR: MindoraStrings = {
  appName: "MINDORA",
  tagline: "Préparation intelligente aux examens pour collégiens et lycéens.",
  tabHome: "Accueil",
  tabAiTutor: "Tuteur IA",
  tabPlanner: "Planning",
  tabLearn: "Apprendre",
  tabProfile: "Profil",
  getStarted: "Commencer",
  haveAccount: "J'ai déjà un compte",
  skip: "Passer",
  next: "Suivant",
  back: "Retour",
  done: "Terminer",
  signIn: "Se connecter",
  signUp: "Créer un compte",
  email: "E-mail",
  password: "Mot de passe",
  fullName: "Nom complet",
  verifyEmail: "Vérifier l'e-mail",
  verifyOtpHint: "Saisis le code à 6 chiffres envoyé à ton adresse e-mail.",
  resendCode: "Renvoyer le code",
  todayFocus: "Objectif du jour",
  startSession: "Démarrer la session",
  examCountdown: "Compte à rebours",
  readinessScore: "Préparation à l'examen",
  weakTopics: "Notions à renforcer",
  recentActivity: "Activité récente",
  streakDaysLabel: (n) => `Série ${n}j`,
  creditsLabel: (n) => `${n} crédits`,
  askAnything: "Pose une question, colle un exercice ou calcule...",
  newChat: "Nouveau chat",
  chatHistory: "Historique",
  send: "Envoyer",
  attach: "Joindre",
  voiceInput: "Dictée vocale",
  listen: "Écouter",
  stopListening: "Arrêter",
  report: "Signaler",
  studyPlans: "Planificateur d'étude",
  createPlan: "Créer un plan",
  dailyMinutes: "Minutes / jour",
  markCompleted: "Marquer terminé",
  pause: "Pause",
  resume: "Reprendre",
  pastPapers: "Annales",
  flashcards: "Cartes mémoire",
  mockExams: "Examens blancs",
  studyMaterials: "Fiches & Cours",
  studyGroups: "Groupes d'étude",
  progressAnalytics: "Progression & Préparation",
  subscriptions: "Abonnements",
  notifications: "Notifications",
  support: "Aide & Support",
  settings: "Paramètres",
  signOut: "Se déconnecter",
  theme: "Apparence",
  language: "Langue",
  offlineBanner: "Mode hors ligne — espace de révision local actif",
  cancel: "Annuler",
  confirm: "Confirmer",
  save: "Enregistrer",
  deleteLabel: "Supprimer",
};

export function useStrings(lang: AppLanguage): MindoraStrings {
  return lang === "fr" ? FR : EN;
}
