import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Star,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AppLanguage,
  PublicReviewRecord,
  hasAdminPermission,
} from "../types/mindora";
import {
  EmptyState,
  MindoraCard,
  PageHeader,
  PullToRefresh,
} from "../components/MindoraComponents";
import { CardListSkeleton } from "../components/Skeletons";

type ReviewStatusFilter = "all" | "pending" | "approved" | "rejected";

const STATUS_BADGE: Record<PublicReviewRecord["status"], string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

export const AdminReviewsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchReviews,
    adminUpdateReviewStatus,
  } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const canManage = hasAdminPermission(state.user.role, "content.manage");

  const [reviews, setReviews] = useState<PublicReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ReviewStatusFilter>("all");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const rows = await adminFetchReviews();
    if (rows === null) {
      setError(
        isFr
          ? "Impossible de charger les avis étudiants."
          : "Unable to load student reviews."
      );
    } else {
      setReviews(rows);
    }
    setLoading(false);
  }, [adminFetchReviews, canManage, isFr]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const counts = useMemo(() => {
    const out = { all: reviews.length, pending: 0, approved: 0, rejected: 0 };
    for (const r of reviews) {
      if (r.status === "pending") out.pending += 1;
      else if (r.status === "approved") out.approved += 1;
      else if (r.status === "rejected") out.rejected += 1;
    }
    return out;
  }, [reviews]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reviews.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return `${r.userName} ${r.school} ${r.city} ${r.level} ${r.comment}`
        .toLowerCase()
        .includes(q);
    });
  }, [query, reviews, statusFilter]);

  const avgApproved = useMemo(() => {
    const approved = reviews.filter((r) => r.status === "approved");
    if (approved.length === 0) return 0;
    const sum = approved.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    return Math.round((sum / approved.length) * 10) / 10;
  }, [reviews]);

  const handleSetStatus = async (
    id: string,
    status: "pending" | "approved" | "rejected"
  ) => {
    setBusyId(id);
    const updated = await adminUpdateReviewStatus(id, status);
    setBusyId(null);
    if (updated) {
      setReviews((prev) => prev.map((r) => (r.id === id ? updated : r)));
    }
  };

  if (!canManage) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={isFr ? "Modération des avis" : "Reviews Moderation"}
          onBack={goBack}
        />
        <EmptyState
          illustration="learn"
          title={isFr ? "Permission requise" : "Permission Required"}
          description={
            isFr
              ? "Votre rôle actuel ne dispose pas de la permission content.manage pour modérer les avis publics."
              : "Your current role does not include content.manage to moderate public reviews."
          }
          action={
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {isFr ? "Retour à l'admin" : "Back to Admin"}
            </button>
          }
        />
      </div>
    );
  }

  return (
    <PullToRefresh onRefresh={loadReviews}>
      <div className="space-y-6">
        <PageHeader
          title={isFr ? "Modération des avis publics" : "Public Reviews Moderation"}
          subtitle={
            isFr
              ? "Vous êtes ici : validation des vrais avis étudiants affichés sur la page d'accueil publique."
              : "You are here: approve or reject verified student reviews shown on the public homepage."
          }
          onBack={() => navigate("/admin")}
          actions={
            <button
              type="button"
              onClick={loadReviews}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              <span>{isFr ? "Actualiser" : "Refresh"}</span>
            </button>
          }
        />

        {/* KPI strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MindoraCard className="p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr ? "En attente" : "Pending"}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-amber-600 tabular-nums dark:text-amber-400">
              {counts.pending}
            </p>
          </MindoraCard>
          <MindoraCard className="p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr ? "Approuvés" : "Approved"}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-emerald-600 tabular-nums dark:text-emerald-400">
              {counts.approved}
            </p>
          </MindoraCard>
          <MindoraCard className="p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr ? "Rejetés" : "Rejected"}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-rose-600 tabular-nums dark:text-rose-400">
              {counts.rejected}
            </p>
          </MindoraCard>
          <MindoraCard className="p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr ? "Note moyenne" : "Avg. Rating"}
            </p>
            <p className="mt-1 flex items-center gap-1.5 font-display text-2xl font-extrabold text-slate-900 tabular-nums dark:text-white">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <span>{counts.approved > 0 ? avgApproved.toFixed(1) : "—"}</span>
            </p>
          </MindoraCard>
        </div>

        {/* Filter bar */}
        <MindoraCard className="p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "all", label: isFr ? `Tous (${counts.all})` : `All (${counts.all})` },
                  {
                    id: "pending",
                    label: isFr ? `En attente (${counts.pending})` : `Pending (${counts.pending})`,
                  },
                  {
                    id: "approved",
                    label: isFr ? `Approuvés (${counts.approved})` : `Approved (${counts.approved})`,
                  },
                  {
                    id: "rejected",
                    label: isFr ? `Rejetés (${counts.rejected})` : `Rejected (${counts.rejected})`,
                  },
                ] as Array<{ id: ReviewStatusFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition ${
                    statusFilter === tab.id
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isFr ? "Filtrer par nom, école, texte..." : "Filter by name, school, text..."
                }
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
          </div>
        </MindoraCard>

        {/* Content */}
        {loading ? (
          <CardListSkeleton cards={3} />
        ) : error ? (
          <MindoraCard className="p-6 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
            <button
              type="button"
              onClick={loadReviews}
              className="mt-4 min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {isFr ? "Réessayer" : "Retry"}
            </button>
          </MindoraCard>
        ) : filtered.length === 0 ? (
          <EmptyState
            illustration="learn"
            title={isFr ? "Aucun avis dans cette vue" : "No reviews in this view"}
            description={
              isFr
                ? "Les avis soumis par les étudiants connectés depuis la page d'accueil apparaîtront ici avant publication."
                : "Reviews submitted by authenticated students on the public homepage appear here for moderation before publishing."
            }
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((rev) => {
              const isBusy = busyId === rev.id;
              return (
                <MindoraCard key={rev.id} className="p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {rev.userName}
                        </span>
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[rev.status]}`}
                        >
                          {rev.status === "pending"
                            ? isFr
                              ? "En attente"
                              : "Pending"
                            : rev.status === "approved"
                              ? isFr
                                ? "Approuvé"
                                : "Approved"
                              : isFr
                                ? "Rejeté"
                                : "Rejected"}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {rev.createdAt}
                        </span>
                      </div>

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
                        <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                          {[rev.school, rev.city, rev.level].filter(Boolean).join(" · ")}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        “{rev.comment}”
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      {rev.status !== "approved" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSetStatus(rev.id, "approved")}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>{isFr ? "Approuver" : "Approve"}</span>
                        </button>
                      )}
                      {rev.status !== "rejected" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSetStatus(rev.id, "rejected")}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>{isFr ? "Rejeter" : "Reject"}</span>
                        </button>
                      )}
                      {rev.status !== "pending" && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSetStatus(rev.id, "pending")}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                        >
                          <Clock className="h-4 w-4" />
                          <span>{isFr ? "En attente" : "Pending"}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </MindoraCard>
              );
            })}
          </div>
        )}
      </div>
    </PullToRefresh>
  );
};
