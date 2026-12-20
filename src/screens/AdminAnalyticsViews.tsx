import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  Clock,
  Download,
  Filter,
  ListChecks,
  PieChart,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  ANALYTICS_EVENT_NAMES,
  AdminAnalyticsEngagement,
  AdminAnalyticsFunnel,
  AdminAnalyticsOverview,
  AdminAnalyticsRetention,
  AnalyticsEventRecord,
  AnalyticsPeriod,
  AppLanguage,
  hasAdminPermission,
  isAdminRole,
} from "../types/mindora";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { EmptyState, MindoraCard, PageHeader } from "../components/MindoraComponents";
import { CardListSkeleton } from "../components/Skeletons";
import { AdminGuidingBanner } from "../components/AdminGuidingBanner";

const AdminAnalyticsGuard: React.FC<{
  onBack: () => void;
  onHome: () => void;
  isFr: boolean;
}> = ({ onBack, onHome, isFr }) => (
  <div className="space-y-6">
    <PageHeader title={isFr ? "Accès restreint" : "Admin Access Required"} onBack={onBack} />
    <EmptyState
      illustration="learn"
      title={isFr ? "Réservé aux administrateurs" : "Administrators Only"}
      description={
        isFr
          ? "Seuls les comptes administrateurs peuvent consulter les analytics produit."
          : "Only administrator accounts can view product analytics."
      }
      action={
        <button
          type="button"
          onClick={onHome}
          className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          {isFr ? "Retour à l'accueil" : "Back to Home"}
        </button>
      }
    />
  </div>
);

const FEATURE_COLORS = [
  "#4F46E5", // indigo-600
  "#10B981", // emerald-500
  "#F59E0B", // amber-500
  "#0EA5E9", // sky-500
  "#EC4899", // pink-500
];

function heatCellClass(pct: number): string {
  if (pct >= 70) return "bg-emerald-600 text-white dark:bg-emerald-500";
  if (pct >= 45) return "bg-emerald-400/80 text-slate-950 dark:bg-emerald-600/80 dark:text-white";
  if (pct >= 20) return "bg-indigo-200 text-indigo-950 dark:bg-indigo-700/70 dark:text-white";
  if (pct > 0) return "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200";
  return "bg-slate-100 text-slate-400 dark:bg-[#1E2433] dark:text-slate-500";
}

function formatEventTime(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 19).replace("T", " ");
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso.slice(0, 19);
  }
}

