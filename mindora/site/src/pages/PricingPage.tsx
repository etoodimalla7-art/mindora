import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Download } from "lucide-react";
import { useI18n } from "../i18n";
import { fetchPublicPlans, PublicPlan } from "../lib/api";

export function PricingPage() {
  const { dict } = useI18n();
  const [livePlans, setLivePlans] = useState<PublicPlan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublicPlans()
      .then((plans) => {
        if (active) setLivePlans(plans);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const paidPlans =
    livePlans.length > 0
      ? livePlans.map((p) => ({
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-12">
      <div className="max-w-2xl space-y-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold">{dict.pricing.title}</h1>
        <p className="text-base" style={{ color: "var(--text-secondary)" }}>
          {dict.pricing.subtitle}
        </p>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6" aria-busy="true">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="p-6 rounded-xl border space-y-4 animate-pulse"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
            >
              <div className="h-5 w-28 rounded" style={{ backgroundColor: "var(--bg-elevated)" }} />
              <div className="h-8 w-36 rounded" style={{ backgroundColor: "var(--bg-elevated)" }} />
              <div className="h-24 w-full rounded" style={{ backgroundColor: "var(--bg-elevated)" }} />
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          className="p-6 rounded-xl border flex flex-col justify-between space-y-6"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <div className="space-y-4">
            <h2 className="font-bold text-lg">{dict.pricing.freeTitle}</h2>
            <div className="flex items-baseline gap-1 font-mono-code">
              <span className="text-3xl font-extrabold">{dict.pricing.freePrice}</span>
              <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                {dict.pricing.freePeriod}
              </span>
            </div>
            <ul className="space-y-2.5 text-sm">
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
            className="w-full inline-flex items-center justify-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold border"
            style={{ borderColor: "var(--border-strong)" }}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{dict.nav.downloadApk}</span>
          </a>
        </div>

        {paidPlans.map((plan, idx) => (
          <div
            key={plan.code}
            className="p-6 rounded-xl border flex flex-col justify-between space-y-6"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: idx === 0 ? "var(--brand)" : "var(--border-subtle)",
            }}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-bold text-lg">{plan.name}</h2>
                {idx === 0 && (
                  <span className="text-xs font-mono-code font-semibold uppercase" style={{ color: "var(--brand)" }}>
                    {dict.pricing.popularBadge}
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-1 font-mono-code">
                <span className="text-3xl font-extrabold">{plan.priceLabel}</span>
                <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  / {plan.cycleLabel}
                </span>
              </div>
              <ul className="space-y-2.5 text-sm">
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
              className="w-full inline-flex items-center justify-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold"
              style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{dict.pricing.proCta}</span>
            </a>
          </div>
        ))}
      </div>

      <div
        className="p-6 rounded-xl border flex flex-wrap items-center justify-between gap-4"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div>
          <h3 className="font-bold text-lg">{dict.pricing.schoolTitle}</h3>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            {dict.pricing.schoolSubtitle}
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-5 min-h-12 rounded-lg text-xs font-semibold border"
          style={{ borderColor: "var(--border-strong)", color: "var(--brand)" }}
        >
          <span>{dict.pricing.schoolCta}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
