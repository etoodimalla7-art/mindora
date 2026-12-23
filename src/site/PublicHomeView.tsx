import React, { useEffect, useMemo, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  Download,
  FileText,
  Layers,
  MessageSquarePlus,
  Smartphone,
  Sparkles,
  Star,
  Swords,
  Timer,
  Trophy,
  UserPlus,
  Users,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, SubscriptionPlan } from "../types/mindora";
import { siteStrings, SiteFeatureItem } from "../i18n/site";
import { usePageSeo } from "../utils/seo";
import { trackEvent } from "../utils/analytics";
import { AppScreenshot, FEATURE_SCREENSHOT_MAP } from "./AppScreenshot";
import {
  ApkUnavailableModal,
  IosNotifyModal,
  PublicFooter,
  PublicNavbar,
  ReviewModal,
} from "./PublicLayout";
import { usePublicShowcase } from "./usePublicShowcase";

const FEATURE_ICONS: Record<SiteFeatureItem["mockupType"], React.ComponentType<{ className?: string }>> = {
  ai_tutor: Sparkles,
  past_papers: FileText,
  flashcards: Layers,
  mock_exams: Timer,
  planner: Calendar,
  study_groups: Users,
  progress: BarChart3,
  gamification: Swords,
  profile: UserPlus,
  support: MessageSquarePlus,
};

const STEP_ICONS = [UserPlus, Sparkles, Trophy];

