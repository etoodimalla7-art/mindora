import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Wrench,
} from "lucide-react";
import { AppBadge, AppSurface, MindoraBrandLogo } from "../components/MindoraComponents";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";
import type { AppLanguage } from "../types/mindora";

export const MaintenanceScreen: React.FC = () => {
  const { state, checkMaintenance } = useMindora();
  const isFr = state.language === "fr";
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <AppSurface className="max-w-md w-full p-8 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <Wrench className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {isFr ? "Maintenance programmée" : "Scheduled Maintenance"}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {state.maintenance.message ||
              (isFr
                ? "Nous améliorons MINDORA. Reviens dans quelques instants."
                : "We are upgrading MINDORA. Please check back shortly.")}
          </p>
          {state.maintenance.eta && (
            <p className="text-xs text-slate-500 dark:text-slate-400">ETA: {state.maintenance.eta}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => void checkMaintenance()}
          className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition"
        >
          <RefreshCw className="w-4 h-4" />
          <span>{isFr ? "Réessayer" : "Check again"}</span>
        </button>
      </AppSurface>
    </div>
  );
};

export const WelcomeScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
}> = ({ onNavigate }) => {
  const { state, setLanguage } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const [slideIdx, setSlideIdx] = useState(0);

  const slides = isFr
    ? [
        {
          icon: <Sparkles className="w-7 h-7" />,
          badge: "Tuteur IA bilingue",
          title: "Ton tuteur d'examen 24/7",
          desc: "Pose tes questions, envoie une photo d'exercice et obtiens des explications étape par étape alignées sur ton programme.",
        },
        {
          icon: <Calendar className="w-7 h-7" />,
          badge: "Planning adaptatif",
          title: "Planifie jusqu'au jour J",
          desc: "Découpe ton programme en sessions quotidiennes gérables et suis ta préparation en temps réel.",
        },
        {
          icon: <Target className="w-7 h-7" />,
          badge: "Répétition espacée SM-2",
          title: "Examens blancs & Flashcards",
          desc: "Entraîne-toi avec des épreuves chronométrées, des annales et des cartes mémoire SM-2 qui ciblent tes lacunes.",
        },
      ]
    : [
        {
          icon: <Sparkles className="w-7 h-7" />,
          badge: "Bilingual AI Tutor",
          title: "Your 24/7 Exam Study Tutor",
          desc: "Ask any question, upload an exercise photo, and get step-by-step explanations tailored to your syllabus.",
        },
        {
          icon: <Calendar className="w-7 h-7" />,
          badge: "Adaptive Roadmap",
          title: "Stay Ready for Exam Day",
          desc: "Break your syllabus into focused daily study sessions with live countdowns and readiness scoring.",
        },
        {
          icon: <Target className="w-7 h-7" />,
          badge: "SM-2 Spaced Repetition",
          title: "Mock Exams & Smart Flashcards",
          desc: "Practice under real exam timers, review past papers, and lock in key formulas with SM-2 flashcards.",
        },
      ];

  const active = slides[slideIdx];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between">
        <MindoraBrandLogo size={36} withWordmark />
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
          {(["en", "fr"] as AppLanguage[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`px-3 py-1 rounded-lg text-xs font-bold uppercase transition ${
                state.language === lang
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-xl w-full mx-auto my-8 space-y-6">
        <div className="text-center space-y-2">
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">{s.tagline}</p>
        </div>

        <AppSurface className="p-7 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              {active.icon}
            </div>
            <AppBadge label={active.badge} tone="primary" />
          </div>

          <div className="space-y-2 min-h-[110px]">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{active.title}</h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {active.desc}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIdx
                      ? "w-7 bg-indigo-600 dark:bg-indigo-400"
                      : "w-2 bg-slate-300 dark:bg-slate-700"
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </AppSurface>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: "register" })}
            className="w-full py-3.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99]"
          >
            <span>{s.getStarted}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: "login" })}
            className="w-full py-3 px-5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 font-semibold text-sm transition"
          >
            {s.haveAccount}
          </button>
        </div>
      </main>

      <footer className="max-w-3xl w-full mx-auto text-center text-xs text-slate-500 dark:text-slate-400">
        GCE O/A-Level · Baccalauréat · BEPC · Probatoire · WAEC
      </footer>
    </div>
  );
};

export const LoginScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
}> = ({ onNavigate }) => {
  const { state, signIn } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const [email, setEmail] = useState("student@mindora.dev");
  const [password, setPassword] = useState("mindora123");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Sign in failed");
      return;
    }
    onNavigate({ name: "home" });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate({ name: "welcome" })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{s.back}</span>
          </button>
          <MindoraBrandLogo size={30} withWordmark />
        </div>

        <AppSurface className="p-6 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{s.signIn}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isFr ? "Accède à ton planning, tes annales et ton tuteur IA." : "Resume your study plan, past papers, and AI tutor."}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{s.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@mindora.dev"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{s.password}</label>
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm transition"
            >
              {submitting ? (isFr ? "Connexion..." : "Signing in...") : s.signIn}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            {isFr ? "Pas encore de compte ?" : "New to MINDORA?"}{" "}
            <button
              type="button"
              onClick={() => onNavigate({ name: "register" })}
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              {s.signUp}
            </button>
          </p>
        </AppSurface>
      </div>
    </div>
  );
};

export const RegisterScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
}> = ({ onNavigate }) => {
  const { state, register } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError(isFr ? "Entre ton nom complet." : "Please enter your full name.");
      return;
    }
    if (password.length < 8) {
      setError(isFr ? "Mot de passe : 8 caractères minimum." : "Password must be at least 8 characters.");
      return;
    }
    setSubmitting(true);
    const res = await register(fullName, email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Registration failed");
      return;
    }
    onNavigate({ name: "verify-otp", email: email.trim() });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center p-4 sm:p-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate({ name: "welcome" })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{s.back}</span>
          </button>
          <MindoraBrandLogo size={30} withWordmark />
        </div>

        <AppSurface className="p-6 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{s.signUp}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {isFr ? "Configure ton profil académique en 1 minute." : "Personalize your exam roadmap in under a minute."}
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{s.fullName}</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Amina Ndiaye"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{s.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="amina@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">{s.password}</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold text-sm transition"
            >
              {submitting ? (isFr ? "Création..." : "Creating account...") : s.signUp}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 dark:text-slate-400">
            {s.haveAccount}{" "}
            <button
              type="button"
              onClick={() => onNavigate({ name: "login" })}
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              {s.signIn}
            </button>
          </p>
        </AppSurface>
      </div>
    </div>
  );
};

export const VerifyOtpScreen: React.FC<{
  emailProp?: string;
  onNavigate: (route: AppRoute) => void;
}> = ({ emailProp, onNavigate }) => {
  const { state, verifyOtp, resendOtp } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const targetEmail = emailProp || state.pendingOtpEmail || state.profile.email;
  const [code, setCode] = useState("123456");
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await verifyOtp(targetEmail, code);
    if (!res.ok) {
      setError(res.error ?? "Invalid code");
      return;
    }
    onNavigate(state.profile.onboardingCompleted ? { name: "home" } : { name: "onboarding" });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center p-4 sm:p-6">
      <AppSurface className="max-w-md w-full mx-auto p-7 space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">{s.verifyEmail}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {s.verifyOtpHint} <span className="font-semibold text-slate-700 dark:text-slate-200">{targetEmail}</span>
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-4">
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="123456"
            className="w-full text-center tracking-[0.45em] font-mono text-2xl font-bold py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition"
          >
            {s.verifyEmail}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => void resendOtp(targetEmail)}
            className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            {s.resendCode}
          </button>
          <button
            type="button"
            onClick={() =>
              onNavigate(state.profile.onboardingCompleted ? { name: "home" } : { name: "onboarding" })
            }
            className="text-slate-500 hover:text-slate-700 dark:text-slate-400"
          >
            {isFr ? "Vérifier plus tard" : "Verify later"}
          </button>
        </div>
      </AppSurface>
    </div>
  );
};

const COUNTRIES = [
  { code: "CM", name: "Cameroon" },
  { code: "FR", name: "France" },
  { code: "SN", name: "Senegal" },
  { code: "CI", name: "Côte d'Ivoire" },
  { code: "NG", name: "Nigeria" },
  { code: "GB", name: "United Kingdom" },
];

const SYSTEMS = ["Anglophone", "Francophone", "International / IB"];
const LEVELS_BY_SYSTEM: Record<string, string[]> = {
  Anglophone: ["GCE Ordinary Level", "GCE Advanced Level", "WAEC / WASSCE"],
  Francophone: ["BEPC / Troisième", "Probatoire", "Baccalauréat (Terminale)"],
  "International / IB": ["IGCSE", "IB Diploma", "AP / SAT"],
};
const PROGRAMS = ["Science", "Arts & Humanities", "Commercial / Economics", "Technical"];
const ALL_SUBJECTS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Economics",
  "English",
  "French",
  "Mathématiques",
];
const GOALS = [
  { id: "pass_exam", en: "Ace final exams with top grades", fr: "Réussir l'examen avec mention" },
  { id: "build_habits", en: "Build a consistent daily habit", fr: "Créer une routine d'étude régulière" },
  { id: "weak_topics", en: "Fix weak chapters fast", fr: "Combler mes lacunes rapidement" },
];
const STUDY_WINDOWS = [
  { id: "morning", en: "Early morning (6am–9am)", fr: "Tôt le matin (6h–9h)" },
  { id: "afternoon", en: "After school (3pm–6pm)", fr: "Après les cours (15h–18h)" },
  { id: "evening", en: "Evening focus (7pm–10pm)", fr: "Soirée (19h–22h)" },
  { id: "weekend", en: "Weekend deep blocks", fr: "Week-end intensif" },
];
const EXPLANATION_STYLES = [
  { id: "standard", en: "Balanced step-by-step", fr: "Équilibré étape par étape" },
  { id: "socratic", en: "Socratic (guide me with questions)", fr: "Socratique (me guider par questions)" },
  { id: "detailed", en: "Detailed with worked examples", fr: "Détaillé avec exemples résolus" },
  { id: "concise", en: "Concise exam-sheet summary", fr: "Synthétique façon fiche" },
];

export const OnboardingWizardScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onCelebrate: () => void;
}> = ({ onNavigate, onCelebrate }) => {
  const { state, saveEducationProfile } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const [step, setStep] = useState(1);
  const totalSteps = 10;

  const [draft, setDraft] = useState(state.profile);

  const toggleSubject = (subj: string) => {
    setDraft((prev) => {
      const exists = prev.subjects.includes(subj);
      const next = exists ? prev.subjects.filter((x) => x !== subj) : [...prev.subjects, subj];
      return { ...prev, subjects: next.length > 0 ? next : [subj] };
    });
  };

  const toggleWindow = (win: string) => {
    setDraft((prev) => {
      const exists = prev.studyWindows.includes(win);
      const next = exists ? prev.studyWindows.filter((x) => x !== win) : [...prev.studyWindows, win];
      return { ...prev, studyWindows: next.length > 0 ? next : [win] };
    });
  };

  const finishWizard = async () => {
    await saveEducationProfile({ ...draft, onboardingCompleted: true });
    onCelebrate();
    onNavigate({ name: "home" });
  };

  const levels = LEVELS_BY_SYSTEM[draft.educationSystem] ?? LEVELS_BY_SYSTEM.Anglophone;
  const targetDateStr = new Date(draft.targetExamDateMillis).toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-8 flex flex-col justify-center">
      <div className="max-w-xl w-full mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <MindoraBrandLogo size={30} withWordmark />
          <button
            type="button"
            onClick={() => void finishWizard()}
            className="text-sm font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400"
          >
            {s.skip}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>
              {isFr ? `Étape ${step} sur ${totalSteps}` : `Step ${step} of ${totalSteps}`}
            </span>
            <span className="tabular-nums">{Math.round((step / totalSteps) * 100)}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-300"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        <AppSurface className="p-6 sm:p-7 space-y-5">
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold text-sm">
                <Globe className="w-4 h-4" />
                <span>{isFr ? "Pays" : "Country"}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Dans quel pays passes-tu tes examens ?" : "Where are you taking your exams?"}
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                {COUNTRIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, countryCode: c.code }))}
                    className={`p-3 rounded-xl border text-left text-sm font-medium transition ${
                      draft.countryCode === c.code
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Système éducatif" : "Education System"}
              </h2>
              <div className="space-y-2.5">
                {SYSTEMS.map((sys) => (
                  <button
                    key={sys}
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        educationSystem: sys,
                        level: (LEVELS_BY_SYSTEM[sys] ?? [d.level])[0],
                      }))
                    }
                    className={`w-full p-3.5 rounded-xl border text-left text-sm font-semibold flex items-center justify-between transition ${
                      draft.educationSystem === sys
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <span>{sys}</span>
                    {draft.educationSystem === sys && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Niveau d'examen" : "Exam Level"}
              </h2>
              <div className="space-y-2.5">
                {levels.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, level: lvl }))}
                    className={`w-full p-3.5 rounded-xl border text-left text-sm font-semibold flex items-center justify-between transition ${
                      draft.level === lvl
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <span>{lvl}</span>
                    {draft.level === lvl && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Filière / Série" : "Academic Stream"}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PROGRAMS.map((prog) => (
                  <button
                    key={prog}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, program: prog }))}
                    className={`p-3.5 rounded-xl border text-left text-sm font-semibold transition ${
                      draft.program === prog
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {prog}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Matières prioritaires" : "Focus Subjects"}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isFr ? "Sélectionne au moins une matière." : "Select one or more subjects."}
              </p>
              <div className="flex flex-wrap gap-2">
                {ALL_SUBJECTS.map((subj) => {
                  const selected = draft.subjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleSubject(subj)}
                      className={`px-3.5 py-2 rounded-xl border text-sm font-medium transition ${
                        selected
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Objectif principal" : "Primary Goal"}
              </h2>
              <div className="space-y-2.5">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, goal: g.id }))}
                    className={`w-full p-3.5 rounded-xl border text-left text-sm font-semibold transition ${
                      draft.goal === g.id
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {isFr ? g.fr : g.en}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Date cible de l'examen" : "Target Exam Date"}
              </h2>
              <input
                type="date"
                value={targetDateStr}
                onChange={(e) => {
                  const ms = new Date(e.target.value).getTime();
                  if (!Number.isNaN(ms)) {
                    setDraft((d) => ({ ...d, targetExamDateMillis: ms }));
                  }
                }}
                className="w-full px-3.5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm"
              />
            </div>
          )}

          {step === 8 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Créneaux de révision préférés" : "Preferred Study Windows"}
              </h2>
              <div className="space-y-2.5">
                {STUDY_WINDOWS.map((w) => {
                  const selected = draft.studyWindows.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => toggleWindow(w.id)}
                      className={`w-full p-3.5 rounded-xl border text-left text-sm font-medium flex items-center justify-between transition ${
                        selected
                          ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                          : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      <span>{isFr ? w.fr : w.en}</span>
                      {selected && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 9 && (
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Style d'explication du Tuteur IA" : "AI Tutor Explanation Style"}
              </h2>
              <div className="space-y-2.5">
                {EXPLANATION_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setDraft((d) => ({ ...d, explanationStyle: st.id }))}
                    className={`w-full p-3.5 rounded-xl border text-left text-sm font-semibold transition ${
                      draft.explanationStyle === st.id
                        ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {isFr ? st.fr : st.en}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 10 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 text-sm font-semibold">
                <BookOpen className="w-4 h-4" />
                <span>{isFr ? "Résumé du profil" : "Profile Summary"}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {isFr ? "Tout est prêt !" : "You're ready to start!"}
              </h2>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-sm">
                <p>
                  <span className="text-slate-500">{isFr ? "Système : " : "System: "}</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {draft.educationSystem} · {draft.level}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">{isFr ? "Matières : " : "Subjects: "}</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {draft.subjects.join(", ")}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">{isFr ? "Style IA : " : "AI style: "}</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{draft.explanationStyle}</span>
                </p>
              </div>
              <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.allowNotifications}
                  onChange={(e) => setDraft((d) => ({ ...d, allowNotifications: e.target.checked }))}
                  className="w-4 h-4 accent-indigo-600"
                />
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  {isFr ? "Recevoir les rappels de révision quotidiens" : "Enable daily study & exam countdown reminders"}
                </span>
              </label>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((prev) => Math.max(1, prev - 1))}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 disabled:opacity-40"
            >
              {s.back}
            </button>
            {step < totalSteps ? (
              <button
                type="button"
                onClick={() => setStep((prev) => Math.min(totalSteps, prev + 1))}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
              >
                {s.next}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void finishWizard()}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
              >
                {s.done}
              </button>
            )}
          </div>
        </AppSurface>
      </div>
    </div>
  );
};
