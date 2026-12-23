import React, { useEffect, useMemo, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, FaqCategory, SubscriptionPlan } from "../types/mindora";
import { siteStrings } from "../i18n/site";
import { usePageSeo } from "../utils/seo";
import { resolveApiUrl } from "../utils/apiBase";
import {
  COOKIE_CONSENT_EVENT,
  CookieConsentValue,
  getCookieConsent,
  resetCookieConsent,
  setCookieConsent,
  trackEvent,
} from "../utils/analytics";
import { AppScreenshot, FEATURE_SCREENSHOT_MAP } from "./AppScreenshot";
import {
  ApkUnavailableModal,
  IosNotifyModal,
  PublicFooter,
  PublicNavbar,
} from "./PublicLayout";
import { usePublicShowcase } from "./usePublicShowcase";

const PublicShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <MotionConfig reducedMotion="user">
    <div className="flex min-h-screen flex-col bg-white text-slate-900 dark:bg-[#0B1020] dark:text-slate-50">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  </MotionConfig>
);

const ContactFormCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { state, submitContactMessage } = useMindora();
  const copy = siteStrings(state.language);
  const [name, setName] = useState(state.user.name || "");
  const [email, setEmail] = useState(state.user.email || "");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    setSuccess(false);
    const res = await submitContactMessage({ name, email, subject, message });
    setSubmitting(false);
    if (res.ok) {
      trackEvent("contact_form_submit");
      setSuccess(true);
      setSubject("");
      setMessage("");
    } else {
      setErrorMsg(res.error || "Error");
    }
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${
        compact ? "p-6" : "p-7 sm:p-8"
      }`}
    >
      {success ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>{copy.contact.successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccess(false)}
            className="mt-4 text-xs font-semibold underline"
          >
            {copy.contact.submitCta}
          </button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {copy.contact.nameLabel}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={copy.contact.namePlaceholder}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {copy.contact.emailLabel}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={copy.contact.emailPlaceholder}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.contact.subjectLabel}
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={140}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={copy.contact.subjectPlaceholder}
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.contact.messageLabel}
            </label>
            <textarea
              rows={compact ? 4 : 5}
              required
              minLength={10}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={copy.contact.messagePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {errorMsg && <p className="text-xs font-medium text-rose-600">{errorMsg}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-6 text-sm font-semibold text-white transition hover:bg-[#4338CA] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? copy.contact.sending : copy.contact.submitCta}</span>
          </button>
        </form>
      )}
    </div>
  );
};

export const FeaturesPage: React.FC = () => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);

  usePageSeo({
    title: copy.seo.features.title,
    description: copy.seo.features.description,
    path: "/features",
    language: state.language,
    image: "/screenshots/screenshot-01-dashboard.webp",
  });

  useEffect(() => {
    trackEvent("pageview", { page: "features", lang: state.language });
  }, [state.language]);

  return (
    <PublicShell>
      <section className="border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance">
            {copy.features.pageTitle}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
            {copy.features.pageSubtitle}
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-7xl divide-y divide-slate-200/80 px-4 sm:px-6 lg:px-8 dark:divide-slate-800/80">
          {copy.features.items.map((item, idx) => {
            const reverse = idx % 2 === 1;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4 }}
                className="grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-16 lg:py-20"
              >
                <div className={`space-y-4 lg:col-span-6 ${reverse ? "lg:order-2" : "lg:order-1"}`}>
                  <span className="font-mono text-xs font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400">
                    {String(idx + 1).padStart(2, "0")} / {String(copy.features.items.length).padStart(2, "0")}
                  </span>
                  <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-3xl">
                    {item.title}
                  </h2>
                  <p className="max-w-[52ch] text-base leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.longDesc}
                  </p>
                  <ul className="space-y-2.5 pt-2 text-sm text-slate-700 dark:text-slate-300">
                    {item.benefits.map((b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`lg:col-span-6 ${reverse ? "lg:order-1" : "lg:order-2"}`}>
                  <div className="rounded-3xl border border-slate-200/80 bg-slate-50/90 px-6 py-10 sm:px-10 dark:border-slate-800 dark:bg-slate-900/60">
                    <AppScreenshot
                      src={FEATURE_SCREENSHOT_MAP[item.mockupType].src}
                      alt={
                        isFr
                          ? FEATURE_SCREENSHOT_MAP[item.mockupType].altFr
                          : FEATURE_SCREENSHOT_MAP[item.mockupType].altEn
                      }
                      className="max-w-[270px] sm:max-w-[285px]"
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mx-auto mt-20 flex max-w-3xl flex-wrap justify-center gap-3 px-4 text-center">
          <button
            type="button"
            onClick={() => navigate("/download")}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#4F46E5] px-7 text-sm font-semibold text-white transition hover:bg-[#4338CA]"
          >
            <Download className="h-4 w-4" />
            <span>{copy.nav.download}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/reviews")}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#4F46E5] px-7 text-sm font-semibold text-[#4F46E5] transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
          >
            <span>{copy.reviews.title}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </PublicShell>
  );
};

interface AppVersionPayload {
  latestVersion: string;
  hasNativeBinary: boolean;
  apkSizeBytes: number | null;
  apkSha256: string | null;
  playStoreUrl: string | null;
  appStoreUrl: string | null;
  downloadUrl: string;
}

const formatBytesMb = (bytes: number | null): string | null => {
  if (!bytes || !Number.isFinite(bytes)) return null;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const DownloadPage: React.FC = () => {
  const { state, navigate, hasNativeApk, showToast } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const [iosModalOpen, setIosModalOpen] = useState(false);
  const [apkModalOpen, setApkModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [versionInfo, setVersionInfo] = useState<AppVersionPayload | null>(null);

  useEffect(() => {
    trackEvent("pageview", { page: "download", lang: state.language });
    fetch(resolveApiUrl("/api/app/version"))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setVersionInfo(data as AppVersionPayload);
      })
      .catch(() => {});
  }, [state.language]);

  const faqSchema = useMemo(() => copy.download.faqItems, [copy.download.faqItems]);

  usePageSeo({
    title: copy.seo.download.title,
    description: copy.seo.download.description,
    path: "/download",
    language: state.language,
    image: "/screenshots/screenshot-01-dashboard.webp",
    faqSchema,
    appSchema: {},
  });

  const showcase = usePublicShowcase(state.language, false);
  const customApkUrl = showcase.settings?.apkDownloadUrl?.trim() || "";
  const binaryReady = Boolean(customApkUrl || versionInfo?.hasNativeBinary || hasNativeApk);
  const playStoreUrl = showcase.settings?.playStoreUrl?.trim() || versionInfo?.playStoreUrl || null;
  const appStoreUrl = showcase.settings?.appStoreUrl?.trim() || versionInfo?.appStoreUrl || null;
  const apkHref = customApkUrl || "/app-release.apk";
  const sizeLabel = formatBytesMb(versionInfo?.apkSizeBytes ?? null);
  const qrUrl = customApkUrl
    ? customApkUrl
    : typeof window !== "undefined"
      ? `${window.location.origin}${binaryReady ? "/app-release.apk" : "/download"}`
      : `https://mindora.dev${binaryReady ? "/app-release.apk" : "/download"}`;

  const screenshots = useMemo(
    () => [
      {
        src: "/screenshots/screenshot-01-dashboard.webp",
        label: isFr ? "Accueil" : "Home",
        alt: isFr ? "Capture réelle de l'écran d'accueil MINDORA" : "Real MINDORA home screen",
      },
      {
        src: "/screenshots/screenshot-02-ai-tutor.webp",
        label: isFr ? "Tuteur IA" : "AI Tutor",
        alt: isFr ? "Capture réelle du Tuteur IA MINDORA" : "Real MINDORA AI Tutor screen",
      },
      {
        src: "/screenshots/screenshot-05-flashcards.webp",
        label: "Flashcards SM-2",
        alt: isFr ? "Capture réelle des flashcards SM-2" : "Real MINDORA SM-2 flashcards screen",
      },
      {
        src: "/screenshots/screenshot-03-mock-exam.webp",
        label: isFr ? "Quiz & Examens" : "Quiz & Mock Exams",
        alt: isFr ? "Capture réelle d'un examen blanc MINDORA" : "Real MINDORA mock exam screen",
      },
      {
        src: "/screenshots/screenshot-06-study-groups.webp",
        label: isFr ? "Chat & Groupes" : "Chat & Groups",
        alt: isFr ? "Capture réelle des groupes d'étude MINDORA" : "Real MINDORA study groups screen",
      },
      {
        src: "/screenshots/screenshot-07-progress.webp",
        label: isFr ? "Profil & Progression" : "Profile & Progress",
        alt: isFr ? "Capture réelle du suivi de progression" : "Real MINDORA progress screen",
      },
    ],
    [isFr]
  );

  const copySha = async () => {
    if (!versionInfo?.apkSha256) return;
    try {
      await navigator.clipboard.writeText(versionInfo.apkSha256);
      showToast(isFr ? "Empreinte SHA-256 copiée" : "SHA-256 checksum copied", "success");
    } catch {
      showToast(isFr ? "Copie impossible" : "Copy failed", "error");
    }
  };

  return (
    <PublicShell>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0B1020] py-16 text-white lg:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(58% 60% at 78% 36%, rgba(99, 102, 241, 0.24) 0%, transparent 74%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-6 lg:col-span-7">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300">
              {isFr ? "Android 8+ · iOS 15+ · Web App" : "Android 8+ · iOS 15+ · Web App"}
            </p>
            <h1 className="font-display text-4xl font-extrabold tracking-[-0.03em] text-white sm:text-5xl text-balance">
              {copy.download.pageTitle}
            </h1>
            <p className="max-w-[56ch] text-base leading-relaxed text-slate-300 sm:text-lg">
              {copy.download.pageSubtitle}
            </p>

            {/* Store Buttons */}
            <div className="grid gap-3 pt-2 sm:grid-cols-2">
              {playStoreUrl ? (
                <a
                  href={playStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("apk_download_click", { store: "google_play" })}
                  className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 text-slate-900 shadow-lg transition hover:bg-indigo-50"
                >
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-500">
                      {copy.download.playStoreSub}
                    </span>
                    <span className="font-display text-base font-extrabold text-[#4F46E5]">
                      {copy.download.playStoreLabel}
                    </span>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                </a>
              ) : (
                <div className="flex min-h-[64px] flex-col justify-center rounded-2xl border border-white/25 bg-white/10 px-5 py-3 backdrop-blur-xs">
                  <span className="font-display text-base font-bold text-white">
                    {copy.download.playStoreLabel}
                  </span>
                  <span className="text-xs text-indigo-100">{copy.download.playStoreSoon}</span>
                </div>
              )}

              {appStoreUrl ? (
                <a
                  href={appStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackEvent("apk_download_click", { store: "app_store" })}
                  className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl bg-white px-5 py-3 text-slate-900 shadow-lg transition hover:bg-indigo-50"
                >
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-500">
                      {copy.download.appStoreSub}
                    </span>
                    <span className="font-display text-base font-extrabold text-[#4F46E5]">
                      {copy.download.appStoreLabel}
                    </span>
                  </div>
                  <ExternalLink className="h-4 w-4 shrink-0 text-[#4F46E5]" />
                </a>
              ) : (
                <div className="flex min-h-[64px] items-center justify-between gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3 backdrop-blur-xs">
                  <div>
                    <span className="block font-display text-base font-bold text-white">
                      {copy.download.appStoreLabel}
                    </span>
                    <span className="block text-xs text-indigo-100">{copy.download.appStoreSoon}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIosModalOpen(true)}
                    className="min-h-[38px] shrink-0 rounded-xl bg-white/20 px-3 text-xs font-semibold text-white transition hover:bg-white/30"
                  >
                    {copy.download.iosNotifyCta}
                  </button>
                </div>
              )}
            </div>

            {/* Direct APK + QR */}
            <div className="flex flex-col gap-4 rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm sm:flex-row sm:items-center">
              <div className="shrink-0 self-start rounded-xl bg-white p-2.5 sm:self-center">
                <QRCodeSVG value={qrUrl} size={104} level="M" />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="font-display text-base font-bold text-white">
                  {copy.download.androidTitle}
                </p>
                <p className="text-xs leading-relaxed text-indigo-100">
                  {binaryReady ? copy.download.qrDesc : copy.download.apkPendingNote}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={apkHref}
                    download={customApkUrl ? undefined : "mindora-app-release.apk"}
                    target={customApkUrl ? "_blank" : undefined}
                    rel={customApkUrl ? "noopener noreferrer" : undefined}
                    onClick={(e) => {
                      trackEvent("apk_download_click", {
                        source: "download_page",
                        hasNativeApk: binaryReady,
                      });
                      if (!binaryReady) {
                        e.preventDefault();
                        setApkModalOpen(true);
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 text-xs font-bold text-[#4F46E5] shadow-md transition hover:bg-indigo-50"
                  >
                    <Download className="h-4 w-4" />
                    <span>{copy.download.androidCta}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => navigate("/features")}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/35 bg-indigo-950/30 px-4 text-xs font-semibold text-white transition hover:bg-indigo-950/50"
                  >
                    <Globe className="h-4 w-4" />
                    <span>{copy.nav.features}</span>
                  </button>
                </div>

                {/* Metadata strip */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 font-mono text-[11px] text-indigo-100 tabular-nums">
                  <span>
                    {copy.download.versionLabel}: v{versionInfo?.latestVersion || "1.0.1"}
                  </span>
                  {sizeLabel && (
                    <span>
                      {copy.download.sizeLabel}: {sizeLabel}
                    </span>
                  )}
                  {versionInfo?.apkSha256 && (
                    <button
                      type="button"
                      onClick={copySha}
                      className="inline-flex items-center gap-1 underline hover:text-white"
                    >
                      <Copy className="h-3 w-3" />
                      <span>
                        {copy.download.shaLabel}: {versionInfo.apkSha256.slice(0, 12)}…
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <AppScreenshot
              src="/screenshots/screenshot-01-dashboard.webp"
              alt={isFr ? "Capture réelle de MINDORA sur Android" : "Real MINDORA Android screenshot"}
              priority
              variant="dark"
              className="max-w-[285px]"
            />
          </div>
        </div>
      </section>

      {/* 3 steps */}
      <section className="border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {copy.download.stepsTitle}
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {copy.download.steps.map((step) => (
              <div
                key={step.number}
                className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="font-mono text-sm font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400">
                  {step.number}
                </span>
                <h3 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 Real Screenshots Gallery */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
              {copy.download.screenshotsTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
              {copy.download.screenshotsSubtitle}
            </p>
          </div>
          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-6">
            {screenshots.map((shot) => (
              <div
                key={shot.src}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
              >
                <AppScreenshot
                  src={shot.src}
                  alt={shot.alt}
                  caption={shot.label}
                  className="max-w-[190px]"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* System Requirements */}
      <section className="border-t border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="text-center font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {copy.download.requirementsTitle}
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-5 w-5 text-emerald-600" />
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Android
                </h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                {copy.download.requirementsAndroid.map((req) => (
                  <li key={req} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <Smartphone className="h-5 w-5 text-[#4F46E5]" />
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  iOS & Web
                </h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                {copy.download.requirementsIos.map((req) => (
                  <li key={req} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4F46E5]" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Download FAQ */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {copy.download.faqTitle}
          </h2>
          <div className="mt-8 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/80">
            {copy.download.faqItems.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex min-h-[54px] w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50/70 dark:text-white dark:hover:bg-slate-800/40"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <IosNotifyModal open={iosModalOpen} onClose={() => setIosModalOpen(false)} />
      <ApkUnavailableModal open={apkModalOpen} onClose={() => setApkModalOpen(false)} />
    </PublicShell>
  );
};

export const HowItWorksPage: React.FC = () => {
  const { state, navigate } = useMindora();
  const copy = siteStrings(state.language);

  useEffect(() => {
    trackEvent("pageview", { page: "how_it_works", lang: state.language });
  }, [state.language]);

  const howToSchema = useMemo(
    () => ({
      name: copy.howItWorks.pageTitle,
      description: copy.howItWorks.pageSubtitle,
      steps: copy.howItWorks.fullSteps.map((s) => ({
        name: s.title,
        text: `${s.description} ${s.detail}`,
      })),
    }),
    [copy.howItWorks.fullSteps, copy.howItWorks.pageSubtitle, copy.howItWorks.pageTitle]
  );

  usePageSeo({
    title: copy.seo.howItWorks.title,
    description: copy.seo.howItWorks.description,
    path: "/how-it-works",
    language: state.language,
    image: "/screenshots/screenshot-01-dashboard.webp",
    howToSchema,
  });

  return (
    <PublicShell>
      <section className="border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance">
            {copy.howItWorks.pageTitle}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
            {copy.howItWorks.pageSubtitle}
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-6xl divide-y divide-slate-200/80 px-4 sm:px-6 lg:px-8 dark:divide-slate-800/80">
          {copy.howItWorks.fullSteps.map((step, idx) => {
            const reverse = idx % 2 === 1;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4 }}
                className="grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-16 lg:py-20"
              >
                <div className={`space-y-4 lg:col-span-6 ${reverse ? "lg:order-2" : "lg:order-1"}`}>
                  <span className="font-mono text-xs font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400">
                    {step.number} / {String(copy.howItWorks.fullSteps.length).padStart(2, "0")}
                  </span>
                  <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-3xl">
                    {step.title}
                  </h2>
                  <p className="max-w-[52ch] text-base leading-relaxed text-slate-700 dark:text-slate-300">
                    {step.description}
                  </p>
                  <p className="max-w-[52ch] text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {step.detail}
                  </p>
                </div>
                <div className={`lg:col-span-6 ${reverse ? "lg:order-1" : "lg:order-2"}`}>
                  <div className="rounded-3xl border border-slate-200/80 bg-slate-50/90 px-6 py-10 sm:px-10 dark:border-slate-800 dark:bg-slate-900/60">
                    <AppScreenshot
                      src={step.screenshot}
                      alt={step.alt}
                      priority={idx === 0}
                      className="max-w-[270px] sm:max-w-[285px]"
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mx-auto mt-20 flex max-w-3xl flex-wrap justify-center gap-3 px-4">
          <button
            type="button"
            onClick={() => navigate("/download")}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#4F46E5] px-7 text-sm font-semibold text-white transition hover:bg-[#4338CA]"
          >
            <Download className="h-4 w-4" />
            <span>{copy.nav.download}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate("/faq")}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#4F46E5] px-7 text-sm font-semibold text-[#4F46E5] transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
          >
            <span>{copy.nav.help}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </PublicShell>
  );
};

export const PricingPage: React.FC = () => {
  const { state, navigate, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  usePageSeo({
    title: copy.seo.pricing.title,
    description: copy.seo.pricing.description,
    path: "/pricing",
    language: state.language,
    faqSchema: copy.pricing.faqItems,
  });

  useEffect(() => {
    trackEvent("pageview", { page: "pricing", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);

  const plans: SubscriptionPlan[] =
    state.publicPlans.length > 0 ? state.publicPlans : state.settings.subscriptionPlans;

  return (
    <PublicShell>
      <section className="border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance">
            {copy.pricing.title}
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            {copy.pricing.subtitle}
          </p>
          <p className="mt-3 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
            {copy.pricing.betaNotice}
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-6xl items-stretch gap-6 px-4 sm:px-6 lg:grid-cols-3">
          {plans.map((plan) => {
            const isPopular = Boolean(plan.badge);
            const featList = isFr ? plan.featuresFr : plan.featuresEn;
            const priceDisplay =
              plan.priceMonthlyXaf === 0
                ? copy.pricing.freeLabel
                : `${plan.priceMonthlyXaf.toLocaleString(isFr ? "fr-FR" : "en-US")} XAF`;

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-2xl border p-7 ${
                  isPopular
                    ? "border-slate-950 bg-slate-950 text-white shadow-xl dark:border-indigo-500/80 dark:bg-indigo-950/35"
                    : "border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/80"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      className={`font-display text-xl font-bold ${
                        isPopular ? "text-white" : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {isFr ? plan.nameFr : plan.name}
                    </h2>
                    {isPopular && (
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                        {copy.pricing.popularLabel}
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1.5">
                    <span
                      className={`font-display text-3xl font-extrabold tabular-nums ${
                        isPopular ? "text-white" : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {priceDisplay}
                    </span>
                    {plan.priceMonthlyXaf > 0 && (
                      <span className={`text-sm ${isPopular ? "text-slate-300" : "text-slate-500"}`}>
                        {copy.pricing.perMonth}
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-1 font-mono text-xs tabular-nums ${
                      isPopular ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {plan.creditsMonthly} {copy.pricing.creditsLabel}
                  </p>
                  <ul
                    className={`mt-6 space-y-3 border-t pt-6 text-sm ${
                      isPopular
                        ? "border-white/15 text-slate-200"
                        : "border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {featList.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isPopular ? "text-emerald-400" : "text-emerald-500"
                          }`}
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/download")}
                  className={`mt-8 h-12 w-full rounded-xl text-sm font-semibold transition ${
                    isPopular
                      ? "bg-white text-slate-950 hover:bg-slate-100"
                      : "border border-slate-300 text-slate-800 hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-slate-700 dark:text-slate-100 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
                  }`}
                >
                  {copy.nav.download}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Comparison table */}
      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {copy.pricing.compareTitle}
          </h2>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="sticky left-0 bg-slate-50 p-4 dark:bg-slate-900">
                    {isFr ? "Fonctionnalité" : "Feature"}
                  </th>
                  <th className="p-4">{isFr ? "Découverte" : "Starter"}</th>
                  <th className="p-4 text-[#4F46E5] dark:text-indigo-400">Scholar Plus</th>
                  <th className="p-4">{isFr ? "Mention Pro" : "Distinction Pro"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {copy.pricing.compareRows.map((row) => (
                  <tr key={row.feature} className="bg-white dark:bg-[#0B1020]">
                    <td className="sticky left-0 bg-white p-4 font-medium text-slate-900 dark:bg-[#0B1020] dark:text-white">
                      {row.feature}
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{row.starter}</td>
                    <td className="p-4 font-medium text-slate-900 dark:text-slate-200">{row.scholar}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 10-question Pricing FAQ */}
      <section className="border-t border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
            {copy.pricing.faqTitle}
          </h2>
          <div className="mt-8 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/80">
            {copy.pricing.faqItems.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex min-h-[54px] w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50/70 dark:text-white dark:hover:bg-slate-800/40"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PublicShell>
  );
};

export const PublicHelpPage: React.FC = () => {
  const { state, navigate, currentPath, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const cleanPath = currentPath.split("?")[0];
  const isFaqRoute = cleanPath === "/faq";
  const initialQuery = useMemo(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  }, []);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<"All" | FaqCategory>("All");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    trackEvent("pageview", { page: isFaqRoute ? "faq" : "help", lang: state.language });
    refreshPublicSiteData();
  }, [isFaqRoute, refreshPublicSiteData, state.language]);

  const showcase = usePublicShowcase(state.language, false);
  const effectiveFaqs = showcase.faqs.length > 0 ? showcase.faqs : state.faqEntries || [];

  const faqs = useMemo(() => {
    return effectiveFaqs.filter((f) => {
      if (!f.isPublished) return false;
      if (category !== "All" && f.category !== category) return false;
      if (query.trim()) {
        const hay = `${f.questionEn} ${f.questionFr} ${f.answerEn} ${f.answerFr}`.toLowerCase();
        if (!hay.includes(query.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [category, effectiveFaqs, query]);

  const faqSchema = useMemo(
    () =>
      effectiveFaqs
        .filter((f) => f.isPublished)
        .map((f) => ({
          question: isFr ? f.questionFr : f.questionEn,
          answer: isFr ? f.answerFr : f.answerEn,
        })),
    [effectiveFaqs, isFr]
  );

  usePageSeo({
    title: isFaqRoute ? copy.seo.faq.title : copy.seo.help.title,
    description: isFaqRoute ? copy.seo.faq.description : copy.seo.help.description,
    path: isFaqRoute ? "/faq" : "/help",
    language: state.language,
    faqSchema,
  });

  const categories: Array<"All" | FaqCategory> = [
    "All",
    "GCE",
    "Bac",
    "Payments",
    "Technical",
    "Account",
    "AI",
    "Offline",
  ];

  const getCategoryLabel = (cat: "All" | FaqCategory) => {
    if (cat === "All") return copy.help.allCategories;
    if (isFr) {
      if (cat === "Payments") return "Paiement";
      if (cat === "Technical") return "Technique";
      if (cat === "Account") return "Compte";
      if (cat === "Offline") return "Hors-ligne";
    }
    return cat;
  };

  return (
    <PublicShell>
      <section className="border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            {copy.help.title}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">{copy.help.subtitle}</p>

          <div className="relative mx-auto mt-8 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.help.searchPlaceholder}
              className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[40px] rounded-lg px-3.5 text-xs font-semibold transition ${
                  category === cat
                    ? "bg-[#4F46E5] text-white"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {getCategoryLabel(cat)}
              </button>
            ))}
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => navigate(state.isAuthenticated ? "/support" : "/contact")}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#4F46E5] underline underline-offset-4 hover:text-[#4338CA] dark:text-indigo-400"
            >
              <span>
                {isFr
                  ? "Tu ne trouves pas ta réponse ? Contacter le support"
                  : "Still need help? Contact support"}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {faqs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/70">
                {copy.help.emptyFaq}
              </div>
            ) : (
              <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/80">
                {faqs.map((faq) => {
                  const isOpen = openId === faq.id;
                  return (
                    <div key={faq.id}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenId(isOpen ? null : faq.id)}
                        className="flex min-h-[56px] w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-semibold text-slate-900 transition hover:bg-slate-50/70 dark:text-white dark:hover:bg-slate-800/40"
                      >
                        <span>{isFr ? faq.questionFr : faq.questionEn}</span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {isFr ? faq.answerFr : faq.answerEn}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {copy.help.directContactsTitle}
              </h2>
              <div className="mt-4 space-y-4">
                {(state.supportContacts || []).map((c) => (
                  <div
                    key={c.id}
                    className="space-y-2.5 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</p>
                      <p className="text-xs text-slate-500">{isFr ? c.roleFr : c.role}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {c.whatsapp && (
                        <a
                          href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>{copy.help.whatsappBtn}</span>
                        </a>
                      )}
                      {c.email && (
                        <a
                          href={`mailto:${c.email}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>{copy.help.emailBtn}</span>
                        </a>
                      )}
                      {c.phone && (
                        <a
                          href={`tel:${c.phone.replace(/\s+/g, "")}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>{copy.help.phoneBtn}</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="mb-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                {copy.help.contactFormTitle}
              </h2>
              <ContactFormCard compact />
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
};

export const PublicAboutPage: React.FC = () => {
  const { state, currentPath, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const showcase = usePublicShowcase(state.language, false);
  const about = showcase.about || state.aboutMetadata;

  usePageSeo({
    title: copy.seo.about.title,
    description: copy.seo.about.description,
    path: "/about",
    language: state.language,
  });

  useEffect(() => {
    trackEvent("pageview", { page: "about", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);

  useEffect(() => {
    const query = currentPath.split("?")[1] || "";
    const section = new URLSearchParams(query).get("section");
    if (section === "roadmap" || section === "changelog") {
      const timer = window.setTimeout(() => {
        document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [currentPath, about]);

  return (
    <PublicShell>
      <section className="border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40 lg:py-24">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance">
            {copy.about.title}
          </h1>
          <p className="mt-4 text-base text-slate-600 dark:text-slate-400 sm:text-lg">
            {copy.about.subtitle}
          </p>
        </div>
      </section>

      <section className="py-16 lg:py-20">
        <div className="mx-auto max-w-5xl space-y-16 px-4 sm:px-6">
          <div className="grid gap-10 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {copy.about.storyTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {copy.about.storyBody}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {copy.about.missionTitle}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {copy.about.missionBody}
              </p>
            </div>
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {copy.about.valuesTitle}
            </h2>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {copy.about.values.map((val) => (
                <div
                  key={val.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <ShieldCheck className="h-5 w-5 text-[#4F46E5]" />
                  <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                    {val.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{val.description}</p>
                </div>
              ))}
            </div>
          </div>

          {about && about.team.length > 0 && (
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {copy.about.teamTitle}
              </h2>
              <div className="mt-6 grid gap-6 md:grid-cols-3">
                {about.team.map((member) => (
                  <div
                    key={member.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 font-display text-sm font-bold text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300">
                      {member.name
                        .split(" ")
                        .map((w) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                      {member.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[#4F46E5] dark:text-indigo-400">
                      {isFr ? member.roleFr : member.roleEn}
                    </p>
                    <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{member.location}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div id="roadmap" className="scroll-mt-24">
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white">
              {copy.about.roadmapTitle}
            </h2>
            <ol className="relative mt-6 space-y-5 pl-6 before:absolute before:bottom-3 before:left-[7px] before:top-3 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
              {copy.about.roadmap.map((item) => (
                <li
                  key={item.phase}
                  className="relative rounded-2xl border border-slate-200/90 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/80"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[22px] top-7 h-3 w-3 rounded-full border-2 border-white bg-[#4F46E5] ring-1 ring-indigo-200 dark:border-[#0B1020] dark:ring-indigo-900"
                  />
                  <p className="font-mono text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                    {item.phase} · {item.status}
                  </p>
                  <h3 className="mt-1.5 font-display text-base font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {about && about.changelog.length > 0 && (
            <div id="changelog" className="scroll-mt-24">
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white">
                {copy.about.changelogTitle}
              </h2>
              <div className="mt-6 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/80">
                {about.changelog.map((rel) => (
                  <div key={rel.version} className="p-6">
                    <p className="font-mono text-xs font-bold text-[#4F46E5] tabular-nums dark:text-indigo-400">
                      v{rel.version} · {rel.date}
                    </p>
                    <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {(isFr ? rel.notesFr : rel.notesEn).map((note) => (
                        <li key={note} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                          <span>{note}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
};

export const ContactPage: React.FC = () => {
  const { state, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);

  usePageSeo({
    title: copy.seo.contact.title,
    description: copy.seo.contact.description,
    path: "/contact",
    language: state.language,
  });

  useEffect(() => {
    trackEvent("pageview", { page: "contact", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);

  return (
    <PublicShell>
      <section className="border-b border-slate-200 bg-slate-50 py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            {copy.contact.title}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {copy.contact.subtitle}
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContactFormCard />
          </div>

          <div className="space-y-6 lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/80">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {copy.contact.directTitle}
              </h2>
              <div className="mt-4 space-y-4">
                {(state.supportContacts || []).map((c) => (
                  <div
                    key={c.id}
                    className="space-y-2 border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 dark:border-slate-800"
                  >
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</p>
                    <p className="text-xs text-slate-500">{isFr ? c.roleFr : c.role}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {c.whatsapp && (
                        <a
                          href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      )}
                      {c.email && (
                        <a
                          href={`mailto:${c.email}`}
                          className="inline-flex min-h-[36px] max-w-full items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          <span className="break-all">{c.email}</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900/50">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {copy.contact.coverageTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {copy.contact.coverageBody}
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
};

export const LegalPage: React.FC<{ variant: "privacy" | "terms" | "cookies" }> = ({ variant }) => {
  const { state, goBack, navigate, showToast } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const showcase = usePublicShowcase(state.language, false);
  const aboutLegal = showcase.about?.legal || state.aboutMetadata?.legal;
  const [consent, setConsent] = useState<CookieConsentValue | null>(() => getCookieConsent());

  useEffect(() => {
    const onChange = () => setConsent(getCookieConsent());
    window.addEventListener(COOKIE_CONSENT_EVENT, onChange);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, onChange);
  }, []);

  const meta =
    variant === "privacy"
      ? {
          seo: copy.seo.privacy,
          path: "/privacy",
          title: copy.legal.privacyTitle,
          sections: copy.legal.privacySections,
          backendSummary: aboutLegal
            ? isFr
              ? aboutLegal.privacyPolicyFr
              : aboutLegal.privacyPolicyEn
            : "",
        }
      : variant === "terms"
        ? {
            seo: copy.seo.terms,
            path: "/terms",
            title: copy.legal.termsTitle,
            sections: copy.legal.termsSections,
            backendSummary: aboutLegal
              ? isFr
                ? aboutLegal.termsOfServiceFr
                : aboutLegal.termsOfServiceEn
              : "",
          }
        : {
            seo: copy.seo.cookies,
            path: "/cookies",
            title: copy.legal.cookiesTitle,
            sections: copy.legal.cookiesSections,
            backendSummary: aboutLegal
              ? isFr
                ? aboutLegal.cookiesNoticeFr
                : aboutLegal.cookiesNoticeEn
              : "",
          };

  usePageSeo({
    title: meta.seo.title,
    description: meta.seo.description,
    path: meta.path,
    language: state.language,
  });

  useEffect(() => {
    trackEvent("pageview", { page: variant, lang: state.language });
  }, [state.language, variant]);

  const applyConsent = (value: "accepted" | "essential_only" | "reset") => {
    if (value === "reset") {
      resetCookieConsent();
      setConsent(null);
      showToast(isFr ? "Préférences réinitialisées" : "Preferences reset", "info");
      return;
    }
    setCookieConsent(value);
    setConsent(value);
    showToast(
      value === "accepted"
        ? isFr
          ? "Mesure d'audience anonymisée activée"
          : "Privacy-friendly analytics enabled"
        : isFr
          ? "Cookies essentiels uniquement"
          : "Essential cookies only",
      "success"
    );
  };

  return (
    <PublicShell>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => (state.isAuthenticated ? goBack() : navigate("/"))}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>
              {state.isAuthenticated
                ? isFr
                  ? "Retour à l'application"
                  : "Back to App"
                : isFr
                  ? "Retour à l'accueil"
                  : "Back to Home"}
            </span>
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {isFr
              ? "Document légal MINDORA · Support : support@mindora.dev"
              : "MINDORA Legal Notice · Support: support@mindora.dev"}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
              {meta.title}
            </h1>
            <p className="mt-2 text-xs text-slate-500">{copy.legal.lastUpdated}</p>
          </div>
          {variant !== "cookies" && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 print:hidden dark:border-slate-700 dark:text-slate-200"
            >
              <FileDown className="h-4 w-4" />
              <span>{copy.legal.downloadPdf}</span>
            </button>
          )}
        </div>

        {variant === "cookies" && (
          <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-900 dark:bg-indigo-950/30">
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {isFr ? "Gérer mes préférences de cookies" : "Manage your cookie preferences"}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {isFr ? "Statut actuel : " : "Current status: "}
              <span className="font-semibold">
                {consent === "accepted"
                  ? isFr
                    ? "Essentiels + mesure d'audience anonymisée"
                    : "Essential + privacy-friendly analytics"
                  : consent === "essential_only"
                    ? isFr
                      ? "Essentiels uniquement"
                      : "Essential only"
                    : isFr
                      ? "En attente de choix"
                      : "Not set yet"}
              </span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyConsent("accepted")}
                className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold transition ${
                  consent === "accepted"
                    ? "bg-[#4F46E5] text-white"
                    : "border border-indigo-300 bg-white text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                }`}
              >
                {isFr ? "Accepter la mesure d'audience" : "Accept analytics"}
              </button>
              <button
                type="button"
                onClick={() => applyConsent("essential_only")}
                className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold transition ${
                  consent === "essential_only"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                }`}
              >
                {isFr ? "Essentiels uniquement" : "Essential only"}
              </button>
              <button
                type="button"
                onClick={() => applyConsent("reset")}
                className="min-h-[44px] rounded-xl px-3 text-xs font-semibold text-slate-600 underline hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                {isFr ? "Réafficher la bannière" : "Show banner again"}
              </button>
            </div>
          </div>
        )}

        {meta.backendSummary && (
          <p className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {meta.backendSummary}
          </p>
        )}

        <div className="mt-8 space-y-8">
          {meta.sections.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {sec.heading}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {sec.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </PublicShell>
  );
};

export const ReviewsPage: React.FC = () => {
  const { state, navigate, refreshPublicSiteData } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const reviews = state.publicReviews || [];

  usePageSeo({
    title: `${copy.reviews.title} — MINDORA`,
    description: copy.reviews.subtitle,
    path: "/reviews",
    language: state.language,
  });

  useEffect(() => {
    trackEvent("pageview", { page: "reviews", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);

  const avg =
    reviews.length > 0
      ? (reviews.reduce((s, r) => s + (Number(r.rating) || 0), 0) / reviews.length).toFixed(1)
      : null;

  return (
    <PublicShell>
      <section className="py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                {copy.reviews.title}
              </h1>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
                {copy.reviews.subtitle}
              </p>
            </div>
            {avg && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900">
                <p className="font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                  {avg} / 5
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {reviews.length} {copy.reviews.countLabel}
                </p>
              </div>
            )}
          </div>

          {reviews.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50/80 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/70">
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {copy.reviews.emptyTitle}
              </p>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {copy.reviews.emptyDescription}
              </p>
              <button
                type="button"
                onClick={() => navigate("/download")}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-xs font-semibold text-white hover:bg-[#4338CA]"
              >
                <Download className="h-4 w-4" />
                <span>{copy.nav.download}</span>
              </button>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/80"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-amber-500 tabular-nums">
                      {"★".repeat(Math.max(1, Math.min(5, Math.round(rev.rating))))}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      “{rev.comment}”
                    </p>
                  </div>
                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">{rev.userName}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {[rev.school, rev.city].filter(Boolean).join(" · ") || rev.level}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                      {rev.createdAt}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="mt-12 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6 text-center dark:border-indigo-900 dark:bg-indigo-950/30">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {isFr
                ? "Envie de tester MINDORA sur votre téléphone ?"
                : "Ready to try MINDORA on your phone?"}
            </p>
            <button
              type="button"
              onClick={() => navigate("/download")}
              className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-xs font-semibold text-white hover:bg-[#4338CA]"
            >
              <Download className="h-4 w-4" />
              <span>{copy.nav.download}</span>
            </button>
          </div>
        </div>
      </section>
    </PublicShell>
  );
};

export const NotFoundPage: React.FC = () => {
  const { state, navigate } = useMindora();
  const copy = siteStrings(state.language);

  usePageSeo({
    title: copy.seo.notFound.title,
    description: copy.seo.notFound.description,
    path: "/404",
    language: state.language,
  });

  return (
    <PublicShell>
      <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
        <svg viewBox="0 0 180 120" className="h-28 w-44 text-indigo-50 dark:text-slate-900" aria-hidden="true">
          <rect x="14" y="18" width="152" height="84" rx="18" fill="currentColor" stroke="rgba(99,102,241,0.22)" strokeWidth="1.5" />
          <path d="M52 72 L72 44 L92 72" stroke="#6366F1" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="118" cy="58" r="14" stroke="#818CF8" strokeWidth="6" fill="none" />
        </svg>
        <p className="mt-4 font-mono text-sm font-bold text-[#4F46E5] tabular-nums">
          {copy.notFound.code}
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
          {copy.notFound.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {copy.notFound.description}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="h-11 rounded-xl bg-[#4F46E5] px-5 text-sm font-semibold text-white hover:bg-[#4338CA]"
          >
            {copy.notFound.backHome}
          </button>
          <button
            type="button"
            onClick={() => navigate("/features")}
            className="h-11 rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
          >
            {copy.notFound.browseFeatures}
          </button>
        </div>
      </div>
    </PublicShell>
  );
};

export const NewsListPage: React.FC = () => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const showcase = usePublicShowcase(state.language, true);
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");

  usePageSeo({
    title: isFr ? "Actualités & Conseils | MINDORA" : "News & Exam Tips | MINDORA",
    description: isFr
      ? "Mises à jour produit, conseils de révision et actualités examens MINDORA."
      : "Product updates, study tips, and exam news from MINDORA.",
    path: "/news",
    language: state.language,
  });

  useEffect(() => {
    trackEvent("pageview", { page: "news", lang: state.language });
  }, [state.language]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return showcase.news.filter((a) => {
      if (category !== "All" && a.category !== category) return false;
      if (!q) return true;
      return `${a.titleFr} ${a.titleEn} ${a.excerptFr} ${a.excerptEn} ${a.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [category, query, showcase.news]);

  return (
    <PublicShell>
      <section className="border-b border-slate-200 bg-slate-50 py-14 dark:border-slate-800 dark:bg-slate-900/40 lg:py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            {isFr ? "Actualités & Conseils" : "News & Exam Tips"}
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            {isFr
              ? "Annonces officielles, guides de méthode et nouveautés de l'app mobile."
              : "Official announcements, study guides, and mobile app releases."}
          </p>
        </div>
      </section>

      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {["All", "Release", "Exam", "Community", "Tip"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[44px] rounded-xl px-4 text-xs font-semibold transition ${
                    category === cat
                      ? "bg-[#4F46E5] text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  }`}
                >
                  {cat === "All" ? (isFr ? "Tout" : "All") : cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isFr ? "Rechercher un article..." : "Search articles..."}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#4F46E5] dark:border-slate-800 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-6 py-12 text-center dark:border-slate-800 dark:bg-slate-900/70">
              <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {isFr ? "Aucun article publié pour le moment" : "No published articles yet"}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {isFr
                  ? "Les annonces et conseils publiés depuis la console Admin apparaîtront ici automatiquement."
                  : "Updates published from the Admin Showcase console will appear here automatically."}
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => navigate(`/news/${article.slug}`)}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 text-left transition duration-200 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700"
                >
                  <div className="space-y-3">
                    <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      <span className="font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        {article.category}
                      </span>
                      <span className="mx-2 text-slate-300 dark:text-slate-700">·</span>
                      <span>{article.publishedAt}</span>
                    </p>
                    <h2 className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-white">
                      {isFr ? article.titleFr : article.titleEn}
                    </h2>
                    <p className="line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {isFr ? article.excerptFr : article.excerptEn}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                    <span>{isFr ? "Lire l'article" : "Read article"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </PublicShell>
  );
};

export const NewsDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { state, navigate } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const showcase = usePublicShowcase(state.language, false);

  const article = useMemo(
    () => showcase.news.find((a) => a.slug === slug || a.id === slug) || null,
    [showcase.news, slug]
  );

  const related = useMemo(
    () => showcase.news.filter((a) => a.slug !== slug && a.id !== slug).slice(0, 3),
    [showcase.news, slug]
  );

  usePageSeo({
    title: article
      ? `${isFr ? article.titleFr : article.titleEn} | MINDORA`
      : isFr
        ? "Article | MINDORA"
        : "Article | MINDORA",
    description: article ? (isFr ? article.excerptFr : article.excerptEn) : "",
    path: `/news/${slug}`,
    language: state.language,
  });

  if (!article) {
    return (
      <PublicShell>
        <div className="mx-auto max-w-2xl px-4 py-24 text-center">
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            {showcase.loaded
              ? isFr
                ? "Article introuvable"
                : "Article not found"
              : isFr
                ? "Chargement..."
                : "Loading..."}
          </h1>
          <button
            type="button"
            onClick={() => navigate("/news")}
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-sm font-semibold text-white hover:bg-[#4338CA]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{isFr ? "Retour aux actualités" : "Back to News"}</span>
          </button>
        </div>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <article className="mx-auto max-w-[68ch] space-y-6 px-4 py-14 sm:px-6 lg:py-20">
        <button
          type="button"
          onClick={() => navigate("/news")}
          className="inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold text-[#4F46E5] hover:underline dark:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{isFr ? "Toutes les actualités" : "All news"}</span>
        </button>

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
          <span className="font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {article.category}
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span>{article.publishedAt}</span>
          {article.authorName && (
            <>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="font-sans">{article.authorName}</span>
            </>
          )}
        </p>

        <h1 className="font-display text-3xl font-extrabold tracking-[-0.025em] text-slate-900 dark:text-white sm:text-4xl">
          {isFr ? article.titleFr : article.titleEn}
        </h1>

        {(isFr ? article.excerptFr : article.excerptEn) && (
          <p className="text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            {isFr ? article.excerptFr : article.excerptEn}
          </p>
        )}

        <div className="border-t border-slate-200 pt-7 dark:border-slate-800">
          <p className="whitespace-pre-wrap text-base leading-[1.85] text-slate-800 dark:text-slate-200">
            {isFr ? article.contentFr : article.contentEn}
          </p>
        </div>

        {related.length > 0 && (
          <div className="border-t border-slate-200 pt-8 dark:border-slate-800">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {isFr ? "À lire aussi" : "Related articles"}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {related.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => navigate(`/news/${r.slug}`)}
                  className="rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="font-mono text-[11px] text-slate-400">{r.publishedAt}</p>
                  <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {isFr ? r.titleFr : r.titleEn}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </article>
    </PublicShell>
  );
};
