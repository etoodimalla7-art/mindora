import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowBigUp,
  BookOpen,
  CalendarDays,
  FileText,
  Flag,
  Layers,
  MessageSquare,
  Plus,
  Search,
  Send,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AppLanguage,
  CommunityPost,
  CommunityResourceType,
  isAdminRole,
} from "../types/mindora";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  ModalContainer,
  PageHeader,
  PaginationBar,
  PullToRefresh,
} from "../components/MindoraComponents";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { ReportContentSheet } from "../components/ReportAndBlockModals";
import { CardListSkeleton } from "../components/Skeletons";

const RESOURCE_META: Record<
  CommunityResourceType,
  { labelFr: string; labelEn: string; icon: React.ComponentType<{ className?: string }>; badge: string }
> = {
  note: {
    labelFr: "Note",
    labelEn: "Note",
    icon: StickyNote,
    badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
  },
  deck: {
    labelFr: "Flashcards",
    labelEn: "Flashcards",
    icon: Layers,
    badge: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  },
  plan: {
    labelFr: "Planning",
    labelEn: "Study Plan",
    icon: CalendarDays,
    badge: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  document: {
    labelFr: "Document",
    labelEn: "Document",
    icon: FileText,
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  },
  paper: {
    labelFr: "Annale",
    labelEn: "Past Paper",
    icon: BookOpen,
    badge: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
  },
};

export const CommunityFeedView: React.FC = () => {
  const {
    state,
    isOffline,
    goBack,
    navigate,
    fetchCommunityPosts,
    createCommunityPost,
    voteCommunityPost,
    commentCommunityPost,
    deleteCommunityPost,
    showToast,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const isSiteAdmin = isAdminRole(state.user.role);

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<"all" | CommunityResourceType>("all");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [sort, setSort] = useState<"recent" | "popular">("recent");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 12;

  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newType, setNewType] = useState<CommunityResourceType>("note");
  const [newResourceId, setNewResourceId] = useState("");
  const [newSubject, setNewSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [creating, setCreating] = useState(false);

  const [reportTarget, setReportTarget] = useState<CommunityPost | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CommunityPost | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    const res = await fetchCommunityPosts({
      type: typeFilter === "all" ? undefined : typeFilter,
      subject: subjectFilter === "ALL" ? undefined : subjectFilter,
      q: query.trim() || undefined,
      sort,
      page,
      limit: PAGE_SIZE,
    });
    if (res) {
      setPosts(res.posts);
      setTotal(res.total);
    }
    setLoading(false);
  }, [fetchCommunityPosts, page, query, sort, subjectFilter, typeFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPosts();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadPosts]);

  useEffect(() => {
    setPage(1);
  }, [typeFilter, subjectFilter, sort, query]);

  const subjectOptions = useMemo(() => {
    const list = Array.from(new Set([...state.user.subjects, ...state.settings.mergedSubjects]));
    return [
      { value: "ALL", label: isFr ? "Toutes les matières" : "All subjects" },
      ...list.map((sub) => ({ value: sub, label: sub })),
    ];
  }, [isFr, state.settings.mergedSubjects, state.user.subjects]);

  const resourcePickerOptions = useMemo(() => {
    if (newType === "deck") {
      return state.decks.map((d) => ({ value: d.id, label: `${d.title} (${d.subject})` }));
    }
    if (newType === "plan") {
      return state.studyPlans.map((p) => ({ value: p.id, label: `${p.examName} (${p.examDate})` }));
    }
    if (newType === "document") {
      return state.documents.map((d) => ({ value: d.id, label: `${d.title} (${d.subject})` }));
    }
    if (newType === "paper") {
      return state.pastPapers.map((p) => ({
        value: p.id,
        label: `${p.title} (${p.year})`,
      }));
    }
    return [];
  }, [newType, state.decks, state.documents, state.pastPapers, state.studyPlans]);

  const handleSelectResource = (resId: string) => {
    setNewResourceId(resId);
    if (newType === "deck") {
      const d = state.decks.find((x) => x.id === resId);
      if (d) {
        if (!newTitle) setNewTitle(d.title);
        setNewSubject(d.subject);
      }
    } else if (newType === "plan") {
      const p = state.studyPlans.find((x) => x.id === resId);
      if (p) {
        if (!newTitle) setNewTitle(p.examName);
        if (p.subjects[0]) setNewSubject(p.subjects[0]);
      }
    } else if (newType === "document") {
      const d = state.documents.find((x) => x.id === resId);
      if (d) {
        if (!newTitle) setNewTitle(d.title);
        setNewSubject(d.subject);
      }
    } else if (newType === "paper") {
      const p = state.pastPapers.find((x) => x.id === resId);
      if (p) {
        if (!newTitle) setNewTitle(`${p.title} (${p.year})`);
        setNewSubject(p.subject);
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline) {
      showToast(
        isFr ? "Connexion requise pour publier." : "Online connection required to publish.",
        "info"
      );
      return;
    }
    if (!newTitle.trim() || !newSummary.trim() || creating) return;
    setCreating(true);
    const created = await createCommunityPost({
      resourceType: newType,
      resourceId: newResourceId || undefined,
      subject: newSubject,
      title: newTitle.trim(),
      summary: newSummary.trim(),
    });
    setCreating(false);
    if (created) {
      setPosts((prev) => [created, ...prev]);
      setTotal((prev) => prev + 1);
      setNewTitle("");
      setNewSummary("");
      setNewResourceId("");
      setCreateOpen(false);
    }
  };

  const handleVote = async (postId: string) => {
    if (isOffline) {
      showToast(
        isFr ? "Hors ligne : impossible de voter." : "Offline: unable to vote.",
        "info"
      );
      return;
    }
    const updated = await voteCommunityPost(postId);
    if (updated) {
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
    }
  };

  const handleAddComment = async (postId: string) => {
    const content = commentDraft.trim();
    if (!content || submittingComment) return;
    if (isOffline) {
      showToast(
        isFr ? "Hors ligne : impossible de commenter." : "Offline: unable to comment.",
        "info"
      );
      return;
    }
    setSubmittingComment(true);
    const updated = await commentCommunityPost(postId, content);
    setSubmittingComment(false);
    if (updated) {
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
      setCommentDraft("");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    const ok = await deleteCommunityPost(deleteTarget.id);
    setDeleting(false);
    if (ok) {
      setPosts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setTotal((prev) => Math.max(0, prev - 1));
    }
    setDeleteTarget(null);
  };

  const canOpenLinkedItem = (post: CommunityPost): string | null => {
    if (!post.resourceId) return null;
    if (post.resourceType === "deck" && state.decks.some((d) => d.id === post.resourceId)) {
      return `/flashcards/review/${post.resourceId}`;
    }
    if (post.resourceType === "plan" && state.studyPlans.some((p) => p.id === post.resourceId)) {
      return `/planner/detail/${post.resourceId}`;
    }
    if (post.resourceType === "paper") {
      return "/past-papers";
    }
    if (post.resourceType === "document") {
      return "/documents";
    }
    return null;
  };

  return (
    <PullToRefresh onRefresh={loadPosts} className="space-y-6">
      <PageHeader
        title={isFr ? "Fil Communautaire" : "Community Feed"}
        subtitle={
          isFr
            ? "Partagez vos fiches, plannings, notes et annales avec les étudiants Mindora. Votez et commentez les ressources utiles."
            : "Share decks, study plans, notes, and past papers with Mindora students. Upvote and comment on helpful posts."
        }
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isSiteAdmin && (
              <button
                type="button"
                onClick={() => navigate("/admin/community")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              >
                <Flag className="h-3.5 w-3.5 text-amber-500" />
                <span>{isFr ? "Modération" : "Moderate"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              disabled={isOffline}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Partager une ressource" : "Share a resource"}</span>
            </button>
          </div>
        }
      />

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "all" as const, label: isFr ? "Tout" : "All" },
                { id: "deck" as const, label: "Flashcards" },
                { id: "plan" as const, label: isFr ? "Plannings" : "Plans" },
                { id: "document" as const, label: "Docs" },
                { id: "paper" as const, label: isFr ? "Annales" : "Papers" },
                { id: "note" as const, label: "Notes" },
              ]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTypeFilter(item.id)}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  typeFilter === item.id
                    ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#94A3B8]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 dark:border-[#2D3748] dark:bg-[#131824]">
            <button
              type="button"
              onClick={() => setSort("recent")}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                sort === "recent"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-[#1E2433] dark:text-white"
                  : "text-slate-600 dark:text-[#94A3B8]"
              }`}
            >
              {isFr ? "Récents" : "Recent"}
            </button>
            <button
              type="button"
              onClick={() => setSort("popular")}
              className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition ${
                sort === "popular"
                  ? "bg-white text-slate-900 shadow-xs dark:bg-[#1E2433] dark:text-white"
                  : "text-slate-600 dark:text-[#94A3B8]"
              }`}
            >
              {isFr ? "Populaires" : "Popular"}
            </button>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isFr
                  ? "Rechercher un titre, un auteur, une matière..."
                  : "Search title, author, or subject..."
              }
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
            />
          </div>

          <BottomSheetPicker
            value={subjectFilter}
            sheetTitle={isFr ? "Filtrer par matière" : "Filter by subject"}
            searchable
            searchPlaceholder={isFr ? "Rechercher..." : "Search..."}
            options={subjectOptions}
            onSelect={(val) => setSubjectFilter(val)}
            buttonClassName="mt-0 min-h-[44px] rounded-xl text-xs font-semibold dark:bg-[#131824]"
          />
        </div>
      </div>

      {/* Feed list */}
      {loading ? (
        <CardListSkeleton cards={4} />
      ) : posts.length === 0 ? (
        <EmptyState
          illustration="groups"
          title={isFr ? "Aucune publication pour le moment" : "No community posts yet"}
          description={
            isFr
              ? "Soyez le premier à partager un paquet de flashcards, une astuce de révision ou un planning."
              : "Be the first to share a flashcard deck, revision note, or study plan."
          }
          action={
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              disabled={isOffline}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {isFr ? "Partager une ressource" : "Share a resource"}
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => {
            const meta = RESOURCE_META[post.resourceType] || RESOURCE_META.note;
            const Icon = meta.icon;
            const isCommentsOpen = openCommentsId === post.id;
            const canDelete = post.authorId === state.user.id || isSiteAdmin;
            const linkedRoute = canOpenLinkedItem(post);

            return (
              <MindoraCard key={post.id} className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {post.authorAvatarUrl ? (
                      <img
                        src={post.authorAvatarUrl}
                        alt={post.authorName}
                        referrerPolicy="no-referrer"
                        className="h-9 w-9 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {post.authorInitials}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {post.authorName}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {post.createdAt.slice(0, 10)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${meta.badge}`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{isFr ? meta.labelFr : meta.labelEn}</span>
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-[#1E2433] dark:text-[#94A3B8]">
                      {post.subject}
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                    {post.title}
                  </h2>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {post.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleVote(post.id)}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        post.hasUpvoted
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                      }`}
                    >
                      <ArrowBigUp
                        className={`h-4 w-4 ${post.hasUpvoted ? "fill-current" : ""}`}
                      />
                      <span className="tabular-nums">{post.upvotesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpenCommentsId(isCommentsOpen ? null : post.id);
                        setCommentDraft("");
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span className="tabular-nums">{post.comments.length}</span>
                    </button>

                    {linkedRoute && (
                      <button
                        type="button"
                        onClick={() => navigate(linkedRoute)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                      >
                        <span>{isFr ? "Ouvrir" : "Open"}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {post.authorId !== state.user.id && (
                      <button
                        type="button"
                        onClick={() => setReportTarget(post)}
                        title={isFr ? "Signaler cette publication" : "Report post"}
                        aria-label={isFr ? "Signaler cette publication" : "Report post"}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:border-amber-300 hover:text-amber-600 dark:border-[#2D3748] dark:text-[#94A3B8]"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(post)}
                        title={isFr ? "Supprimer la publication" : "Delete post"}
                        aria-label={isFr ? "Supprimer la publication" : "Delete post"}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:border-rose-300 hover:text-rose-600 dark:border-[#2D3748] dark:text-[#94A3B8]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isCommentsOpen && (
                  <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0A0E1A]">
                    {post.comments.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {isFr
                          ? "Aucun commentaire pour l'instant."
                          : "No comments yet."}
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {post.comments.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-lg bg-white p-2.5 text-xs dark:bg-[#131824]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-800 dark:text-white">
                                {c.authorName}
                              </span>
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                {c.createdAt.slice(0, 10)}
                              </span>
                            </div>
                            <p className="mt-1 text-slate-600 dark:text-slate-300">
                              {c.content}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            handleAddComment(post.id);
                          }
                        }}
                        placeholder={
                          isFr ? "Ajouter un commentaire..." : "Write a comment..."
                        }
                        className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                      />
                      <button
                        type="button"
                        disabled={!commentDraft.trim() || submittingComment || isOffline}
                        onClick={() => handleAddComment(post.id)}
                        aria-label={isFr ? "Envoyer" : "Send"}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </MindoraCard>
            );
          })}

          <PaginationBar
            page={page}
            pageSize={PAGE_SIZE}
            totalItems={total}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Share modal */}
      <ModalContainer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={isFr ? "Partager à la communauté" : "Share with the community"}
        maxWidthClass="max-w-lg"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {isFr ? "Partager à la communauté" : "Share with the community"}
          </h2>
          <button
            type="button"
            aria-label={isFr ? "Fermer" : "Close"}
            onClick={() => setCreateOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="mt-4 space-y-4">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Type de ressource" : "Resource type"}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(["note", "deck", "plan", "document", "paper"] as CommunityResourceType[]).map(
                (t) => {
                  const meta = RESOURCE_META[t];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setNewType(t);
                        setNewResourceId("");
                      }}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        newType === t
                          ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                          : "border-slate-200 bg-white text-slate-600 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#94A3B8]"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{isFr ? meta.labelFr : meta.labelEn}</span>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {newType !== "note" && resourcePickerOptions.length > 0 && (
            <BottomSheetPicker
              label={isFr ? "Choisir un élément existant (optionnel)" : "Link an existing item (optional)"}
              sheetTitle={isFr ? "Sélectionner une ressource" : "Select a resource"}
              searchable
              value={newResourceId}
              options={[
                { value: "", label: isFr ? "Aucun lien direct" : "No direct link" },
                ...resourcePickerOptions,
              ]}
              onSelect={handleSelectResource}
            />
          )}

          <BottomSheetPicker
            label={isFr ? "Matière" : "Subject"}
            sheetTitle={isFr ? "Choisir une matière" : "Select subject"}
            searchable
            value={newSubject}
            options={Array.from(
              new Set([...state.user.subjects, ...state.settings.mergedSubjects])
            ).map((sub) => ({ value: sub, label: sub }))}
            onSelect={(val) => setNewSubject(val)}
          />

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Titre" : "Title"}
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={120}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={
                isFr
                  ? "Ex : Fiche récapitulative sur les nombres complexes"
                  : "e.g. Summary sheet on complex numbers"
              }
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Description / conseils" : "Summary / tips"}
            </label>
            <textarea
              rows={3}
              required
              minLength={5}
              maxLength={1000}
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder={
                isFr
                  ? "Expliquez comment cette ressource aide à réviser..."
                  : "Explain how this helps classmates revise..."
              }
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={creating || newTitle.trim().length < 3 || newSummary.trim().length < 5}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {creating ? (isFr ? "Publication..." : "Publishing...") : isFr ? "Publier" : "Publish"}
            </button>
          </div>
        </form>
      </ModalContainer>

      <ReportContentSheet
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="community_post"
        targetId={reportTarget?.id || ""}
        previewText={reportTarget?.title || ""}
      />

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        busy={deleting}
        title={isFr ? "Supprimer cette publication ?" : "Delete this post?"}
        description={
          deleteTarget
            ? isFr
              ? `« ${deleteTarget.title} » sera retiré du fil communautaire.`
              : `"${deleteTarget.title}" will be removed from the community feed.`
            : ""
        }
        confirmLabel={isFr ? "Supprimer" : "Delete"}
        cancelLabel={isFr ? "Annuler" : "Cancel"}
      />
    </PullToRefresh>
  );
};
