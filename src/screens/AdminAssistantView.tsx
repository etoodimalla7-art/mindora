import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  GitBranch,
  GripVertical,
  Home,
  List,
  MessageCircleQuestion,
  Pencil,
  Plus,
  RefreshCw,
  Repeat,
  Save,
  Search,
  Trash2,
  Unlink,
} from "lucide-react";
import { apiFetch, useMindora } from "../store/MindoraContext";
import {
  AppLanguage,
  hasAdminPermission,
  isAdminRole,
  type ShowcaseQaCategory,
  type ShowcaseQaEntry,
  type ShowcaseQaGraphDiagnostics,
} from "../types/mindora";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  PageHeader,
} from "../components/MindoraComponents";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { CardListSkeleton } from "../components/Skeletons";

const DEFAULT_CATEGORIES: ShowcaseQaCategory[] = [
  "Gratuité",
  "Examens",
  "Téléchargement",
  "Fonctionnalités",
  "Compte",
  "Support",
  "Hors-ligne",
  "Confidentialité",
];

const inputCls =
  "min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white dark:focus:border-[#818CF8]";
const textareaCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white dark:focus:border-[#818CF8]";
const labelCls = "mb-1.5 block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]";

type AdminAssistantPayload = {
  entries: ShowcaseQaEntry[];
  diagnostics: ShowcaseQaGraphDiagnostics;
  categories?: ShowcaseQaCategory[];
};

const EMPTY_DIAGNOSTICS: ShowcaseQaGraphDiagnostics = {
  totalCount: 0,
  activeCount: 0,
  rootCount: 0,
  totalViews: 0,
  orphanIds: [],
  deadEndIds: [],
  brokenRefs: [],
  cyclePaths: [],
};

export const AdminAssistantView: React.FC = () => {
  const { state, goBack, navigate, showToast } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const isAdmin = isAdminRole(state.user.role);
  const canManage = hasAdminPermission(state.user.role, "content.manage");

  const [entries, setEntries] = useState<ShowcaseQaEntry[]>([]);
  const [diagnostics, setDiagnostics] = useState<ShowcaseQaGraphDiagnostics>(EMPTY_DIAGNOSTICS);
  const [categories, setCategories] = useState<ShowcaseQaCategory[]>(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [viewMode, setViewMode] = useState<"catalog" | "tree">("catalog");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Drag & drop reorder state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Create / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [questionFr, setQuestionFr] = useState("");
  const [questionEn, setQuestionEn] = useState("");
  const [answerFr, setAnswerFr] = useState("");
  const [answerEn, setAnswerEn] = useState("");
  const [category, setCategory] = useState<ShowcaseQaCategory>("Fonctionnalités");
  const [nextQuestionIds, setNextQuestionIds] = useState<string[]>([]);
  const [order, setOrder] = useState("1");
  const [isRoot, setIsRoot] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<ShowcaseQaEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    if (!isAdmin || !canManage) return;
    setLoading(true);
    try {
      const data = await apiFetch<AdminAssistantPayload>("/api/admin/assistant");
      setEntries(Array.isArray(data.entries) ? data.entries : []);
      setDiagnostics(data.diagnostics || EMPTY_DIAGNOSTICS);
      if (Array.isArray(data.categories) && data.categories.length > 0) {
        setCategories(data.categories);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Erreur de chargement", "error");
    } finally {
      setLoading(false);
    }
  }, [canManage, isAdmin, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const entryMap = useMemo(() => {
    const map = new Map<string, ShowcaseQaEntry>();
    for (const e of entries) map.set(e.id, e);
    return map;
  }, [entries]);

  const orphanSet = useMemo(() => new Set(diagnostics.orphanIds), [diagnostics.orphanIds]);
  const deadEndSet = useMemo(() => new Set(diagnostics.deadEndIds), [diagnostics.deadEndIds]);
  const canReorder = !search.trim() && categoryFilter === "all" && statusFilter === "all";

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (categoryFilter !== "all" && e.category !== categoryFilter) return false;
      if (statusFilter === "active" && !e.isActive) return false;
      if (statusFilter === "inactive" && e.isActive) return false;
      if (statusFilter === "root" && !e.isRoot) return false;
      if (statusFilter === "orphan" && !orphanSet.has(e.id)) return false;
      if (!q) return true;
      return `${e.id} ${e.questionFr} ${e.questionEn} ${e.answerFr} ${e.answerEn} ${e.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [categoryFilter, entries, orphanSet, search, statusFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setQuestionFr("");
    setQuestionEn("");
    setAnswerFr("");
    setAnswerEn("");
    setCategory("Fonctionnalités");
    setNextQuestionIds([]);
    setOrder(String(entries.length + 1));
    setIsRoot(false);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (entry: ShowcaseQaEntry) => {
    setEditingId(entry.id);
    setQuestionFr(entry.questionFr);
    setQuestionEn(entry.questionEn);
    setAnswerFr(entry.answerFr);
    setAnswerEn(entry.answerEn);
    setCategory(entry.category);
    setNextQuestionIds(Array.isArray(entry.nextQuestionIds) ? [...entry.nextQuestionIds] : []);
    setOrder(String(entry.order));
    setIsRoot(Boolean(entry.isRoot));
    setIsActive(Boolean(entry.isActive));
    setModalOpen(true);
  };

  const toggleNextId = (targetId: string) => {
    setNextQuestionIds((prev) =>
      prev.includes(targetId)
        ? prev.filter((id) => id !== targetId)
        : prev.length >= 6
          ? prev
          : [...prev, targetId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!questionFr.trim() && !questionEn.trim()) || (!answerFr.trim() && !answerEn.trim())) {
      showToast(
        isFr
          ? "Question et réponse (FR ou EN) sont obligatoires."
          : "Question and answer (FR or EN) are required.",
        "error"
      );
      return;
    }
    setSaving(true);
    try {
      const payload = {
        questionFr: questionFr.trim(),
        questionEn: questionEn.trim(),
        answerFr: answerFr.trim(),
        answerEn: answerEn.trim(),
        category,
        nextQuestionIds,
        order: Number(order) || 1,
        isRoot,
        isActive,
      };
      if (editingId) {
        const res = await apiFetch<{
          entry: ShowcaseQaEntry;
          diagnostics: ShowcaseQaGraphDiagnostics;
        }>(`/api/admin/assistant/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setEntries((prev) =>
          prev
            .map((item) => (item.id === editingId ? res.entry : item))
            .sort((a, b) => a.order - b.order)
        );
        setDiagnostics(res.diagnostics);
        showToast(isFr ? "Question mise à jour." : "Q&A updated.", "success");
      } else {
        const res = await apiFetch<{
          entry: ShowcaseQaEntry;
          diagnostics: ShowcaseQaGraphDiagnostics;
        }>("/api/admin/assistant", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setEntries((prev) => [...prev, res.entry].sort((a, b) => a.order - b.order));
        setDiagnostics(res.diagnostics);
        showToast(isFr ? "Question créée." : "Q&A created.", "success");
      }
      setModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (entry: ShowcaseQaEntry) => {
    try {
      const res = await apiFetch<{
        entry: ShowcaseQaEntry;
        diagnostics: ShowcaseQaGraphDiagnostics;
      }>(`/api/admin/assistant/${entry.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !entry.isActive }),
      });
      setEntries((prev) => prev.map((x) => (x.id === entry.id ? res.entry : x)));
      setDiagnostics(res.diagnostics);
      showToast(
        res.entry.isActive
          ? isFr ? "Question publiée." : "Q&A published."
          : isFr ? "Question dépubliée." : "Q&A unpublished.",
        "success"
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        id: string;
        diagnostics: ShowcaseQaGraphDiagnostics;
      }>(`/api/admin/assistant/${deleteTarget.id}`, { method: "DELETE" });
      setEntries((prev) =>
        prev
          .filter((x) => x.id !== deleteTarget.id)
          .map((x) => ({
            ...x,
            nextQuestionIds: (x.nextQuestionIds || []).filter((nid) => nid !== deleteTarget.id),
          }))
      );
      setDiagnostics(res.diagnostics);
      setDeleteTarget(null);
      showToast(isFr ? "Question supprimée." : "Q&A deleted.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    } finally {
      setDeleting(false);
    }
  };

  const commitOrder = async (orderedList: ShowcaseQaEntry[]) => {
    const withUpdatedOrder = orderedList.map((item, idx) => ({ ...item, order: idx + 1 }));
    setEntries(withUpdatedOrder);
    try {
      const res = await apiFetch<AdminAssistantPayload>("/api/admin/assistant/reorder", {
        method: "POST",
        body: JSON.stringify({ orderedIds: withUpdatedOrder.map((e) => e.id) }),
      });
      setEntries(res.entries);
      setDiagnostics(res.diagnostics);
      showToast(isFr ? "Ordre mis à jour." : "Order updated.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
      void loadData();
    }
  };

  const moveEntry = (id: string, dir: -1 | 1) => {
    if (!canReorder) return;
    const idx = entries.findIndex((e) => e.id === id);
    const targetIdx = idx + dir;
    if (idx === -1 || targetIdx < 0 || targetIdx >= entries.length) return;
    const next = [...entries];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    void commitOrder(next);
  };

  const handleDrop = (targetId: string) => {
    setDragOverId(null);
    if (!canReorder || !draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const fromIdx = entries.findIndex((e) => e.id === draggedId);
    const toIdx = entries.findIndex((e) => e.id === targetId);
    setDraggedId(null);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...entries];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    void commitOrder(next);
  };

  const renderTreeBranch = (
    nodeId: string,
    path: string[],
    depth: number
  ): React.ReactNode => {
    const node = entryMap.get(nodeId);
    if (!node) {
      return (
        <div
          key={`${path.join(">")}-missing`}
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
        >
          <Unlink className="h-3.5 w-3.5 shrink-0" />
          <span>{isFr ? `Référence introuvable : ${nodeId}` : `Missing ID: ${nodeId}`}</span>
        </div>
      );
    }

    const isCycle = path.includes(nodeId);
    const isStop = isCycle || depth >= 3 || (node.nextQuestionIds || []).length === 0;

    return (
      <div key={`${path.join(">")}-${nodeId}`} className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-[#2D3748] dark:bg-[#131824]">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {node.isRoot && depth === 0 && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                <Home className="h-3 w-3" />
                {isFr ? "Racine" : "Root"}
              </span>
            )}
            <span className="truncate text-xs font-semibold text-slate-900 sm:text-sm dark:text-white">
              {isFr ? node.questionFr : node.questionEn}
            </span>
            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {node.category}
            </span>
            {!node.isActive && (
              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                {isFr ? "Brouillon" : "Draft"}
              </span>
            )}
            {isCycle && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <Repeat className="h-3 w-3" />
                {isFr ? "Boucle" : "Cycle"}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => openEditModal(node)}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-slate-800"
          >
            <Pencil className="h-3 w-3" />
            <span>{isFr ? "Éditer" : "Edit"}</span>
          </button>
        </div>

        {!isStop && (
          <div className="ml-4 space-y-2 border-l-2 border-indigo-200 pl-4 dark:border-indigo-900/70">
            {(node.nextQuestionIds || []).map((nextId) =>
              renderTreeBranch(nextId, [...path, nodeId], depth + 1)
            )}
          </div>
        )}
      </div>
    );
  };

  if (!isAdmin || !canManage) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader title={isFr ? "Accès restreint" : "Access Restricted"} onBack={goBack} />
        <EmptyState
          illustration="learn"
          title={isFr ? "Permissions insuffisantes" : "Insufficient permissions"}
          description={
            isFr
              ? "La gestion de l'assistant vitrine est réservée aux administrateurs autorisés."
              : "Showcase assistant management is restricted to authorized admins."
          }
          action={
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {isFr ? "Retour au tableau admin" : "Back to Admin"}
            </button>
          }
        />
      </div>
    );
  }

  const rootEntries = entries.filter((e) => e.isRoot && e.isActive);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title={isFr ? "Assistant Vitrine (Q/R)" : "Showcase Assistant (Q&A)"}
        subtitle={
          isFr
            ? "Catalogue déterministe de questions/réponses et arbre de navigation (sans LLM)."
            : "Deterministic Q&A catalog and conversation tree for the public showcase (no LLM)."
        }
        onBack={() => navigate("/admin")}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/admin/showcase")}
              className="btn-interactive hidden min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <span>{isFr ? "Console Vitrine" : "Showcase Console"}</span>
            </button>
            <button
              type="button"
              onClick={() => void loadData()}
              aria-label={isFr ? "Actualiser" : "Refresh"}
              className="btn-interactive inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Nouvelle Q/R" : "New Q&A"}</span>
            </button>
          </div>
        }
      />

      {/* Guiding banner — Principle #1 */}
      <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/25">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
              {isFr ? "Où suis-je ?" : "Where am I?"}
            </span>
            <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">
              {isFr
                ? "Administration · Assistant Q/R de la vitrine publique (distinct du Tuteur IA mobile)."
                : "Admin · Public showcase Q&A assistant (separate from mobile AI Tutor)."}
            </p>
          </div>
          <div>
            <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
              {isFr ? "Que puis-je faire ?" : "What can I do?"}
            </span>
            <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">
              {isFr
                ? "Créer, éditer, réordonner, publier et relier les questions en arbre sans code."
                : "Create, edit, reorder, publish, and link Q&As into a conversation tree."}
            </p>
          </div>
          <div>
            <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
              {isFr ? "Comment ?" : "How?"}
            </span>
            <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">
              {isFr
                ? "Utilisez l'onglet Arbre de conversation pour repérer les orphelines et les boucles."
                : "Switch to the Conversation Tree tab to inspect orphans, broken links, and cycles."}
            </p>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <MindoraCard className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Total Q/R" : "Total"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {diagnostics.totalCount}
          </p>
        </MindoraCard>
        <MindoraCard className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Publiées" : "Active"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {diagnostics.activeCount}
          </p>
        </MindoraCard>
        <MindoraCard className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Racines" : "Roots"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
            {diagnostics.rootCount}
          </p>
        </MindoraCard>
        <MindoraCard className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Orphelines" : "Orphans"}
          </p>
          <p
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              diagnostics.orphanIds.length > 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {diagnostics.orphanIds.length}
          </p>
        </MindoraCard>
        <MindoraCard className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Boucles" : "Cycles"}
          </p>
          <p
            className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
              diagnostics.cyclePaths.length > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {diagnostics.cyclePaths.length}
          </p>
        </MindoraCard>
        <MindoraCard className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Clics (RGPD)" : "Clicks (GDPR)"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {diagnostics.totalViews}
          </p>
        </MindoraCard>
      </div>

      {/* Mode tabs */}
      <div role="tablist" className="flex flex-wrap gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "catalog"}
          onClick={() => setViewMode("catalog")}
          className={`btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 text-xs font-semibold transition ${
            viewMode === "catalog"
              ? "bg-indigo-600 text-white shadow-sm dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
          }`}
        >
          <List className="h-4 w-4" />
          <span>{isFr ? "Catalogue Q/R" : "Q&A Catalog"}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === "tree"}
          onClick={() => setViewMode("tree")}
          className={`btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-4 text-xs font-semibold transition ${
            viewMode === "tree"
              ? "bg-indigo-600 text-white shadow-sm dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
          }`}
        >
          <GitBranch className="h-4 w-4" />
          <span>{isFr ? "Arbre de conversation" : "Conversation Tree"}</span>
          {(diagnostics.orphanIds.length > 0 || diagnostics.brokenRefs.length > 0) && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 font-mono text-[10px] font-bold text-white tabular-nums">
              {diagnostics.orphanIds.length + diagnostics.brokenRefs.length}
            </span>
          )}
        </button>
      </div>

      {loading && entries.length === 0 ? <CardListSkeleton cards={4} /> : null}

      {/* ===================== CATALOG TAB ===================== */}
      {viewMode === "catalog" && (
        <div className="space-y-4">
          <MindoraCard className="p-4">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              <div className="relative lg:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  enterKeyHint="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={
                    isFr ? "Rechercher une question, réponse, ID..." : "Search question, answer, ID..."
                  }
                  className={`${inputCls} pl-9`}
                />
              </div>
              <BottomSheetPicker
                label={isFr ? "Catégorie" : "Category"}
                value={categoryFilter}
                onSelect={setCategoryFilter}
                options={[
                  { value: "all", label: isFr ? "Toutes catégories" : "All categories" },
                  ...categories.map((cat) => ({ value: cat, label: cat })),
                ]}
              />
              <BottomSheetPicker
                label={isFr ? "Statut" : "Status"}
                value={statusFilter}
                onSelect={setStatusFilter}
                options={[
                  { value: "all", label: isFr ? "Toutes" : "All" },
                  { value: "active", label: isFr ? "Publiées" : "Active" },
                  { value: "inactive", label: isFr ? "Dépubliées" : "Draft / Inactive" },
                  { value: "root", label: isFr ? "Racines uniquement" : "Roots only" },
                  { value: "orphan", label: isFr ? "Orphelines" : "Orphans" },
                ]}
              />
            </div>
            {!canReorder && (
              <p className="mt-2.5 text-[11px] text-amber-700 dark:text-amber-300">
                {isFr
                  ? "Effacez la recherche et les filtres pour réordonner par glisser-déposer ou flèches."
                  : "Clear search and filters to reorder entries via drag-and-drop or arrows."}
              </p>
            )}
          </MindoraCard>

          {filteredEntries.length === 0 ? (
            <EmptyState
              illustration="learn"
              title={isFr ? "Aucune Q/R trouvée" : "No Q&A found"}
              description={
                isFr
                  ? "Ajoutez une question ou ajustez vos filtres."
                  : "Create a new Q&A entry or adjust your filters."
              }
              action={
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {isFr ? "Créer une Q/R" : "Create Q&A"}
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredEntries.map((entry, idx) => {
                const isOrphan = orphanSet.has(entry.id);
                const isDeadEnd = deadEndSet.has(entry.id);
                return (
                  <div
                    key={entry.id}
                    draggable={canReorder}
                    onDragStart={() => canReorder && setDraggedId(entry.id)}
                    onDragOver={(e) => {
                      if (!canReorder) return;
                      e.preventDefault();
                      setDragOverId(entry.id);
                    }}
                    onDragLeave={() => setDragOverId((prev) => (prev === entry.id ? null : prev))}
                    onDrop={() => handleDrop(entry.id)}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={`rounded-2xl border bg-white p-4 transition dark:bg-[#131824] ${
                      dragOverId === entry.id
                        ? "border-indigo-500 ring-2 ring-indigo-500/30"
                        : isOrphan
                          ? "border-rose-300 dark:border-rose-800/70"
                          : "border-slate-200 dark:border-[#2D3748]"
                    } ${draggedId === entry.id ? "opacity-60" : ""}`}
                  >
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div className="flex shrink-0 flex-col items-center gap-1 pt-0.5">
                          <span
                            title={
                              canReorder
                                ? isFr ? "Glisser pour réordonner" : "Drag to reorder"
                                : undefined
                            }
                            className={`text-slate-400 ${canReorder ? "cursor-grab active:cursor-grabbing" : "opacity-30"}`}
                          >
                            <GripVertical className="h-4 w-4" />
                          </span>
                          <span className="font-mono text-[11px] font-bold text-slate-500 tabular-nums">
                            #{entry.order}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              {entry.category}
                            </span>
                            {entry.isRoot && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                <Home className="h-3 w-3" />
                                {isFr ? "Racine" : "Root"}
                              </span>
                            )}
                            {!entry.isActive && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                {isFr ? "Brouillon" : "Draft"}
                              </span>
                            )}
                            {isOrphan && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                                <AlertTriangle className="h-3 w-3" />
                                {isFr ? "Orpheline" : "Orphan"}
                              </span>
                            )}
                            {isDeadEnd && (
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {isFr ? "Sans suite" : "No follow-up"}
                              </span>
                            )}
                            <span className="ml-auto font-mono text-[11px] text-slate-400 tabular-nums">
                              {entry.viewCount || 0} {isFr ? "clics" : "clicks"}
                            </span>
                          </div>

                          <div>
                            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                              {entry.questionFr}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                              EN: {entry.questionEn}
                            </p>
                          </div>

                          <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            {isFr ? entry.answerFr : entry.answerEn}
                          </p>

                          {(entry.nextQuestionIds || []).length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <span className="text-[11px] font-medium text-slate-400">
                                {isFr ? "Suites :" : "Next:"}
                              </span>
                              {entry.nextQuestionIds.map((nid) => {
                                const target = entryMap.get(nid);
                                return (
                                  <span
                                    key={nid}
                                    className={`rounded-lg px-2 py-0.5 text-[11px] font-medium ${
                                      !target || !target.isActive
                                        ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                                        : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                    }`}
                                  >
                                    {target ? (isFr ? target.questionFr : target.questionEn) : nid}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5 lg:flex-col lg:items-end">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!canReorder || idx === 0}
                            onClick={() => moveEntry(entry.id, -1)}
                            aria-label={isFr ? "Monter" : "Move up"}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 dark:border-[#2D3748] dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={!canReorder || idx === filteredEntries.length - 1}
                            onClick={() => moveEntry(entry.id, 1)}
                            aria-label={isFr ? "Descendre" : "Move down"}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-30 dark:border-[#2D3748] dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(entry)}
                            aria-label={entry.isActive ? (isFr ? "Dépublier" : "Unpublish") : (isFr ? "Publier" : "Publish")}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-slate-800"
                          >
                            {entry.isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                            <span>{entry.isActive ? (isFr ? "Active" : "Live") : (isFr ? "Off" : "Off")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(entry)}
                            aria-label={isFr ? "Éditer" : "Edit"}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 text-indigo-600 hover:bg-indigo-50 dark:border-[#2D3748] dark:text-[#818CF8] dark:hover:bg-indigo-950/40"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(entry)}
                            aria-label={isFr ? "Supprimer" : "Delete"}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== TREE & DIAGNOSTICS TAB ===================== */}
      {viewMode === "tree" && (
        <div className="space-y-4">
          {/* Health checks */}
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            <MindoraCard className="p-4">
              <div className="flex items-center gap-2">
                {diagnostics.orphanIds.length === 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-rose-500" />
                )}
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isFr ? "Questions orphelines" : "Orphan questions"}
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
                {diagnostics.orphanIds.length === 0
                  ? isFr
                    ? "Toutes les Q/R actives sont atteignables depuis une racine."
                    : "All active Q&As are reachable from a root node."
                  : diagnostics.orphanIds
                      .map((id) => entryMap.get(id)?.questionFr || id)
                      .join(" · ")}
              </p>
            </MindoraCard>

            <MindoraCard className="p-4">
              <div className="flex items-center gap-2">
                {diagnostics.brokenRefs.length === 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                ) : (
                  <Unlink className="h-4 w-4 text-rose-500" />
                )}
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isFr ? "Références cassées / inactives" : "Broken / inactive links"}
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
                {diagnostics.brokenRefs.length === 0
                  ? isFr
                    ? "Tous les liens suivants pointent vers une Q/R active."
                    : "All outgoing links point to valid active entries."
                  : `${diagnostics.brokenRefs.length} ${isFr ? "lien(s) à corriger" : "link(s) to fix"}`}
              </p>
            </MindoraCard>

            <MindoraCard className="p-4">
              <div className="flex items-center gap-2">
                <Repeat
                  className={`h-4 w-4 ${
                    diagnostics.cyclePaths.length > 0 ? "text-amber-500" : "text-emerald-500"
                  }`}
                />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {isFr ? "Boucles détectées" : "Detected cycles"}
                </h3>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
                {diagnostics.cyclePaths.length === 0
                  ? isFr
                    ? "Aucune boucle de navigation détectée."
                    : "No navigation loops detected."
                  : isFr
                    ? `${diagnostics.cyclePaths.length} boucle(s) active(s) (normal si volontaire pour revenir vers d'autres thèmes).`
                    : `${diagnostics.cyclePaths.length} cycle(s) detected (expected if intentionally looping back to main topics).`}
              </p>
            </MindoraCard>
          </div>

          {diagnostics.cyclePaths.length > 0 && (
            <MindoraCard className="p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                {isFr ? "Aperçu des cycles" : "Cycle preview"}
              </h3>
              <div className="mt-2 space-y-1.5">
                {diagnostics.cyclePaths.slice(0, 8).map((cycle, idx) => (
                  <p key={idx} className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    {cycle.map((id) => entryMap.get(id)?.questionFr || id).join(" → ")}
                  </p>
                ))}
              </div>
            </MindoraCard>
          )}

          {/* Root trees */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900 dark:text-white">
              <MessageCircleQuestion className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
              <span>
                {isFr
                  ? `Parcours depuis les ${rootEntries.length} questions racines`
                  : `Conversation paths from ${rootEntries.length} root questions`}
              </span>
            </h3>
            {rootEntries.length === 0 ? (
              <EmptyState
                illustration="learn"
                title={isFr ? "Aucune question racine active" : "No active root questions"}
                description={
                  isFr
                    ? "Marquez au moins 1 à 4 questions avec « Afficher à l'ouverture »."
                    : "Mark at least 1–4 entries as Root so visitors see starting suggestions."
                }
              />
            ) : (
              <div className="space-y-4">
                {rootEntries.map((root) => renderTreeBranch(root.id, [], 0))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================== CREATE / EDIT MODAL ===================== */}
      <ResponsiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingId
            ? isFr ? "Éditer la question Q/R" : "Edit Q&A entry"
            : isFr ? "Nouvelle question Q/R" : "New Q&A entry"
        }
        subtitle={
          isFr
            ? "Réponses 100 % prédéfinies (FR & EN), affichées immédiatement sur la vitrine."
            : "100% predefined bilingual answers shown immediately on the public showcase."
        }
        closeLabel={isFr ? "Fermer" : "Close"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{isFr ? "Question (FR) *" : "Question (FR) *"}</label>
              <input
                type="text"
                required
                maxLength={220}
                value={questionFr}
                onChange={(e) => setQuestionFr(e.target.value)}
                placeholder="Ex: C'est quoi MINDORA ?"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Question (EN) *" : "Question (EN) *"}</label>
              <input
                type="text"
                maxLength={220}
                value={questionEn}
                onChange={(e) => setQuestionEn(e.target.value)}
                placeholder="Ex: What is MINDORA?"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{isFr ? "Réponse (FR) *" : "Answer (FR) *"}</label>
              <textarea
                rows={4}
                required
                maxLength={2500}
                value={answerFr}
                onChange={(e) => setAnswerFr(e.target.value)}
                className={textareaCls}
              />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Réponse (EN) *" : "Answer (EN) *"}</label>
              <textarea
                rows={4}
                maxLength={2500}
                value={answerEn}
                onChange={(e) => setAnswerEn(e.target.value)}
                className={textareaCls}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <BottomSheetPicker
              label={isFr ? "Catégorie" : "Category"}
              value={category}
              onSelect={(v) => setCategory(v as ShowcaseQaCategory)}
              options={categories.map((c) => ({ value: c, label: c }))}
            />
            <div>
              <label className={labelCls}>{isFr ? "Ordre d'affichage" : "Display order"}</label>
              <input
                type="number"
                min={0}
                max={999}
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
            <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800 dark:text-[#E2E8F0]">
              <input
                type="checkbox"
                checked={isRoot}
                onChange={(e) => setIsRoot(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              <span>{isFr ? "Question racine (affichée à l'ouverture)" : "Root question (shown on open)"}</span>
            </label>
            <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800 dark:text-[#E2E8F0]">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              <span>{isFr ? "Publiée (visible sur la vitrine)" : "Active (visible on showcase)"}</span>
            </label>
          </div>

          {/* Clickable chips for nextQuestionIds */}
          <div>
            <label className={labelCls}>
              {isFr
                ? `Questions suivantes suggérées (${nextQuestionIds.length}/6)`
                : `Suggested follow-up questions (${nextQuestionIds.length}/6)`}
            </label>
            <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/50 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
              {entries
                .filter((item) => item.id !== editingId)
                .map((item) => {
                  const selected = nextQuestionIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleNextId(item.id)}
                      className={`min-h-[36px] rounded-xl border px-3 py-1 text-left text-xs font-medium transition ${
                        selected
                          ? "border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500"
                          : "border-slate-200 bg-white text-slate-700 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      }`}
                    >
                      {isFr ? item.questionFr : item.questionEn}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 dark:border-[#2D3748]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
            >
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? (isFr ? "Enregistrement..." : "Saving...") : isFr ? "Enregistrer" : "Save"}</span>
            </button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title={isFr ? "Supprimer cette question ?" : "Delete this Q&A entry?"}
        description={
          deleteTarget
            ? isFr
              ? `« ${deleteTarget.questionFr} » sera supprimée et retirée des suggestions liées.`
              : `"${deleteTarget.questionEn}" will be deleted and removed from linked suggestions.`
            : ""
        }
        confirmLabel={isFr ? "Supprimer" : "Delete"}
        cancelLabel={isFr ? "Annuler" : "Cancel"}
        destructive
        busy={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
};
