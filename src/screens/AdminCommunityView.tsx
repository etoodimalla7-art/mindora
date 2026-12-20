import React, { useCallback, useEffect, useState } from "react";
import { Flag, Search, Shield, Trash2 } from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, CommunityPost, hasAdminPermission } from "../types/mindora";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  PageHeader,
  PullToRefresh,
} from "../components/MindoraComponents";
import { CardListSkeleton } from "../components/Skeletons";
import { AdminGuidingBanner } from "../components/AdminGuidingBanner";
import { resolveApiUrl } from "../utils/apiBase";
import { getAccessToken } from "../utils/authStorage";

export const AdminCommunityView: React.FC = () => {
  const { state, goBack, navigate, showToast } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const canModerate = hasAdminPermission(state.user.role, "reports.manage");

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CommunityPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPosts = useCallback(async () => {
    if (!canModerate) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (flaggedOnly) params.set("flagged", "true");
      const token = getAccessToken();
      const res = await fetch(
        resolveApiUrl(`/api/admin/community/posts?${params.toString()}`),
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: "include",
        }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { posts?: CommunityPost[] };
      setPosts(Array.isArray(data.posts) ? data.posts : []);
    } catch {
      setError(
        isFr
          ? "Impossible de charger les publications communautaires."
          : "Unable to load community posts."
      );
    } finally {
      setLoading(false);
    }
  }, [canModerate, flaggedOnly, isFr, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPosts();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadPosts]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const token = getAccessToken();
      const res = await fetch(
        resolveApiUrl(`/api/admin/community/posts/${encodeURIComponent(deleteTarget.id)}`),
        {
          method: "DELETE",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          credentials: "include",
        }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showToast(
        isFr ? "Publication supprimée." : "Community post removed.",
        "success"
      );
    } catch {
      showToast(
        isFr ? "Suppression impossible." : "Unable to remove post.",
        "error"
      );
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  if (!canModerate) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={isFr ? "Accès restreint" : "Restricted access"}
          onBack={goBack}
        />
        <EmptyState
          illustration="groups"
          title={isFr ? "Permission requise" : "Permission required"}
          description={
            isFr
              ? "Vous devez disposer de la permission reports.manage pour modérer la communauté."
              : "You need reports.manage permission to moderate community posts."
          }
          action={
            <button
              type="button"
              onClick={() => navigate("/community")}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
            >
              {isFr ? "Retour à la communauté" : "Back to Community"}
            </button>
          }
        />
      </div>
    );
  }

  const flaggedCount = posts.filter((p) => Boolean(p.flagged)).length;

  return (
    <PullToRefresh onRefresh={loadPosts} className="space-y-6">
      <PageHeader
        title={isFr ? "Modération Communauté" : "Community Moderation"}
        subtitle={
          isFr
            ? "Contrôlez les ressources publiées sur le fil public, priorisez les signalements et supprimez les contenus inappropriés."
            : "Review public feed posts, prioritize flagged items, and remove inappropriate content."
        }
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => navigate("/community")}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
          >
            <Shield className="h-3.5 w-3.5 text-indigo-600 dark:text-[#818CF8]" />
            <span>{isFr ? "Voir le fil public" : "Open Feed"}</span>
          </button>
        }
      />

      <AdminGuidingBanner
        isFr={isFr}
        where={
          isFr
            ? "Modération · Fil communautaire public."
            : "Moderation · Public community feed."
        }
        what={
          isFr
            ? "Repérer les publications signalées et retirer les contenus non conformes."
            : "Spot flagged posts and remove inappropriate shared resources."
        }
        how={
          isFr
            ? "Filtrez par statut signalé ou mot-clé puis confirmez la suppression si nécessaire."
            : "Filter by flagged state or search keyword, then confirm deletion if needed."
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isFr ? "Rechercher titre, auteur ou matière..." : "Search title, author, subject..."
            }
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
          />
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#2D3748] dark:bg-[#131824]">
          <button
            type="button"
            onClick={() => setFlaggedOnly(false)}
            className={`min-h-[36px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
              !flaggedOnly
                ? "bg-white text-slate-900 shadow-xs dark:bg-[#1E2433] dark:text-white"
                : "text-slate-600 dark:text-[#94A3B8]"
            }`}
          >
            {isFr ? "Toutes" : "All"} ({posts.length})
          </button>
          <button
            type="button"
            onClick={() => setFlaggedOnly(true)}
            className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition ${
              flaggedOnly
                ? "bg-white text-amber-700 shadow-xs dark:bg-[#1E2433] dark:text-amber-300"
                : "text-slate-600 dark:text-[#94A3B8]"
            }`}
          >
            <Flag className="h-3 w-3" />
            <span>
              {isFr ? "Signalées" : "Flagged"} ({flaggedCount})
            </span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : posts.length === 0 ? (
        <EmptyState
          illustration="groups"
          title={
            flaggedOnly
              ? isFr
                ? "Aucune publication signalée"
                : "No flagged posts"
              : isFr
                ? "Aucune publication trouvée"
                : "No posts found"
          }
          description={
            isFr
              ? "La file de modération communautaire est propre."
              : "The community moderation queue is clear."
          }
        />
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <MindoraCard
              key={post.id}
              className="flex flex-wrap items-start justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {post.flagged && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Flag className="h-3 w-3" />
                      <span>{isFr ? "Signalée" : "Flagged"}</span>
                    </span>
                  )}
                  <span className="font-semibold text-indigo-600 dark:text-[#818CF8]">
                    {post.resourceType}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{post.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {post.authorName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-400 tabular-nums">
                    {post.createdAt.slice(0, 10)}
                  </span>
                </div>
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {post.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {post.summary}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums">
                  {post.upvotesCount} {isFr ? "votes" : "votes"} · {post.comments.length}{" "}
                  {isFr ? "commentaires" : "comments"}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDeleteTarget(post)}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 whitespace-nowrap shrink-0 dark:border-rose-900/60 dark:bg-[#0A0E1A] dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isFr ? "Supprimer" : "Remove"}</span>
              </button>
            </MindoraCard>
          ))}
        </div>
      )}

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        busy={deleting}
        title={isFr ? "Supprimer définitivement cette publication ?" : "Permanently remove this post?"}
        description={
          deleteTarget
            ? isFr
              ? `« ${deleteTarget.title} » (par ${deleteTarget.authorName}) sera retiré du fil public et journalisé dans l'audit.`
              : `"${deleteTarget.title}" (by ${deleteTarget.authorName}) will be removed from the public feed and audit-logged.`
            : ""
        }
        confirmLabel={isFr ? "Supprimer" : "Remove"}
        cancelLabel={isFr ? "Annuler" : "Cancel"}
      />
    </PullToRefresh>
  );
};
