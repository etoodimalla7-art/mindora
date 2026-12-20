import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  Loader2,
  Lock,
  MailCheck,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  WifiOff,
  Wrench,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, OnboardingStep } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { MindoraLogo } from "../components/MindoraComponents";
import { DatePickerSheet } from "../components/PlannerCalendarWidgets";
import { PasswordStrengthMeter } from "../components/PasswordStrengthMeter";
import { getPasswordPolicyError } from "../utils/passwordPolicy";
import { triggerHaptic } from "../utils/feedback";
import { trackEvent } from "../utils/analytics";
import { isCapacitorNative } from "../utils/apiBase";

export const WelcomeScreen: React.FC = () => {
  const { state, setLanguage, completeWelcomeOnboarding, enterOfflineMode } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isNative = isCapacitorNative();
  const [slideIdx, setSlideIdx] = useState(0);

  const slides = isFr
    ? [
        {
          icon: Sparkles,
          title: "Bienvenue sur MINDORA",
          desc: "Votre compagnon IA d'étude conçu pour réussir BEPC, Probatoire, Baccalauréat, GCE & concours.",
          badge: "Propulsé par l'IA",
        },
        {
          icon: Calendar,
          title: "Planning adaptatif intelligent",
          desc: "Transformez vos matières et votre date d'examen en séances quotidiennes réalistes et mesurables.",
          badge: "Organisation",
        },
        {
          icon: BookOpen,
          title: "Fiches SM-2 & Examens Blancs",
          desc: "Mémorisez durablement avec la répétition espacée et entraînez-vous en conditions réelles d'examen.",
          badge: "Mode Hors-Ligne",
        },
        {
          icon: MailCheck,
          title: "Annales PDF disponibles partout",
          desc: "Téléchargez vos anciens sujets sur votre appareil et révisez même sans connexion internet.",
          badge: "Prêt pour réussir",
        },
      ]
    : [
        {
          icon: Sparkles,
          title: "Welcome to MINDORA",
          desc: "Your AI study companion built to ace GCE, Baccalaureate, WAEC, and university exams.",
          badge: "AI-Powered",
        },
        {
          icon: Calendar,
          title: "Adaptive Study Roadmaps",
          desc: "Turn your target exam date and core subjects into daily focused revision sessions.",
          badge: "Planner",
        },
        {
          icon: BookOpen,
          title: "SM-2 Flashcards & Mock Exams",
          desc: "Retain high-yield concepts with spaced repetition and timed realistic practice exams.",
          badge: "Offline-First",
        },
        {
          icon: MailCheck,
          title: "Offline Past Papers Archive",
          desc: "Download past papers locally onto your device and revise seamlessly anywhere, even offline.",
          badge: "Ready to Excel",
        },
      ];

  const activeSlide = slides[slideIdx];
  const SlideIcon = activeSlide.icon;
  const isLastSlide = slideIdx === slides.length - 1;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] dark:bg-[#0A0E1A]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4 sm:px-6 sm:py-5">
        <MindoraLogo size="md" />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => completeWelcomeOnboarding("/login")}
            className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1E2433]"
          >
            {isFr ? "Passer" : "Skip"}
          </button>
          <button
            type="button"
            onClick={() =>
              setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN)
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-slate-200 dark:hover:bg-[#1E2433]"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{state.language === AppLanguage.EN ? "FR" : "EN"}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-8 px-5 py-6 lg:flex-row lg:items-center lg:gap-14">
        <div className="flex-1 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:bg-[#1E2433] dark:text-[#818CF8]">
            <SlideIcon className="h-3.5 w-3.5" />
            <span>{activeSlide.badge}</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={slideIdx}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="space-y-4"
            >
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                {activeSlide.title}
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
                {activeSlide.desc}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-slate-300"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIdx
                      ? "w-7 bg-indigo-600 dark:bg-[#818CF8]"
                      : "w-2 bg-slate-300 dark:bg-slate-700"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-slate-300"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {!isLastSlide ? (
              <button
                type="button"
                onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <span>{isFr ? "Suivant" : "Next"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => completeWelcomeOnboarding("/register")}
                className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <span>{s.welcome.ctaStart}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => completeWelcomeOnboarding("/login")}
              className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-slate-100 dark:hover:bg-[#1E2433]"
            >
              {s.welcome.ctaLogin}
            </button>
            {isNative && (
              <button
                type="button"
                onClick={() => {
                  completeWelcomeOnboarding("/home").then(() => enterOfflineMode());
                }}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
              >
                {isFr ? "Explorer hors-ligne" : "Explore offline"}
              </button>
            )}
          </div>
        </div>

        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-[#2D3748] dark:bg-[#131824]">
          <div className="border-b border-slate-100 pb-4 dark:border-[#2D3748]">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
              MINESEC · MINESUP · International
            </p>
            <p className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
              {isFr
                ? "Votre espace personnel de réussite"
                : "Your personal exam mastery workspace"}
            </p>
          </div>

          <div className="mt-5 space-y-3">
            {slides.slice(1).map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.title}
                  className="flex items-start gap-3 rounded-2xl bg-slate-50 p-3.5 dark:bg-[#1E2433]/80"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {row.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#94A3B8]">{row.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};

export const LoginScreen: React.FC = () => {
  const {
    state,
    currentPath,
    navigate,
    login,
    requestPasswordReset,
    confirmPasswordReset,
    setLanguage,
    isOffline,
    backendOffline,
    isWakingBackend,
    retryBackendConnection,
    enterOfflineMode,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isAdminRoute = currentPath.split("?")[0].startsWith("/admin");
  const showOfflineBanner = isOffline || backendOffline;
  const serverUnreachable = isOffline || (backendOffline && !isWakingBackend);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [needsTotp, setNeedsTotp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);

  const [resetMode, setResetMode] = useState<"closed" | "request" | "confirm">("closed");
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPass, setResetNewPass] = useState("");
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const formatCountdown = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || lockoutSeconds > 0) return;
    setErrorMsg(null);
    setSubmitting(true);
    const res = await login(email, password, needsTotp ? totpCode : undefined);
    setSubmitting(false);
    if (res.needsTotp) {
      setNeedsTotp(true);
    }
    if (typeof res.retryAfterSeconds === "number" && res.retryAfterSeconds > 0) {
      setLockoutSeconds(res.retryAfterSeconds);
      setAttemptsRemaining(0);
    } else if (typeof res.attemptsRemaining === "number") {
      setAttemptsRemaining(res.attemptsRemaining);
    } else if (res.ok) {
      setLockoutSeconds(0);
      setAttemptsRemaining(null);
    }
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetBusy || !resetEmail.trim()) return;
    setResetError(null);
    setResetBusy(true);
    const res = await requestPasswordReset(resetEmail);
    setResetBusy(false);
    if (res.ok) {
      setResetMode("confirm");
    } else if (res.error) {
      setResetError(res.error);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetBusy) return;
    const policyErr = getPasswordPolicyError(resetNewPass, state.language);
    if (policyErr) {
      setResetError(policyErr);
      return;
    }
    setResetError(null);
    setResetBusy(true);
    const res = await confirmPasswordReset(resetEmail, resetCode, resetNewPass);
    setResetBusy(false);
    if (res.ok) {
      setEmail(resetEmail.trim());
      setPassword("");
      setResetMode("closed");
      setResetCode("");
      setResetNewPass("");
      setLockoutSeconds(0);
      setAttemptsRemaining(null);
    } else if (res.error) {
      setResetError(res.error);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-14 dark:bg-[#0A0E1A]">
      {/* Discreet Top Status Snackbar for Render Cold Start / Offline */}
      {(isWakingBackend || showOfflineBanner) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-[#2D3748] dark:bg-[#131824]/95"
        >
          <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              {isWakingBackend ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-600 dark:text-[#818CF8]" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              )}
              <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                {isWakingBackend
                  ? isFr
                    ? "Réveil du serveur..."
                    : "Waking server..."
                  : isFr
                    ? "Serveur hors-ligne"
                    : "Offline mode active"}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {!isWakingBackend && (
                <button
                  type="button"
                  onClick={() => retryBackendConnection()}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-slate-200"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{isFr ? "Réessayer" : "Retry"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={enterOfflineMode}
                className="min-h-[32px] rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isFr ? "Hors-ligne" : "Offline"}
              </button>
            </div>
          </div>
          {isWakingBackend && (
            <div className="h-0.5 w-full overflow-hidden bg-indigo-100 dark:bg-indigo-950">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-indigo-600 dark:bg-[#818CF8]" />
            </div>
          )}
        </div>
      )}

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 dark:border-[#2D3748] dark:bg-[#131824]">
        <div className="mb-6 flex items-center justify-between">
          <button type="button" onClick={() => navigate(isCapacitorNative() ? "/login" : "/welcome")}>
            <MindoraLogo size="sm" />
          </button>
          <button
            type="button"
            onClick={() =>
              setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN)
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-slate-200"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{state.language}</span>
          </button>
        </div>

        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {isAdminRoute
            ? isFr
              ? "Connexion Console Admin"
              : "Admin Console Sign In"
            : s.auth.loginTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-[#94A3B8]">
          {isAdminRoute
            ? isFr
              ? "Connectez-vous avec un compte administrateur MINDORA."
              : "Sign in with a MINDORA administrator account."
            : s.auth.loginSub}
        </p>

        {lockoutSeconds > 0 && (
          <div
            role="alert"
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
          >
            <span className="flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0" />
              <span>
                {isFr
                  ? "Compte temporairement verrouillé après trop de tentatives."
                  : "Account temporarily locked after failed attempts."}
              </span>
            </span>
            <span className="shrink-0 font-mono text-sm font-bold tabular-nums">
              {formatCountdown(lockoutSeconds)}
            </span>
          </div>
        )}

        {errorMsg && lockoutSeconds === 0 && (
          <div
            role="alert"
            className="animate-shake mt-4 space-y-1 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            {attemptsRemaining !== null && attemptsRemaining > 0 && (
              <p className="pl-6 text-[11px] font-semibold opacity-90">
                {isFr
                  ? `${attemptsRemaining} tentative(s) restante(s) avant verrouillage temporaire (15 min).`
                  : `${attemptsRemaining} attempt(s) remaining before temporary 15-minute lockout.`}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {s.auth.email}
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {s.auth.password}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          {needsTotp && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                {isFr
                  ? "Code Authenticator 2FA (6 chiffres)"
                  : "2FA Authenticator Code (6 digits)"}
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                autoFocus
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="mt-1.5 min-h-[48px] w-full rounded-xl border border-indigo-400 bg-white px-3.5 py-2.5 font-mono text-base font-bold tracking-[0.35em] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-indigo-700 dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setResetEmail(email);
                setResetMode((m) => (m === "closed" ? "request" : "closed"));
              }}
              className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
            >
              {isFr ? "Mot de passe oublié ?" : "Forgot password?"}
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting || serverUnreachable || lockoutSeconds > 0}
            className="btn-interactive inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            {(submitting || isWakingBackend) && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {lockoutSeconds > 0
                ? isFr
                  ? `Réessayer dans ${formatCountdown(lockoutSeconds)}`
                  : `Retry in ${formatCountdown(lockoutSeconds)}`
                : isWakingBackend
                  ? isFr
                    ? "Connexion au serveur..."
                    : "Connecting to server..."
                  : s.auth.signIn}
            </span>
          </button>

          {serverUnreachable && (
            <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-center dark:bg-[#1E2433]/70">
              <p className="text-xs text-slate-600 dark:text-[#94A3B8]">
                {isFr
                  ? "Le serveur est momentanément injoignable. Révisez vos cours en mode hors-ligne ou réessayez."
                  : "Server currently unreachable. Access your local courses offline or retry."}
              </p>
              <button
                type="button"
                onClick={enterOfflineMode}
                className="btn-interactive inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-[#0A0E1A] dark:text-[#818CF8]"
              >
                {isFr ? "Continuer hors-ligne" : "Continue offline"}
              </button>
            </div>
          )}
        </form>

        {resetMode !== "closed" && (
          <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900/60 dark:bg-[#1E2433]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
                {isFr ? "Réinitialiser le mot de passe" : "Reset password"}
              </p>
              <button
                type="button"
                onClick={() => setResetMode("closed")}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-300"
              >
                {s.common.close}
              </button>
            </div>
            {resetError && (
              <p role="alert" className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {resetError}
              </p>
            )}
            {resetMode === "request" ? (
              <form onSubmit={handleRequestReset} className="mt-3 space-y-2.5">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
                <button
                  type="submit"
                  disabled={resetBusy}
                  className="btn-interactive inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {resetBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isFr ? "Envoyer le code OTP" : "Send reset OTP"}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="mt-3 space-y-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))}
                  placeholder={isFr ? "Code OTP à 6 chiffres" : "6-digit OTP code"}
                  className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold tracking-widest text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
                <div>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={resetNewPass}
                    onChange={(e) => setResetNewPass(e.target.value)}
                    placeholder={isFr ? "Nouveau mot de passe (min 8 car.)" : "New password (min 8 chars)"}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                  />
                  <PasswordStrengthMeter password={resetNewPass} isFr={isFr} />
                </div>
                <button
                  type="submit"
                  disabled={resetBusy || resetCode.length !== 6}
                  className="btn-interactive inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {resetBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{isFr ? "Valider le nouveau mot de passe" : "Confirm new password"}</span>
                </button>
              </form>
            )}
          </div>
        )}

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-[#94A3B8]">
          {s.auth.noAccount}{" "}
          <button
            type="button"
            onClick={() => navigate("/register")}
            className="font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
          >
            {s.auth.signUp}
          </button>
        </p>
      </div>
    </div>
  );
};

export const RegisterScreen: React.FC = () => {
  const {
    state,
    navigate,
    register,
    isOffline,
    backendOffline,
    isWakingBackend,
    retryBackendConnection,
    enterOfflineMode,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    trackEvent("signup_started", { language: state.language });
  }, [state.language]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    const policyErr = getPasswordPolicyError(password, state.language);
    if (policyErr) {
      setErrorMsg(policyErr);
      return;
    }
    setSubmitting(true);
    const res = await register(name, email, phone, password);
    setSubmitting(false);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const serverUnreachable = isOffline || (backendOffline && !isWakingBackend);

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-14 dark:bg-[#0A0E1A]">
      {(isWakingBackend || isOffline || backendOffline) && (
        <div
          role="status"
          className="fixed inset-x-0 top-0 z-40 border-b border-slate-200/80 bg-white/95 px-4 py-2 text-xs backdrop-blur-md dark:border-[#2D3748] dark:bg-[#131824]/95"
        >
          <div className="mx-auto flex max-w-md items-center justify-between gap-2">
            <span className="flex items-center gap-2 truncate font-semibold text-slate-700 dark:text-slate-200">
              {isWakingBackend ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span className="truncate">
                {isWakingBackend
                  ? isFr
                    ? "Réveil du serveur..."
                    : "Waking server..."
                  : isFr
                    ? "Serveur hors-ligne"
                    : "Offline mode active"}
              </span>
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {!isWakingBackend && (
                <button
                  type="button"
                  onClick={() => retryBackendConnection()}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-slate-200"
                >
                  {isFr ? "Réessayer" : "Retry"}
                </button>
              )}
              <button
                type="button"
                onClick={enterOfflineMode}
                className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white"
              >
                {isFr ? "Hors-ligne" : "Offline"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7 dark:border-[#2D3748] dark:bg-[#131824]">
        <button type="button" onClick={() => navigate(isCapacitorNative() ? "/login" : "/welcome")} className="mb-6">
          <MindoraLogo size="sm" />
        </button>

        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {s.auth.registerTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-[#94A3B8]">{s.auth.registerSub}</p>

        {serverUnreachable && (
          <p className="mt-3 text-xs font-medium text-amber-700 dark:text-amber-300">
            {isFr
              ? "Connexion au serveur requise pour créer un compte."
              : "Server connection required to create an account."}
          </p>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="animate-shake mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {s.auth.fullName}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={state.language === AppLanguage.FR ? "Ex : Jean Dupont" : "e.g. Jordan Mbarga"}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {s.auth.email}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@school.edu"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {s.auth.phone}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+237 6..."
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {s.auth.password}
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
            <PasswordStrengthMeter password={password} isFr={isFr} />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-interactive inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{s.auth.signUp}</span>
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-600 dark:text-[#94A3B8]">
          {s.auth.hasAccount}{" "}
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
          >
            {s.auth.signIn}
          </button>
        </p>
      </div>
    </div>
  );
};

export const VerifyOtpScreen: React.FC = () => {
  const { state, verifyOtp, resendOtp, navigate } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [cooldown, setCooldown] = useState<number>(60);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => {
      setCooldown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const code = digits.join("");

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      setDigits((prev) => prev.map((d, i) => (i === index ? "" : d)));
      return;
    }
    if (clean.length > 1) {
      const chars = clean.slice(0, 6).split("");
      setDigits((prev) => prev.map((_, i) => chars[i] || ""));
      const nextFocus = Math.min(5, chars.length - 1);
      inputRefs.current[nextFocus]?.focus();
      return;
    }
    setDigits((prev) => prev.map((d, i) => (i === index ? clean : d)));
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || code.length !== 6) return;
    setErrorMsg(null);
    setSubmitting(true);
    const res = await verifyOtp(code);
    setSubmitting(false);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setErrorMsg(null);
    setResending(true);
    const res = await resendOtp();
    setResending(false);
    setCooldown(res.cooldownSeconds || 60);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4 py-10 dark:bg-[#0A0E1A]">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-[#2D3748] dark:bg-[#131824]">
        <MindoraLogo size="sm" />
        <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <MailCheck className="h-4 w-4" />
          <span>{s.auth.codeSentToEmail}</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
          {s.auth.otpTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-[#E2E8F0]">
          {s.auth.otpSub}{" "}
          {state.pendingVerificationEmail && (
            <span className="font-semibold text-slate-800 dark:text-white">
              ({state.pendingVerificationEmail})
            </span>
          )}
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="animate-shake mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-6 gap-2">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? "one-time-code" : "off"}
                maxLength={6}
                aria-label={`Digit ${idx + 1}`}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                className="h-12 w-full rounded-xl border border-slate-300 bg-white text-center font-mono text-xl font-bold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting || code.length !== 6}
            className="btn-interactive inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{s.auth.verify}</span>
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={cooldown > 0 || resending}
            onClick={handleResend}
            className="min-h-[44px] font-semibold text-indigo-600 hover:underline disabled:text-slate-400 disabled:no-underline dark:text-[#818CF8]"
          >
            {cooldown > 0
              ? isFr
                ? `Renvoyer le code (${cooldown}s)`
                : `Resend code (${cooldown}s)`
              : s.auth.resendOtp}
          </button>
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="min-h-[44px] text-slate-500 hover:text-slate-700 dark:text-[#94A3B8]"
          >
            {s.common.back}
          </button>
        </div>
      </div>
    </div>
  );
};

export const OnboardingWizardScreen: React.FC = () => {
  const {
    state,
    setLanguage,
    updateOnboarding,
    completeOnboarding,
    addCustomSubject,
    deleteCustomSubject,
  } = useMindora();
  const [showWelcomeIntro, setShowWelcomeIntro] = useState(true);
  const [step, setStep] = useState<OnboardingStep>(OnboardingStep.LANGUAGE);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [subjectSearch, setSubjectSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [examDatePickerOpen, setExamDatePickerOpen] = useState(false);

  const isFr = state.language === AppLanguage.FR;
  const user = state.user;
  const catalog = state.settings;

  const selectedCountry =
    catalog.countries.find((c) => c.name === user.country) || catalog.countries[0];
  const systemOptions = catalog.educationSystems.filter((sys) =>
    selectedCountry.systems.includes(sys.id)
  );
  const levelOptions = catalog.educationLevels
    .filter((lvl) => lvl.systemId === user.educationSystem)
    .sort((a, b) => a.order - b.order);
  const specialtyOptions = catalog.specialties.filter((sp) =>
    sp.categories.includes(
      (user.educationSystem as "Anglophone" | "Francophone" | "Professional" | "International") ||
        "Anglophone"
    )
  );

  const stepLabels = isFr
    ? [
        "Langue",
        "Pays",
        "Système",
        "Niveau",
        "Spécialité",
        "Matières",
        "Objectif",
        "Date d'examen",
        "Préférences",
        "Terminé",
      ]
    : [
        "Language",
        "Country",
        "System",
        "Level",
        "Specialty",
        "Subjects",
        "Study Goal",
        "Exam Date",
        "Preferences & AI",
        "Ready",
      ];

  const progressPct = Math.round(((step + 1) / 10) * 100);

  const toggleSubject = (subject: string) => {
    const exists = user.subjects.includes(subject);
    const next = exists
      ? user.subjects.filter((x) => x !== subject)
      : [...user.subjects, subject];
    updateOnboarding({ subjects: next });
  };

  const filteredSubjects = catalog.mergedSubjects.filter((subj) =>
    subj.toLowerCase().includes(subjectSearch.trim().toLowerCase())
  );

  const exactMatchExists = catalog.mergedSubjects.some(
    (s) => s.toLowerCase() === subjectSearch.trim().toLowerCase()
  );

  const handleAddCustomSubject = async () => {
    const clean = subjectSearch.trim();
    if (clean.length < 2) return;
    const ok = await addCustomSubject(clean, user.level);
    if (ok) {
      setSubjectSearch("");
    }
  };

  const handleFinish = async () => {
    if (saving) return;
    setSaving(true);
    await completeOnboarding();
    setSaving(false);
  };

  const goStep = (next: OnboardingStep) => {
    triggerHaptic(8);
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  };

  if (showWelcomeIntro) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-8 dark:bg-[#0A0E1A]">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-[#2D3748] dark:bg-[#131824]"
        >
          <div className="flex justify-center">
            <MindoraLogo size="md" />
          </div>

          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
            className="mx-auto mt-6 flex h-32 w-44 items-center justify-center"
            aria-hidden="true"
          >
            <svg viewBox="0 0 180 120" className="h-full w-full" fill="none">
              <circle cx="90" cy="60" r="46" className="fill-indigo-50 dark:fill-[#1E2433]" />
              <rect
                x="44"
                y="34"
                width="92"
                height="56"
                rx="14"
                className="fill-white stroke-indigo-500 dark:fill-[#0A0E1A] dark:stroke-[#818CF8]"
                strokeWidth="2.5"
              />
              <path
                d="M62 52h56M62 66h38"
                className="stroke-indigo-600 dark:stroke-[#818CF8]"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="130" cy="36" r="12" className="fill-amber-400" />
              <path
                d="M125 36l3.5 3.5L135 33"
                stroke="#0A0E1A"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </motion.div>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {isFr ? "Bienvenue sur MINDORA" : "Welcome to MINDORA"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
            {isFr
              ? "Configurons votre parcours académique en moins d'une minute pour adapter votre Tuteur IA, vos annales et votre planning."
              : "Let's personalize your academic workspace in under a minute to tailor your AI Tutor, past papers, and revision plan."}
          </p>

          <div className="mt-6 grid gap-3 text-left sm:grid-cols-3">
            {[
              {
                icon: Sparkles,
                label: isFr ? "Tuteur IA adapté" : "Tailored AI Tutor",
              },
              {
                icon: Calendar,
                label: isFr ? "Planning sur mesure" : "Custom Study Plan",
              },
              {
                icon: BookOpen,
                label: isFr ? "Annales ciblées" : "Matched Past Papers",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs font-semibold text-slate-800 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-white"
                >
                  <Icon className="h-4 w-4 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(12);
                setShowWelcomeIntro(false);
              }}
              className="btn-interactive inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <span>{isFr ? "Commencer" : "Get Started"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleFinish}
              disabled={saving}
              className="btn-interactive inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              {isFr ? "Passer" : "Skip"}
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F8FAFC] px-4 py-8 dark:bg-[#0A0E1A]">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-[#2D3748] dark:bg-[#131824] sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <MindoraLogo size="sm" />
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
              {step + 1} / 10 · {stepLabels[step]}
            </span>
            <button
              type="button"
              onClick={handleFinish}
              disabled={saving}
              className="text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-[#94A3B8]"
            >
              {isFr ? "Passer" : "Skip"}
            </button>
          </div>
        </div>

        {/* Animated Progress Dots + Track */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center justify-between gap-1.5" aria-hidden="true">
            {stepLabels.map((lbl, idx) => {
              const active = idx === step;
              const passed = idx < step;
              return (
                <motion.div
                  key={lbl}
                  animate={active ? { scale: [1, 1.28, 1] } : { scale: 1 }}
                  transition={active ? { duration: 1.6, repeat: Infinity } : { duration: 0.2 }}
                  className={`h-2 rounded-full transition-colors ${
                    active
                      ? "w-7 bg-indigo-600 dark:bg-[#818CF8]"
                      : passed
                        ? "w-3 bg-emerald-500"
                        : "w-2 bg-slate-200 dark:bg-[#2D3748]"
                  }`}
                />
              );
            })}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-[#1E2433]">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-[#818CF8]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="mt-7 min-h-[290px] overflow-hidden">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 24 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
          {step === OnboardingStep.LANGUAGE && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Choisissez votre langue" : "Choose your study language"}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { lang: AppLanguage.EN, title: "English", sub: "GCE O/A-Level, HND, Bachelor, WAEC, IB" },
                  { lang: AppLanguage.FR, title: "Français", sub: "BEPC, Probatoire, Baccalauréat, BTS, Licence" },
                ].map((item) => (
                  <button
                    key={item.lang}
                    type="button"
                    onClick={() => setLanguage(item.lang)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      state.language === item.lang
                        ? "border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/60"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800"
                    }`}
                  >
                    <p className="font-display font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.sub}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === OnboardingStep.COUNTRY && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Sélectionnez votre pays" : "Select your country"}
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {catalog.countries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => {
                      const nextSys = c.systems[0];
                      const nextLvl =
                        catalog.educationLevels.find((l) => l.systemId === nextSys)?.name || "";
                      updateOnboarding({
                        country: c.name,
                        educationSystem: nextSys,
                        level: nextLvl,
                      });
                    }}
                    className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition ${
                      user.country === c.name
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <span>{isFr ? c.nameFr : c.name}</span>
                    {user.country === c.name && <Check className="h-4 w-4" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === OnboardingStep.SYSTEM && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Système éducatif" : "Education system"}
              </h2>
              <div className="space-y-2.5">
                {systemOptions.map((sys) => (
                  <button
                    key={sys.id}
                    type="button"
                    onClick={() => {
                      const firstLvl =
                        catalog.educationLevels.find((l) => l.systemId === sys.id)?.name || "";
                      updateOnboarding({
                        educationSystem: sys.id,
                        level: firstLvl,
                      });
                    }}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                      user.educationSystem === sys.id
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <span>{isFr ? sys.nameFr : sys.nameEn}</span>
                    {user.educationSystem === sys.id && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === OnboardingStep.LEVEL && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Classe ou diplôme visé" : "Current class or degree"}
              </h2>
              <div className="grid max-h-[280px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                {levelOptions.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => updateOnboarding({ level: lvl.name })}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm ${
                      user.level === lvl.name
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">{isFr ? lvl.nameFr : lvl.name}</p>
                      <p className="text-[11px] opacity-75">
                        {lvl.source} · {isFr ? lvl.cycleFr : lvl.cycle}
                      </p>
                    </div>
                    {user.level === lvl.name && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === OnboardingStep.SPECIALTY && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Filière ou spécialité" : "Academic specialty / track"}
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {specialtyOptions.map((sp) => {
                  const label = isFr ? sp.nameFr : sp.nameEn;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => updateOnboarding({ specialty: label })}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-semibold ${
                        user.specialty === label
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                          : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <span>{label}</span>
                      {user.specialty === label && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === OnboardingStep.SUBJECTS && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Sélectionnez ou ajoutez vos matières" : "Select or add your subjects"}
              </h2>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={subjectSearch}
                  onChange={(e) => setSubjectSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && subjectSearch.trim() && !exactMatchExists) {
                      e.preventDefault();
                      handleAddCustomSubject();
                    }
                  }}
                  placeholder={
                    isFr
                      ? "Filtrer ou ajouter une matière (ex : Astrophysique)..."
                      : "Search or add custom subject (e.g. Astrophysics)..."
                  }
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                {subjectSearch.trim().length >= 2 && !exactMatchExists && (
                  <button
                    type="button"
                    onClick={handleAddCustomSubject}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isFr ? "Ajouter" : "Add"}</span>
                  </button>
                )}
              </div>

              <div className="grid max-h-[230px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {filteredSubjects.map((subj) => {
                  const selected = user.subjects.includes(subj);
                  const customObj = catalog.customSubjects.find(
                    (cs) => cs.name.toLowerCase() === subj.toLowerCase()
                  );
                  return (
                    <div
                      key={subj}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                        selected
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                          : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSubject(subj)}
                        className="flex flex-1 items-center gap-2 text-left"
                      >
                        <span className="truncate">{subj}</span>
                        {customObj && (
                          <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                            {isFr ? "Perso" : "Custom"}
                          </span>
                        )}
                      </button>
                      <div className="flex items-center gap-1.5">
                        {selected && <Check className="h-3.5 w-3.5" />}
                        {customObj && (
                          <button
                            type="button"
                            onClick={() => deleteCustomSubject(customObj.id)}
                            aria-label="Delete custom subject"
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {step === OnboardingStep.GOAL && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Votre objectif principal" : "Your primary study goal"}
              </h2>
              <div className="space-y-2.5">
                {catalog.studyGoals.map((g) => {
                  const label = isFr ? g.fr : g.en;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => updateOnboarding({ studyGoal: label })}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium ${
                        user.studyGoal === label
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                          : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <span>{label}</span>
                      {user.studyGoal === label && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === OnboardingStep.EXAM_DATE && (
            <div className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Date cible d'examen" : "Target exam date"}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {isFr
                  ? "MINDORA ajuste votre rythme de révision jusqu'au jour J."
                  : "MINDORA paces your daily planner and readiness milestones to this date."}
              </p>
              <button
                type="button"
                onClick={() => setExamDatePickerOpen(true)}
                className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white dark:hover:bg-[#1E2433]"
              >
                <span className="font-mono tabular-nums">
                  {user.targetExamDate || (isFr ? "Choisir une date..." : "Select target date...")}
                </span>
                <Calendar className="h-4 w-4 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
              </button>
              <DatePickerSheet
                open={examDatePickerOpen}
                onClose={() => setExamDatePickerOpen(false)}
                title={isFr ? "Date cible d'examen" : "Target exam date"}
                value={user.targetExamDate}
                isFr={isFr}
                allowYearJump
                minDate={new Date().toISOString().slice(0, 10)}
                onSelect={(iso) => updateOnboarding({ targetExamDate: iso })}
              />
            </div>
          )}

          {step === OnboardingStep.PREFERENCES && (
            <div className="space-y-5">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Rythme d'étude & Style du Tuteur IA" : "Study rhythm & AI Tutor style"}
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  {isFr ? "Heures par jour" : "Hours per day"}:{" "}
                  <span className="font-bold text-indigo-600 tabular-nums">
                    {user.preferences.dailyHours}h
                  </span>
                </label>
                <input
                  type="range"
                  min={0.5}
                  max={6}
                  step={0.5}
                  value={user.preferences.dailyHours}
                  onChange={(e) =>
                    updateOnboarding({
                      preferences: { ...user.preferences, dailyHours: Number(e.target.value) },
                    })
                  }
                  className="mt-2 w-full accent-indigo-600"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "Morning", en: "Morning", fr: "Matin" },
                    { id: "Afternoon", en: "Afternoon", fr: "Après-midi" },
                    { id: "Evening", en: "Evening", fr: "Soir" },
                  ] as const
                ).map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() =>
                      updateOnboarding({
                        preferences: { ...user.preferences, preferredSlot: slot.id },
                      })
                    }
                    className={`rounded-xl border py-2.5 text-xs font-semibold ${
                      user.preferences.preferredSlot === slot.id
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {isFr ? slot.fr : slot.en}
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                {catalog.aiStyles.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => updateOnboarding({ aiStyle: style.id })}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium ${
                      user.aiStyle === style.id
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <span>{isFr ? style.fr : style.en}</span>
                    {user.aiStyle === style.id && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === OnboardingStep.DONE && (
            <div className="space-y-3 py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <Check className="h-7 w-7" />
              </div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {isFr ? "Tout est configuré !" : "You're all set!"}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {user.country} · {user.educationSystem} · {user.level}
                {user.specialty ? ` · ${user.specialty}` : ""}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user.subjects.length > 0
                  ? user.subjects.join(" · ")
                  : isFr
                    ? "Vous pourrez ajouter des matières à tout moment depuis votre profil."
                    : "You can customize your subjects anytime from your profile."}
              </p>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-[#2D3748]">
          <button
            type="button"
            disabled={step === OnboardingStep.LANGUAGE}
            onClick={() => goStep(Math.max(0, step - 1) as OnboardingStep)}
            className="btn-interactive min-h-[48px] rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-30 dark:text-[#E2E8F0]"
          >
            {isFr ? "Précédent" : "Back"}
          </button>
          {step < OnboardingStep.DONE ? (
            <button
              type="button"
              onClick={() => goStep(Math.min(9, step + 1) as OnboardingStep)}
              className="btn-interactive inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <span>{isFr ? "Continuer" : "Continue"}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={handleFinish}
              className="btn-interactive inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isFr ? "Accéder à MINDORA" : "Enter MINDORA"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const MaintenanceScreen: React.FC = () => {
  const { state } = useMindora();
  const msg =
    state.language === AppLanguage.FR
      ? state.maintenance.messageFr
      : state.maintenance.messageEn;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
      <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
          <Wrench className="h-6 w-6" />
        </div>
        <MindoraLogo size="sm" />
        <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{msg}</p>
      </div>
    </div>
  );
};