export const AdminAnalyticsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchAnalyticsOverview,
    adminFetchAnalyticsRetention,
    adminFetchAnalyticsFunnel,
    adminFetchAnalyticsEngagement,
    adminDownloadAnalyticsCsv,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "analytics.read");

  const [period, setPeriod] = useState<AnalyticsPeriod>("7d");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<"events" | "users" | null>(null);
  const [overview, setOverview] = useState<AdminAnalyticsOverview | null>(null);
  const [retention, setRetention] = useState<AdminAnalyticsRetention | null>(null);
  const [funnel, setFunnel] = useState<AdminAnalyticsFunnel | null>(null);
  const [engagement, setEngagement] = useState<AdminAnalyticsEngagement | null>(null);

  const loadAll = useCallback(
    async (selectedPeriod: AnalyticsPeriod) => {
      setLoading(true);
      const [ov, ret, fn, eng] = await Promise.all([
        adminFetchAnalyticsOverview(selectedPeriod),
        adminFetchAnalyticsRetention(selectedPeriod),
        adminFetchAnalyticsFunnel(selectedPeriod),
        adminFetchAnalyticsEngagement(selectedPeriod),
      ]);
      setOverview(ov);
      setRetention(ret);
      setFunnel(fn);
      setEngagement(eng);
      setLoading(false);
    },
    [
      adminFetchAnalyticsEngagement,
      adminFetchAnalyticsFunnel,
      adminFetchAnalyticsOverview,
      adminFetchAnalyticsRetention,
    ]
  );

  useEffect(() => {
    if (!isAdmin) return;
    loadAll(period);
  }, [isAdmin, loadAll, period]);

  const featureSlices = useMemo(() => {
    const items = engagement?.topFeatures || [];
    const total = items.reduce((acc, f) => acc + f.count, 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offsetAccum = 0;

    return {
      total,
      radius,
      circumference,
      segments: items.map((item, idx) => {
        const ratio = total > 0 ? item.count / total : 0;
        const arcLength = ratio * circumference;
        const dashOffset = -offsetAccum;
        offsetAccum += arcLength;
        return {
          ...item,
          color: FEATURE_COLORS[idx % FEATURE_COLORS.length],
          arcLength,
          dashOffset,
        };
      }),
    };
  }, [engagement]);

  if (!isAdmin) {
    return (
      <AdminAnalyticsGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }

  const maxActiveSeries = Math.max(
    1,
    ...(overview?.activeSeries || []).map((d) => d.count)
  );

  const handleExport = async (kind: "events" | "users") => {
    if (exporting) return;
    setExporting(kind);
    await adminDownloadAnalyticsCsv(kind, period);
    setExporting(null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        title={isFr ? "Analytics Produit & Rétention" : "Product Analytics & Retention"}
        subtitle={
          isFr
            ? "Mesures temps réel DAU/WAU/MAU, cohortes de rétention, entonnoir et engagement par fonctionnalité."
            : "Real-time DAU/WAU/MAU, retention cohorts, conversion funnel, and feature engagement."
        }
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-[#2D3748] dark:bg-[#131824]">
              {(["7d", "30d", "90d"] as AnalyticsPeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                    period === p
                      ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                      : "text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white"
                  }`}
                >
                  {p.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigate("/admin/analytics/events")}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <ListChecks className="h-3.5 w-3.5" />
              <span>{isFr ? "Journal Événements" : "Event Stream"}</span>
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport("users")}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting === "users" ? "..." : "Users CSV"}</span>
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport("events")}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting === "events" ? "..." : "Events CSV"}</span>
            </button>

            <button
              type="button"
              onClick={() => loadAll(period)}
              aria-label={isFr ? "Actualiser" : "Refresh"}
              className="btn-interactive inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        }
      />

      <AdminGuidingBanner
        isFr={isFr}
        where={
          isFr
            ? "Statistiques · Analytics produit, rétention et entonnoir de conversion."
            : "Analytics · Product metrics, retention cohorts, and funnel."
        }
        what={
          isFr
            ? "Analyser DAU/WAU/MAU, les fonctionnalités les plus utilisées et exporter en CSV."
            : "Analyze DAU/WAU/MAU, top features, and export anonymized CSV reports."
        }
        how={
          isFr
            ? "Changez la période (7J, 30J, 90J) en haut à droite pour recalculer les graphiques."
            : "Switch the time range (7D, 30D, 90D) in the top right to refresh charts."
        }
      />

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : !overview ? (
        <EmptyState
          illustration="dashboard"
          title={isFr ? "Données indisponibles" : "Analytics unavailable"}
          description={
            isFr
              ? "Impossible de charger les indicateurs analytics pour le moment."
              : "Could not load analytics metrics right now."
          }
        />
      ) : (
        <>
          {/* 6 Core KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                DAU (24h)
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-[#818CF8]">
                {overview.dau}
              </p>
              <p className="mt-1 text-[10px] text-slate-500 dark:text-[#94A3B8] tabular-nums">
                5m: {overview.activeUsers.m5} · 1h: {overview.activeUsers.h1}
              </p>
            </MindoraCard>

            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                WAU (7j)
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {overview.wau}
              </p>
              <p className="mt-1 text-[10px] text-slate-500 dark:text-[#94A3B8] tabular-nums">
                +{overview.newUsers.d7} {isFr ? "nouveaux" : "new"}
              </p>
            </MindoraCard>

            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                MAU (30j)
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {overview.mau}
              </p>
              <p className="mt-1 text-[10px] text-slate-500 dark:text-[#94A3B8] tabular-nums">
                {overview.totalUsers} {isFr ? "inscrits total" : "total users"}
              </p>
            </MindoraCard>

            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Rétention J7" : "D7 Retention"}
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {overview.retentionJ7Percent}%
              </p>
              <p className="mt-1 text-[10px] text-slate-500 dark:text-[#94A3B8] tabular-nums">
                J1: {retention?.summary.j1Percent ?? 0}% · J30: {retention?.summary.j30Percent ?? 0}%
              </p>
            </MindoraCard>

            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Conversion Funnel" : "Funnel Conversion"}
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-amber-600 dark:text-[#FBBF24]">
                {overview.funnelConversionPercent}%
              </p>
              <p className="mt-1 truncate text-[10px] text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Inscription → Examen" : "Signup → Exam"}
              </p>
            </MindoraCard>

            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Revenus" : "Revenue"}
              </p>
              <p className="mt-1 font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                {overview.revenue.totalXaf.toLocaleString()} XAF
              </p>
              <p className="mt-1 truncate text-[10px] text-slate-500 dark:text-[#94A3B8] tabular-nums">
                {overview.revenue.configured
                  ? `${overview.revenue.paidSubscribersCount} ${isFr ? "abonnés" : "paid"} (${overview.revenue.freeToPaidPercent}%)`
                  : isFr
                    ? "Paiement non configuré"
                    : "Billing not configured"}
              </p>
            </MindoraCard>
          </div>

          {/* Live Session & Engagement Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MindoraCard className="flex items-center gap-3 p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Nouveaux (24h/7j/30j)" : "Signups (24h/7d/30d)"}
                </p>
                <p className="font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                  {overview.newUsers.h24} / {overview.newUsers.d7} / {overview.newUsers.d30}
                </p>
              </div>
            </MindoraCard>

            <MindoraCard className="flex items-center gap-3 p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Activity className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Sessions actives" : "Active Sessions"}
                </p>
                <p className="font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                  {overview.activeSessions}
                </p>
              </div>
            </MindoraCard>

            <MindoraCard className="flex items-center gap-3 p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-[#FBBF24]">
                <Clock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Durée moy. session" : "Avg Session Length"}
                </p>
                <p className="font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                  {engagement?.avgSessionMinutes ?? 0} min
                </p>
              </div>
            </MindoraCard>

            <MindoraCard className="flex items-center gap-3 p-3.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Sessions / utilisateur" : "Sessions / User"}
                </p>
                <p className="font-mono text-xs font-bold text-slate-900 tabular-nums dark:text-white">
                  {engagement?.avgSessionsPerUser ?? 0} ({engagement?.totalEvents ?? 0}{" "}
                  {isFr ? "evts" : "evts"})
                </p>
              </div>
            </MindoraCard>
          </div>

          {/* Row 1: Graph 1 (Active Users Bar Chart) + Graph 3 (Conversion Funnel) */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Graph 1: Active Users Series */}
            <MindoraCard className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                  <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                  <span>
                    {isFr
                      ? `Utilisateurs actifs (${period.toUpperCase()})`
                      : `Active Users (${period.toUpperCase()})`}
                  </span>
                </h2>
                <span className="font-mono text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                  DAU {overview.dau} · MAU {overview.mau}
                </span>
              </div>

              <div className="overflow-x-auto">
                <div
                  className="grid h-44 min-w-[300px] items-end gap-2 pt-3"
                  style={{
                    gridTemplateColumns: `repeat(${Math.max(1, overview.activeSeries.length)}, minmax(0, 1fr))`,
                  }}
                >
                  {overview.activeSeries.map((pt) => {
                    const heightPct = Math.max(8, Math.round((pt.count / maxActiveSeries) * 100));
                    return (
                      <div
                        key={pt.date}
                        className="flex h-full flex-col items-center justify-end gap-1.5"
                      >
                        <span className="font-mono text-[10px] font-bold text-slate-600 tabular-nums dark:text-[#E2E8F0]">
                          {pt.count}
                        </span>
                        <div
                          title={`${pt.date}: ${pt.count}`}
                          className="w-full max-w-[30px] rounded-t-lg bg-indigo-600 transition-all dark:bg-[#818CF8]"
                          style={{ height: `${heightPct}%` }}
                        />
                        <span className="max-w-full truncate text-[9px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                          {pt.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </MindoraCard>

            {/* Graph 3: Conversion Funnel */}
            <MindoraCard className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                  <TrendingUp className="h-4 w-4 text-emerald-500" />
                  <span>{isFr ? "Entonnoir de Conversion" : "Conversion Funnel"}</span>
                </h2>
                <span className="rounded-lg bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 tabular-nums">
                  {funnel?.overallConversionPercent ?? 0}%
                </span>
              </div>

              <div className="space-y-3.5">
                {(funnel?.steps || []).map((st) => (
                  <div key={st.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 dark:text-[#E2E8F0]">
                        {isFr ? st.labelFr : st.label}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-600 tabular-nums dark:text-[#94A3B8]">
                        {st.count} · {st.conversionFromStartPercent}%{" "}
                        {st.key !== "signup" && (
                          <span className="text-[10px] text-indigo-600 dark:text-[#818CF8]">
                            ({isFr ? "étape" : "step"} {st.stepConversionPercent}%)
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-[#1E2433]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all"
                        style={{
                          width: `${Math.max(4, Math.min(100, st.conversionFromStartPercent))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </MindoraCard>
          </div>

          {/* Row 2: Graph 2 (Retention Cohorts Heatmap) + Graph 4 (Top Features SVG Donut) */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Graph 2: Retention Cohorts Heatmap */}
            <MindoraCard className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {isFr ? "Cohortes de Rétention (Heatmap)" : "Retention Cohorts Heatmap"}
                </h2>
                <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                  J1 {retention?.summary.j1Percent ?? 0}% · J7 {retention?.summary.j7Percent ?? 0}% · J30{" "}
                  {retention?.summary.j30Percent ?? 0}%
                </span>
              </div>

              {!retention || retention.cohorts.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr
                    ? "Pas encore assez de cohortes d'inscription."
                    : "Not enough signup cohorts yet."}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[360px] border-separate border-spacing-1 text-center text-xs">
                    <thead>
                      <tr className="text-[11px] font-bold text-slate-500 dark:text-[#94A3B8]">
                        <th className="py-1 text-left">{isFr ? "Cohorte" : "Cohort"}</th>
                        <th className="py-1">{isFr ? "Taille" : "Users"}</th>
                        <th className="py-1">J1</th>
                        <th className="py-1">J7</th>
                        <th className="py-1">J14</th>
                        <th className="py-1">J30</th>
                      </tr>
                    </thead>
                    <tbody>
                      {retention.cohorts.map((row) => (
                        <tr key={row.weekLabel}>
                          <td className="py-1 text-left font-mono text-[11px] font-bold text-slate-800 dark:text-[#E2E8F0]">
                            {row.weekLabel}
                          </td>
                          <td className="rounded-lg bg-slate-50 py-1.5 font-mono font-bold text-slate-700 tabular-nums dark:bg-[#0A0E1A] dark:text-[#E2E8F0]">
                            {row.size}
                          </td>
                          <td className={`rounded-lg py-1.5 font-mono font-bold tabular-nums ${heatCellClass(row.j1Percent)}`}>
                            {row.j1Percent}%
                          </td>
                          <td className={`rounded-lg py-1.5 font-mono font-bold tabular-nums ${heatCellClass(row.j7Percent)}`}>
                            {row.j7Percent}%
                          </td>
                          <td className={`rounded-lg py-1.5 font-mono font-bold tabular-nums ${heatCellClass(row.j14Percent)}`}>
                            {row.j14Percent}%
                          </td>
                          <td className={`rounded-lg py-1.5 font-mono font-bold tabular-nums ${heatCellClass(row.j30Percent)}`}>
                            {row.j30Percent}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </MindoraCard>

            {/* Graph 4: Top Features SVG Pie / Donut */}
            <MindoraCard className="space-y-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
                  <PieChart className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                  <span>{isFr ? "Fonctionnalités les plus utilisées" : "Top Features Used"}</span>
                </h2>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-[#94A3B8]">
                  {featureSlices.total} {isFr ? "actions" : "actions"}
                </span>
              </div>

              <div className="flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
                  <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90">
                    <circle
                      cx="72"
                      cy="72"
                      r={featureSlices.radius}
                      fill="none"
                      stroke="currentColor"
                      className="text-slate-100 dark:text-[#1E2433]"
                      strokeWidth="18"
                    />
                    {featureSlices.total > 0 &&
                      featureSlices.segments.map((seg) => (
                        <circle
                          key={seg.feature}
                          cx="72"
                          cy="72"
                          r={featureSlices.radius}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="18"
                          strokeDasharray={`${seg.arcLength} ${featureSlices.circumference}`}
                          strokeDashoffset={seg.dashOffset}
                        />
                      ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="font-display text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                      {featureSlices.total}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                      {isFr ? "total" : "total"}
                    </span>
                  </div>
                </div>

                <div className="w-full min-w-0 flex-1 space-y-2.5">
                  {featureSlices.segments.map((seg) => (
                    <div
                      key={seg.feature}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        <span className="truncate font-semibold text-slate-800 dark:text-[#E2E8F0]">
                          {isFr ? seg.featureFr : seg.feature}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono font-bold text-slate-600 tabular-nums dark:text-[#94A3B8]">
                        {seg.count} ({seg.percent}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </MindoraCard>
          </div>
        </>
      )}
    </div>
  );
};

export const AdminAnalyticsEventsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchAnalyticsEvents,
    adminDownloadAnalyticsCsv,
  } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "analytics.read");

  const [events, setEvents] = useState<AnalyticsEventRecord[]>([]);
  const [totalStored, setTotalStored] = useState(0);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<AnalyticsPeriod>("30d");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [exporting, setExporting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    const res = await adminFetchAnalyticsEvents({
      type: typeFilter,
      q: search.trim() || undefined,
      period,
    });
    setEvents(res.events);
    setTotalStored(res.totalStored);
    setLoading(false);
  }, [adminFetchAnalyticsEvents, period, search, typeFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    loadEvents();
  }, [isAdmin, loadEvents]);

  if (!isAdmin) {
    return (
      <AdminAnalyticsGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        title={isFr ? "Événements Analytics" : "Analytics Event Log"}
        subtitle={
          isFr
            ? `${totalStored} événements persistés — inspectez les propriétés et exportez en CSV anonymisé.`
            : `${totalStored} tracked events persisted — inspect event properties and export anonymized CSV.`
        }
        onBack={() => navigate("/admin/analytics")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={async () => {
                setExporting(true);
                await adminDownloadAnalyticsCsv("events", period);
                setExporting(false);
              }}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting ? "..." : "Export Events CSV"}</span>
            </button>
            <button
              type="button"
              onClick={loadEvents}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isFr ? "Actualiser" : "Refresh"}</span>
            </button>
          </div>
        }
      />

      <MindoraCard className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isFr ? "Filtrer par événement, utilisateur, propriété..." : "Filter by event, user, property..."
              }
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <BottomSheetPicker
            sheetTitle={isFr ? "Type d'événement" : "Event Type"}
            icon={<Filter className="h-4 w-4" />}
            searchable
            value={typeFilter}
            options={[
              { value: "all", label: isFr ? "Tous les événements" : "All Events" },
              ...ANALYTICS_EVENT_NAMES.map((evName) => ({
                value: evName,
                label: evName,
              })),
            ]}
            onSelect={setTypeFilter}
            buttonClassName="!mt-0 min-h-[42px]"
          />

          <BottomSheetPicker
            sheetTitle={isFr ? "Période" : "Period"}
            value={period}
            options={[
              { value: "7d", label: isFr ? "7 derniers jours" : "Last 7 days" },
              { value: "30d", label: isFr ? "30 derniers jours" : "Last 30 days" },
              { value: "90d", label: isFr ? "90 derniers jours" : "Last 90 days" },
            ]}
            onSelect={(val) => setPeriod(val as AnalyticsPeriod)}
            buttonClassName="!mt-0 min-h-[42px]"
          />
        </div>
      </MindoraCard>

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : events.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun événement analytics" : "No matching analytics events"}
          description={
            isFr
              ? "Aucun événement enregistré sur cette période ou ce filtre."
              : "No tracked events match your current filters."
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <MindoraCard className="hidden overflow-hidden p-0 sm:p-0 md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase text-slate-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3">{isFr ? "Événement" : "Event"}</th>
                    <th className="px-4 py-3">{isFr ? "Utilisateur" : "User"}</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">{isFr ? "Propriétés" : "Properties"}</th>
                    <th className="px-4 py-3 text-right">{isFr ? "Horodatage" : "Timestamp"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#2D3748]">
                  {events.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/70 dark:hover:bg-[#1E2433]/40">
                      <td className="px-4 py-3">
                        <span className="inline-block rounded-lg bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                          {ev.event}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-[#E2E8F0]">
                        {ev.userName || ev.anonymousId || (isFr ? "Anonyme" : "Anonymous")}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500 dark:text-[#94A3B8]">
                        {ev.source || "client"}
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 font-mono text-[11px] text-slate-600 dark:text-[#94A3B8]">
                        {Object.keys(ev.properties || {}).length > 0
                          ? JSON.stringify(ev.properties)
                          : "{}"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-[11px] text-slate-400 tabular-nums">
                        {formatEventTime(ev.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </MindoraCard>

          {/* Mobile Card List */}
          <div className="space-y-2.5 md:hidden">
            {events.map((ev) => (
              <MindoraCard key={ev.id} className="space-y-1.5 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                    {ev.event}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {formatEventTime(ev.timestamp)}
                  </span>
                </div>
                <p className="font-semibold text-slate-800 dark:text-[#E2E8F0]">
                  {ev.userName || ev.anonymousId || (isFr ? "Anonyme" : "Anonymous")} ·{" "}
                  <span className="font-mono text-[10px] text-slate-500">{ev.source || "client"}</span>
                </p>
                {Object.keys(ev.properties || {}).length > 0 && (
                  <p className="break-all font-mono text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {JSON.stringify(ev.properties)}
                  </p>
                )}
              </MindoraCard>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