export const PublicHomeView: React.FC = () => {
  const { state, navigate, refreshPublicSiteData, hasNativeApk } = useMindora();
  const showcase = usePublicShowcase(state.language, true);
  const isFr = state.language === AppLanguage.FR;
  const copy = siteStrings(state.language);
  const [iosModalOpen, setIosModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [apkModalOpen, setApkModalOpen] = useState(false);
  const [reviewSort, setReviewSort] = useState<"recent" | "highest" | "lowest">("recent");

  useEffect(() => {
    trackEvent("pageview", { page: "home", lang: state.language });
    refreshPublicSiteData();
  }, [refreshPublicSiteData, state.language]);

  const homeFeatures = copy.features.items.slice(0, 8);
  const plans: SubscriptionPlan[] =
    state.publicPlans.length > 0 ? state.publicPlans : state.settings.subscriptionPlans;
  const reviews = state.publicReviews || [];

  const reviewStats = useMemo(() => {
    const totalCount = reviews.length;
    const averageRating =
      totalCount > 0
        ? Math.round((reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / totalCount) * 10) / 10
        : 0;
    return { totalCount, averageRating };
  }, [reviews]);

  const sortedReviews = useMemo(() => {
    const list = [...reviews];
    if (reviewSort === "highest") {
      list.sort((a, b) => b.rating - a.rating || b.createdAt.localeCompare(a.createdAt));
    } else if (reviewSort === "lowest") {
      list.sort((a, b) => a.rating - b.rating || b.createdAt.localeCompare(a.createdAt));
    } else {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  }, [reviews, reviewSort]);

  const appSchema = useMemo(
    () => ({
      averageRating: reviewStats.averageRating,
      ratingCount: reviewStats.totalCount,
    }),
    [reviewStats.averageRating, reviewStats.totalCount]
  );

  usePageSeo({
    title: copy.seo.home.title,
    description: copy.seo.home.description,
    path: "/",
    language: state.language,
    image: "/screenshots/screenshot-01-dashboard.webp",
    appSchema,
  });

  const qrTargetUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${hasNativeApk ? "/app-release.apk" : "/download"}`
      : `https://mindora.dev${hasNativeApk ? "/app-release.apk" : "/download"}`;
  const playStoreUrl = showcase.settings?.playStoreUrl?.trim() || null;
  const appStoreUrl = showcase.settings?.appStoreUrl?.trim() || null;

  const scrollToFeatures = () => {
    const el = document.getElementById("home-features");
    if (el) el.scrollIntoView({ behavior: "smooth" });
    else navigate("/features");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-50">
        <PublicNavbar heroOverlay />

        {/* S1 — HERO SECTION */}
        <section className="relative overflow-hidden bg-[#0B1020] text-white">
          {/* Restrained radial indigo glow & 56px hairline grid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(62% 55% at 72% 40%, rgba(99, 102, 241, 0.24) 0%, rgba(79, 70, 229, 0.08) 45%, transparent 78%), radial-gradient(48% 44% at 15% 85%, rgba(99, 102, 241, 0.14) 0%, transparent 70%)",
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

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
            {/* Hero Copy */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6 lg:col-span-7"
            >
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-indigo-300">
                {copy.hero.kicker}
              </p>

              <h1
                className="font-display font-extrabold tracking-[-0.03em] text-white text-balance"
                style={{ fontSize: "clamp(2.35rem, 4.4vw, 3.85rem)", lineHeight: 1.07 }}
              >
                {copy.hero.title}
              </h1>

              <p className="max-w-[54ch] text-base leading-relaxed text-slate-300 sm:text-lg">
                {copy.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    trackEvent("apk_download_click", { source: "hero_download_page" });
                    navigate("/download");
                  }}
                  className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-white px-6 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-slate-100 sm:w-auto sm:min-w-[196px]"
                >
                  <Smartphone className="h-4 w-4 text-[#4F46E5]" />
                  <span>{copy.hero.ctaApk}</span>
                </button>

                <button
                  type="button"
                  onClick={scrollToFeatures}
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white transition hover:border-white/35 hover:bg-white/10"
                >
                  <span>{copy.hero.ctaFeatures}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => navigate("/reviews")}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300 transition hover:text-white"
                >
                  <span>{isFr ? "Voir les avis d'étudiants" : "Read student reviews"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>

            {/* Real App Screenshot Preview */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5"
            >
              <AppScreenshot
                src="/screenshots/screenshot-01-dashboard.webp"
                alt={
                  isFr
                    ? "Capture réelle du tableau de bord MINDORA sur mobile"
                    : "Real MINDORA mobile dashboard screenshot"
                }
                priority
                variant="dark"
                className="max-w-[285px] sm:max-w-[305px]"
              />
            </motion.div>
          </div>
        </section>

        {/* S2 — HOW IT WORKS (3 STEPS) */}
        <section
          id="how-it-works"
          className="border-b border-slate-200/80 bg-slate-50/75 py-20 dark:border-slate-800/80 dark:bg-slate-900/35 lg:py-28"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4 }}
              className="mx-auto max-w-2xl text-center"
            >
              <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-4xl text-balance">
                {copy.howItWorks.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
                {copy.howItWorks.subtitle}
              </p>
            </motion.div>

            <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-3">
              {copy.howItWorks.steps.map((step, idx) => {
                const StepIcon = STEP_ICONS[idx] || Sparkles;
                return (
                  <motion.div
                    key={step.number}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.4, delay: idx * 0.08 }}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-7 transition duration-200 hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-400">
                          <StepIcon className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                          {step.number} / 03
                        </span>
                      </div>

                      <h3 className="mt-6 font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                        {step.title}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {step.description}
                      </p>
                    </div>

                    {/* Clean hairline bottom strip instead of nested card */}
                    <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
                      {idx === 0 && (
                        <>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {isFr ? "Système : Francophone · BAC C" : "Track: Anglophone · GCE A-Level"}
                          </span>
                          <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                        </>
                      )}
                      {idx === 1 && (
                        <>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {isFr ? "Mode RAG Document + Fiches SM-2" : "Document RAG + SM-2 Cards"}
                          </span>
                          <Sparkles className="h-4 w-4 shrink-0 text-[#4F46E5] dark:text-indigo-400" />
                        </>
                      )}
                      {idx === 2 && (
                        <>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {isFr ? "Score Examen Blanc · Corrigé" : "Mock Exam Score · Rubric"}
                          </span>
                          <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
                        </>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-12 text-center">
              <button
                type="button"
                onClick={() => navigate("/how-it-works")}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 transition hover:border-[#4F46E5] hover:text-[#4F46E5] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
              >
                <span>{copy.howItWorks.viewAllCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* S3 — 8 FEATURES ZIG-ZAG */}
        <section id="home-features" className="py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4 }}
              className="mx-auto max-w-2xl text-center"
            >
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl text-balance">
                {copy.features.title}
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
                {copy.features.subtitle}
              </p>
            </motion.div>

            <div className="mt-10 divide-y divide-slate-200/80 dark:divide-slate-800/80">
              {homeFeatures.map((feat, idx) => {
                const Icon = FEATURE_ICONS[feat.mockupType] || Sparkles;
                const reverse = idx % 2 === 1;
                return (
                  <div
                    key={feat.id}
                    className="grid items-center gap-10 py-14 lg:grid-cols-12 lg:gap-16 lg:py-20"
                  >
                    <motion.div
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.4 }}
                      className={`space-y-5 lg:col-span-6 ${reverse ? "lg:order-2" : "lg:order-1"}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50/80 text-[#4F46E5] dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-400">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                          {String(idx + 1).padStart(2, "0")} / 08
                        </span>
                      </div>

                      <h3 className="font-display text-2xl font-bold tracking-[-0.02em] text-slate-900 dark:text-white sm:text-3xl">
                        {feat.title}
                      </h3>
                      <p className="max-w-[52ch] text-base leading-relaxed text-slate-600 dark:text-slate-400">
                        {feat.shortDesc}
                      </p>

                      <ul className="space-y-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300">
                        {feat.benefits.map((b) => (
                          <li key={b} className="flex items-start gap-2.5">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.25 }}
                      transition={{ duration: 0.4, delay: 0.06 }}
                      className={`lg:col-span-6 ${reverse ? "lg:order-1" : "lg:order-2"}`}
                    >
                      <div className="rounded-3xl border border-slate-200/80 bg-slate-50/90 px-6 py-10 sm:px-10 dark:border-slate-800 dark:bg-slate-900/60">
                        <AppScreenshot
                          src={FEATURE_SCREENSHOT_MAP[feat.mockupType].src}
                          alt={
                            isFr
                              ? FEATURE_SCREENSHOT_MAP[feat.mockupType].altFr
                              : FEATURE_SCREENSHOT_MAP[feat.mockupType].altEn
                          }
                          className="max-w-[270px] sm:max-w-[285px]"
                        />
                      </div>
                    </motion.div>
                  </div>
                );
              })}
            </div>

            <div className="mt-16 text-center">
              <button
                type="button"
                onClick={() => navigate("/features")}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#4F46E5] px-6 text-sm font-semibold text-[#4F46E5] transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
              >
                <span>{copy.features.viewAllCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>

        {/* S4 — TESTIMONIALS / REVIEWS (ZERO FABRICATED DATA) */}
        <section
          id="reviews"
          className="border-y border-slate-200/80 bg-slate-50/75 py-20 dark:border-slate-800/80 dark:bg-slate-900/35 lg:py-28"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
                  {copy.reviews.title}
                </h2>
                <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
                  {copy.reviews.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#4F46E5] px-5 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition hover:bg-[#4338CA]"
              >
                <MessageSquarePlus className="h-4 w-4" />
                <span>{copy.reviews.leaveReviewCta}</span>
              </button>
            </div>

            {reviewStats.totalCount > 0 && (
              <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                    <span className="font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
                      {reviewStats.averageRating.toFixed(1)}
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      / 5 · {copy.reviews.averageLabel}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                    {reviewStats.totalCount} {copy.reviews.countLabel}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Sort reviews">
                  {(
                    [
                      { id: "recent", label: copy.reviews.sortRecent },
                      { id: "highest", label: copy.reviews.sortHighest },
                      { id: "lowest", label: copy.reviews.sortLowest },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setReviewSort(opt.id)}
                      className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold transition ${
                        reviewSort === opt.id
                          ? "bg-[#4F46E5] text-white"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {showcase.testimonials.length > 0 && (
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {showcase.testimonials.slice(0, 6).map((t) => (
                  <article
                    key={t.id}
                    className="flex flex-col justify-between rounded-2xl border border-indigo-200/80 bg-white p-6 shadow-xs dark:border-indigo-900/50 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-center gap-1" aria-label={`${t.rating} / 5`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= t.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-200 dark:text-slate-700"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        “{isFr ? t.quoteFr : t.quoteEn}”
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{t.authorName}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {[t.roleOrExam, t.school, t.city].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        {isFr ? "Sélection" : "Featured"}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {sortedReviews.length === 0 && showcase.testimonials.length === 0 ? (
              <div className="mt-10 rounded-2xl border border-slate-200/90 bg-white px-6 py-12 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/80">
                <Star className="mx-auto h-7 w-7 text-amber-400" />
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {copy.reviews.emptyTitle}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {copy.reviews.emptyDescription}
                </p>
              </div>
            ) : sortedReviews.length > 0 ? (
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {sortedReviews.slice(0, 6).map((rev) => (
                  <article
                    key={rev.id}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-center gap-1" aria-label={`${rev.rating} / 5`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= rev.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-200 dark:text-slate-700"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        “{rev.comment}”
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {rev.userAvatarUrl ? (
                          <img
                            src={rev.userAvatarUrl}
                            alt={rev.userName}
                            width={36}
                            height={36}
                            referrerPolicy="no-referrer"
                            loading="lazy"
                            decoding="async"
                            className="h-9 w-9 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-display text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                            {rev.userInitials}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {rev.userName}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {[rev.school, rev.city].filter(Boolean).join(" · ") || rev.level}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                        {rev.createdAt}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        {/* S4b — PUBLISHED NEWS & TIPS (Live from /admin/showcase/news) */}
        {showcase.news.length > 0 && (
          <section className="py-16 lg:py-24">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {isFr ? "Actualités & Conseils" : "News & Exam Tips"}
                  </h2>
                  <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
                    {isFr
                      ? "Dernières mises à jour MINDORA et conseils pour réussir vos examens."
                      : "Latest MINDORA updates and practical tips to ace your exams."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/news")}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span>{isFr ? "Voir tous les articles" : "View all articles"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {showcase.news.slice(0, 3).map((article) => (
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
                      <h3 className="font-display text-lg font-bold leading-snug text-slate-900 dark:text-white">
                        {isFr ? article.titleFr : article.titleEn}
                      </h3>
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
            </div>
          </section>
        )}

        {/* S5 — PRICING SECTION */}
        <section id="pricing" className="py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl text-balance">
                {copy.pricing.title}
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
                {copy.pricing.subtitle}
              </p>
              <p className="mt-3 text-xs font-semibold text-[#4F46E5] dark:text-indigo-400">
                {copy.pricing.betaNotice}
              </p>
            </div>

            <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-3">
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
                    className={`flex flex-col justify-between rounded-2xl border p-7 transition duration-200 ${
                      isPopular
                        ? "border-slate-950 bg-slate-950 text-white shadow-xl dark:border-indigo-500/80 dark:bg-indigo-950/35"
                        : "border-slate-200/90 bg-white hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-slate-700"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`font-display text-xl font-bold ${
                            isPopular ? "text-white" : "text-slate-900 dark:text-white"
                          }`}
                        >
                          {isFr ? plan.nameFr : plan.name}
                        </h3>
                        {isPopular && (
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                            {copy.pricing.popularLabel}
                          </span>
                        )}
                      </div>

                      <div className="mt-5 flex items-baseline gap-1.5">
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
          </div>
        </section>

        {/* S6 — DOWNLOAD CTA SECTION */}
        <section className="px-4 pb-20 pt-4 sm:px-6 lg:px-8 lg:pb-24">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl border border-slate-800/80 bg-[#0B1020] px-6 py-14 text-white sm:px-10 lg:px-14 lg:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  "radial-gradient(58% 68% at 85% 50%, rgba(99, 102, 241, 0.22) 0%, transparent 72%)",
              }}
            />
            <div className="relative grid items-center gap-12 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <h2 className="font-display text-3xl font-extrabold tracking-[-0.02em] text-white sm:text-4xl text-balance">
                  {copy.download.title}
                </h2>
                <p className="max-w-[52ch] text-base leading-relaxed text-slate-300">
                  {copy.download.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {playStoreUrl ? (
                    <a
                      href={playStoreUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("apk_download_click", { store: "google_play", source: "home_cta" })}
                      className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-white px-6 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-slate-100 sm:w-auto sm:min-w-[200px]"
                    >
                      <Smartphone className="h-4 w-4 text-[#4F46E5]" />
                      <span>{copy.download.playStoreLabel}</span>
                    </a>
                  ) : (
                    <a
                      href="/app-release.apk"
                      download="mindora-app-release.apk"
                      onClick={(e) => {
                        trackEvent("apk_download_click", { source: "download_section", hasNativeApk });
                        if (!hasNativeApk) {
                          e.preventDefault();
                          setApkModalOpen(true);
                        }
                      }}
                      className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-white px-6 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-slate-100 sm:w-auto sm:min-w-[200px]"
                    >
                      <Download className="h-4 w-4 text-[#4F46E5]" />
                      <span>{copy.download.androidCta}</span>
                    </a>
                  )}

                  {appStoreUrl ? (
                    <a
                      href={appStoreUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackEvent("apk_download_click", { store: "app_store", source: "home_cta" })}
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/15"
                    >
                      <Smartphone className="h-4 w-4" />
                      <span>{copy.download.appStoreLabel}</span>
                    </a>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled
                        className="inline-flex h-12 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 text-sm font-semibold text-slate-300"
                      >
                        <Smartphone className="h-4 w-4" />
                        <span>{copy.download.iosCta}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIosModalOpen(true)}
                        className="inline-flex h-12 items-center justify-center whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/15"
                      >
                        {copy.download.iosNotifyCta}
                      </button>
                    </div>
                  )}
                </div>

                {/* QR Code card */}
                <div className="inline-flex flex-col items-start gap-4 rounded-2xl border border-white/15 bg-white/[0.04] p-4 sm:flex-row sm:items-center">
                  <div className="shrink-0 rounded-xl bg-white p-2">
                    <QRCodeSVG value={qrTargetUrl} size={92} level="M" />
                  </div>
                  <div className="max-w-xs space-y-1">
                    <p className="font-display text-sm font-bold text-white">
                      {copy.download.qrTitle}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-300">{copy.download.qrDesc}</p>
                    <button
                      type="button"
                      onClick={() => navigate("/download")}
                      className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-indigo-300 transition hover:text-white"
                    >
                      <span>{isFr ? "Voir la page /download" : "Open /download page"}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5">
                <AppScreenshot
                  src="/screenshots/screenshot-02-ai-tutor.webp"
                  alt={
                    isFr
                      ? "Capture réelle du Tuteur IA MINDORA sur mobile"
                      : "Real MINDORA AI Tutor mobile screenshot"
                  }
                  variant="dark"
                  className="max-w-[270px]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* S7 — FOOTER */}
        <PublicFooter />

        <IosNotifyModal open={iosModalOpen} onClose={() => setIosModalOpen(false)} />
        <ReviewModal open={reviewModalOpen} onClose={() => setReviewModalOpen(false)} />
        <ApkUnavailableModal open={apkModalOpen} onClose={() => setApkModalOpen(false)} />
      </div>
    </MotionConfig>
  );
};
