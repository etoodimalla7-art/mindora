import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Download,
  MessageSquarePlus,
  ShieldCheck,
  Smartphone,
  Star,
} from "lucide-react";
import { FaFacebookF, FaInstagram, FaTiktok, FaWhatsapp, FaYoutube } from "react-icons/fa6";
import { useI18n } from "../i18n";
import {
  fetchPublicPlans,
  fetchPublicReviews,
  fetchPublicSettings,
  PublicPlan,
  PublicReview,
  PublicSettings,
  submitPublicReview,
  subscribeNewsletter,
} from "../lib/api";
import { trackSiteEvent } from "../lib/analytics";
import { PhoneMockups } from "../components/PhoneMockups";
import { QrCodeSvg } from "../components/QrCodeSvg";

export function HomePage() {
  const { dict, locale } = useI18n();
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [plans, setPlans] = useState<PublicPlan[]>([]);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [avgRating, setAvgRating] = useState<number | null>(null);

  // Review submission form
  const [revName, setRevName] = useState("");
  const [revTrack, setRevTrack] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState("");
  const [revBusy, setRevBusy] = useState(false);
  const [revMsg, setRevMsg] = useState<string | null>(null);
  const [revErr, setRevErr] = useState<string | null>(null);

  // iOS waitlist form
  const [iosEmail, setIosEmail] = useState("");
  const [iosBusy, setIosBusy] = useState(false);
  const [iosDone, setIosDone] = useState<string | null>(null);
  const [iosErr, setIosErr] = useState<string | null>(null);

  useEffect(() => {
    fetchPublicSettings().then(setSettings);
    fetchPublicPlans().then(setPlans);
    fetchPublicReviews().then((data) => {
      setReviews(data.items);
      setAvgRating(data.average_rating);
    });
  }, []);

  const apkUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/app-release.apk`
      : "https://mindora.dev/app-release.apk";

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevBusy(true);
    setRevErr(null);
    setRevMsg(null);
    try {
      await submitPublicReview({
        author_name: revName,
        track: revTrack,
        rating: revRating,
        comment: revComment,
      });
      trackSiteEvent("review_submit", "/", { rating: revRating });
      setRevMsg(dict.reviewsSection.successMsg);
      setRevName("");
      setRevTrack("");
      setRevRating(5);
      setRevComment("");
    } catch (err) {
      setRevErr(err instanceof Error ? err.message : String(err));
    } finally {
      setRevBusy(false);
    }
  };

  const handleIosWaitlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!iosEmail.trim()) return;
    setIosBusy(true);
    setIosErr(null);
    setIosDone(null);
    try {
      await subscribeNewsletter({
        email: iosEmail.trim(),
        source: "ios_waitlist",
        locale,
      });
      trackSiteEvent("ios_waitlist", "/", { locale });
      setIosDone(dict.downloadSection.iosWaitlistSuccess);
      setIosEmail("");
    } catch (err) {
      setIosErr(err instanceof Error ? err.message : String(err));
    } finally {
      setIosBusy(false);
    }
  };

  const pricingCards =
    plans.length > 0
      ? plans.slice(0, 2).map((p) => ({
          code: p.code,
          name: p.name,
          priceLabel: `${p.amount_minor.toLocaleString()} ${p.currency}`,
          cycleLabel: p.billing_cycle,
          features: Array.isArray(p.features)
            ? p.features
            : Object.entries(p.features || {}).map(([k, v]) => `${k}: ${String(v)}`),
        }))
      : dict.pricing.fallbackPlans.map((p) => ({
          code: p.code,
          name: p.name,
          priceLabel: `${p.price_xaf.toLocaleString()} XAF`,
          cycleLabel: `${p.duration_days}d`,
          features: p.features,
        }));

  return (
    <div className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
      {/* L1 & L2 — Hero Split + Interactive Phone Mockups */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="text-xs font-mono-code font-semibold tracking-wide" style={{ color: "var(--brand)" }}>
              {dict.hero.badge}
            </div>

            <h1 className="text-[clamp(2.25rem,4vw,3.5rem)] font-extrabold tracking-tight leading-[1.08] max-w-2xl">
              {dict.hero.title}
            </h1>

            <p className="text-base sm:text-lg leading-relaxed max-w-2xl" style={{ color: "var(--text-secondary)" }}>
              {dict.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="/app-release.apk"
                download="mindora-release.apk"
                onClick={() => trackSiteEvent("apk_download", "/", { source: "hero" })}
                className="inline-flex items-center gap-2 px-6 min-h-12 rounded-lg text-sm font-semibold shadow-sm transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{dict.hero.downloadCta}</span>
              </a>

              <a
                href="#download"
                onClick={() => trackSiteEvent("cta_click", "/", { cta: "google_play_notice" })}
                className="inline-flex items-center gap-2 px-5 min-h-12 rounded-lg text-sm font-semibold border whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-subtle)",
                  color: "var(--text-secondary)",
                }}
              >
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>{dict.hero.playStoreCta}</span>
              </a>

              <Link
                to="/features"
                onClick={() => trackSiteEvent("cta_click", "/", { cta: "explore_modules" })}
                className="inline-flex items-center gap-1.5 px-4 min-h-12 text-sm font-semibold whitespace-nowrap shrink-0 hover:underline underline-offset-4"
                style={{ color: "var(--brand)" }}
              >
                <span>{dict.hero.exploreCta}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>

            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {dict.hero.playStoreNote}
            </p>

            {settings?.maintenance?.enabled && (
              <div
                className="p-3.5 rounded-lg border text-xs"
                style={{
                  backgroundColor: "var(--accent-soft)",
                  borderColor: "var(--accent)",
                  color: "var(--accent)",
                }}
              >
                {settings.maintenance.message}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <PhoneMockups />
          </div>
        </div>

        {/* 4-column Factual Capability Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-16">
          {dict.capabilities.map((cap) => (
            <div
              key={cap.title}
              className="p-5 rounded-xl border"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <div className="text-sm font-bold" style={{ color: "var(--brand)" }}>
                {cap.title}
              </div>
              <div className="text-xs sm:text-sm mt-1.5 leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {cap.desc}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* L3 — 3-Step How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl mb-10 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold">{dict.howItWorks.title}</h2>
          <p className="text-sm sm:text-base" style={{ color: "var(--text-secondary)" }}>
            {dict.howItWorks.subtitle}
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {dict.howItWorks.steps.map((step) => (
            <div
              key={step.num}
              className="p-6 rounded-xl border space-y-3"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <div className="text-sm font-mono-code font-bold" style={{ color: "var(--brand)" }}>
                {step.num}
              </div>
              <h3 className="text-base font-bold">{step.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* L4 — Zig-Zag Features Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold">{dict.zigzag.title}</h2>
            <p className="text-sm sm:text-base" style={{ color: "var(--text-secondary)" }}>
              {dict.zigzag.subtitle}
            </p>
          </div>
          <Link
            to="/features"
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline underline-offset-4"
            style={{ color: "var(--brand)" }}
          >
            <span>{dict.hero.exploreCta}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>

        <div className="space-y-12">
          {dict.zigzag.items.map((item, idx) => {
            const reverse = idx % 2 === 1;
            return (
              <div
                key={item.title}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                <div className={`lg:col-span-6 space-y-4 ${reverse ? "lg:order-2" : ""}`}>
                  <div className="text-xs font-mono-code font-semibold" style={{ color: "var(--brand)" }}>
                    {item.kicker}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold">{item.title}</h3>
                  <p className="text-sm sm:text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    {item.desc}
                  </p>
                  <ul className="space-y-2 pt-1">
                    {item.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5 text-sm">
                        <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--success)" }} />
                        <span style={{ color: "var(--text-secondary)" }}>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div
                  className={`lg:col-span-6 p-6 rounded-xl border space-y-3 ${reverse ? "lg:order-1" : ""}`}
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                >
                  <div className="flex items-center justify-between text-xs font-mono-code" style={{ color: "var(--text-muted)" }}>
                    <span>{dict.brand}</span>
                    <span>{item.kicker}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {item.bullets.map((b, bi) => (
                      <div
                        key={b}
                        className={`p-4 rounded-lg border text-xs leading-relaxed ${bi === 0 ? "sm:col-span-2" : ""}`}
                        style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                      >
                        <div className="font-mono-code text-[11px] mb-1" style={{ color: "var(--brand)" }}>
                          0{bi + 1}.
                        </div>
                        <div className="font-medium">{b}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* L5 — DB-Backed Student Reviews (ZERO fake hardcoded reviews) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold">{dict.reviewsSection.title}</h2>
            <p className="text-sm sm:text-base" style={{ color: "var(--text-secondary)" }}>
              {dict.reviewsSection.subtitle}
            </p>
          </div>
          {avgRating !== null && reviews.length > 0 && (
            <div className="text-sm font-mono-code font-semibold tabular-nums" style={{ color: "var(--brand)" }}>
              {avgRating.toFixed(1)} / 5 · {reviews.length}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Reviews List or Explicit Empty State */}
          <div className="lg:col-span-7">
            {reviews.length === 0 ? (
              <div
                className="p-8 rounded-xl border text-center space-y-2"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <MessageSquarePlus className="w-7 h-7 mx-auto" style={{ color: "var(--brand)" }} />
                <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                  {dict.reviewsSection.emptyState}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="p-5 rounded-xl border space-y-3"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm">{rev.author_name}</div>
                        <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                          {rev.track}
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 font-mono-code text-xs" style={{ color: "var(--accent)" }}>
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span className="tabular-nums">{rev.rating}/5</span>
                      </div>
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                      {rev.comment}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Submit a Review Form */}
          <form
            onSubmit={handleReviewSubmit}
            className="lg:col-span-5 p-6 rounded-xl border space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <h3 className="text-base font-bold">{dict.reviewsSection.formTitle}</h3>

            <div>
              <label htmlFor="rev-name" className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.reviewsSection.nameLabel}
              </label>
              <input
                id="rev-name"
                required
                minLength={2}
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rev-track" className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                  {dict.reviewsSection.trackLabel}
                </label>
                <input
                  id="rev-track"
                  required
                  minLength={2}
                  value={revTrack}
                  onChange={(e) => setRevTrack(e.target.value)}
                  className="w-full px-3 min-h-12 rounded-lg border text-sm"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                />
              </div>

              <div>
                <span className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                  {dict.reviewsSection.ratingLabel}
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRevRating(star)}
                      aria-label={`${star} / 5`}
                      className="flex-1 min-h-12 rounded-lg border flex items-center justify-center text-xs font-mono-code font-semibold cursor-pointer"
                      style={{
                        backgroundColor: revRating === star ? "var(--brand)" : "var(--bg-elevated)",
                        borderColor: revRating === star ? "var(--brand)" : "var(--border-subtle)",
                        color: revRating === star ? "var(--brand-on)" : "var(--text-secondary)",
                      }}
                    >
                      {star}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="rev-comment" className="block text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.reviewsSection.commentLabel}
              </label>
              <textarea
                id="rev-comment"
                required
                minLength={10}
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>

            <button
              type="submit"
              disabled={revBusy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 min-h-12 rounded-lg text-sm font-semibold cursor-pointer"
              style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
            >
              <span>{revBusy ? dict.reviewsSection.submitting : dict.reviewsSection.submitCta}</span>
            </button>

            {revMsg && (
              <div role="status" className="text-xs flex items-center gap-1.5" style={{ color: "var(--success)" }}>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{revMsg}</span>
              </div>
            )}
            {revErr && (
              <div role="alert" className="text-xs" style={{ color: "var(--danger)" }}>
                {revErr}
              </div>
            )}
          </form>
        </div>
      </section>

      {/* L6 — Pricing Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold">{dict.pricing.title}</h2>
            <p className="text-sm sm:text-base" style={{ color: "var(--text-secondary)" }}>
              {dict.pricing.subtitle}
            </p>
          </div>
          <Link
            to="/pricing"
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline underline-offset-4"
            style={{ color: "var(--brand)" }}
          >
            <span>{dict.nav.pricing}</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            className="p-6 rounded-xl border flex flex-col justify-between space-y-5"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="space-y-3">
              <h3 className="font-bold text-base">{dict.pricing.freeTitle}</h3>
              <div className="flex items-baseline gap-1 font-mono-code">
                <span className="text-2xl font-extrabold">{dict.pricing.freePrice}</span>
                <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  {dict.pricing.freePeriod}
                </span>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm">
                {dict.pricing.freeFeatures.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--success)" }} />
                    <span style={{ color: "var(--text-secondary)" }}>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <a
              href="/app-release.apk"
              download="mindora-release.apk"
              onClick={() => trackSiteEvent("apk_download", "/", { source: "pricing_free" })}
              className="inline-flex items-center justify-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold border"
              style={{ borderColor: "var(--border-strong)" }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{dict.nav.downloadApk}</span>
            </a>
          </div>

          {pricingCards.map((plan, idx) => (
            <div
              key={plan.code}
              className="p-6 rounded-xl border flex flex-col justify-between space-y-5"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: idx === 0 ? "var(--brand)" : "var(--border-subtle)",
              }}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-base">{plan.name}</h3>
                  {idx === 0 && (
                    <span className="text-xs font-mono-code font-semibold" style={{ color: "var(--brand)" }}>
                      {dict.pricing.popularBadge}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1 font-mono-code">
                  <span className="text-2xl font-extrabold">{plan.priceLabel}</span>
                  <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    / {plan.cycleLabel}
                  </span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm">
                  {plan.features.map((f) => (
                    <li key={String(f)} className="flex items-start gap-2">
                      <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--brand)" }} />
                      <span style={{ color: "var(--text-secondary)" }}>{String(f)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="/app-release.apk"
                download="mindora-release.apk"
                onClick={() => trackSiteEvent("apk_download", "/", { source: `pricing_${plan.code}` })}
                className="inline-flex items-center justify-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{dict.pricing.proCta}</span>
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* L7 — Download Hub + QR Code + iOS Waitlist */}
      <section id="download" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold">{dict.downloadSection.title}</h2>
          <p className="text-sm sm:text-base" style={{ color: "var(--text-secondary)" }}>
            {dict.downloadSection.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Android APK + QR Code */}
          <div
            className="p-6 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono-code font-semibold" style={{ color: "var(--brand)" }}>
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{dict.downloadSection.androidTitle}</span>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {dict.downloadSection.androidDesc}
              </p>
              <a
                href="/app-release.apk"
                download="mindora-release.apk"
                onClick={() => trackSiteEvent("apk_download", "/", { source: "download_hub" })}
                className="inline-flex items-center gap-2 px-5 min-h-12 rounded-lg text-sm font-semibold whitespace-nowrap"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{dict.downloadSection.androidButton}</span>
              </a>
            </div>

            <div className="flex flex-col items-center gap-2 shrink-0">
              <QrCodeSvg value={apkUrl} label={dict.downloadSection.qrLabel} size={136} />
              <span className="text-[11px] max-w-[148px] text-center" style={{ color: "var(--text-muted)" }}>
                {dict.downloadSection.qrCaption}
              </span>
            </div>
          </div>

          {/* iOS Coming Soon + Waitlist */}
          <div
            className="p-6 rounded-xl border space-y-4 flex flex-col justify-between"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold">{dict.downloadSection.iosTitle}</h3>
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="px-3.5 min-h-12 rounded-lg text-xs font-semibold border opacity-60 cursor-not-allowed whitespace-nowrap shrink-0"
                  style={{ borderColor: "var(--border-strong)", color: "var(--text-muted)" }}
                >
                  {dict.downloadSection.iosButtonDisabled}
                </button>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {dict.downloadSection.iosDesc}
              </p>
            </div>

            <form onSubmit={handleIosWaitlist} className="space-y-2.5">
              <label htmlFor="ios-waitlist-email" className="block text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
                {dict.downloadSection.iosWaitlistLabel}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="ios-waitlist-email"
                  type="email"
                  required
                  value={iosEmail}
                  onChange={(e) => setIosEmail(e.target.value)}
                  placeholder={dict.downloadSection.iosWaitlistPlaceholder}
                  className="flex-1 px-3 min-h-12 rounded-lg border text-sm"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                />
                <button
                  type="submit"
                  disabled={iosBusy}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-12 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
                >
                  <Bell className="w-3.5 h-3.5 shrink-0" />
                  <span>{dict.downloadSection.iosWaitlistButton}</span>
                </button>
              </div>
              {iosDone && (
                <div role="status" className="text-xs flex items-center gap-1.5" style={{ color: "var(--success)" }}>
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{iosDone}</span>
                </div>
              )}
              {iosErr && (
                <div role="alert" className="text-xs" style={{ color: "var(--danger)" }}>
                  {iosErr}
                </div>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* L8 — Social Channels Block (react-icons, ZERO fake phone numbers) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div
          className="p-8 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-6"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-xl font-bold">{dict.socialSection.title}</h2>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {dict.socialSection.subtitle}
            </p>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {dict.socialSection.whatsappNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/contact?channel=whatsapp"
              onClick={() => trackSiteEvent("social_click", "/", { network: "WhatsApp" })}
              className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg border text-xs font-semibold whitespace-nowrap"
              style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
            >
              <FaWhatsapp className="w-4 h-4 shrink-0" style={{ color: "var(--success)" }} />
              <span>{dict.socialSection.whatsapp}</span>
            </Link>

            {[
              { label: dict.socialSection.instagram, icon: FaInstagram, href: "https://instagram.com" },
              { label: dict.socialSection.youtube, icon: FaYoutube, href: "https://youtube.com" },
              { label: dict.socialSection.facebook, icon: FaFacebookF, href: "https://facebook.com" },
              { label: dict.socialSection.tiktok, icon: FaTiktok, href: "https://tiktok.com" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackSiteEvent("social_click", "/", { network: item.label })}
                  className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg border text-xs font-semibold whitespace-nowrap"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: "var(--brand)" }} />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
