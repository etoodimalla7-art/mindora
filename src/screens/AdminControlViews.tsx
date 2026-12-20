import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Eye,
  Flag,
  Layers,
  LogOut,
  Radio,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  TrendingUp,
  UserCheck,
  UserX,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  ADMIN_ROLE_METADATA,
  ALL_USER_ROLES,
  AdminActivityEvent,
  AdminGroupSummary,
  AdminMessageRecord,
  AdminMetricsPayload,
  AdminUserActivityPayload,
  AdminUserSummary,
  AppLanguage,
  ContentReport,
  GroupMessage,
  ReportStatus,
  StudyGroup,
  UserRole,
  hasAdminPermission,
  isAdminRole,
} from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  PageHeader,
} from "../components/MindoraComponents";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { CardListSkeleton } from "../components/Skeletons";
import { AdminGuidingBanner } from "../components/AdminGuidingBanner";
import { getAccessToken } from "../utils/authStorage";
import { resolveWsUrl } from "../utils/apiBase";
import { createReconnectingSocket } from "../utils/useReconnectingWebSocket";

const AdminAccessGuard: React.FC<{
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
          ? "Seuls les comptes administrateurs peuvent accéder à ce panneau de contrôle."
          : "Only administrator accounts can access this control panel."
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

function formatDateTimeShort(iso: string | undefined): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace("T", " ");
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso.slice(0, 16);
  }
}

const ACTIVITY_TYPE_OPTIONS: Array<{
  id: string;
  en: string;
  fr: string;
}> = [
  { id: "all", en: "All Events", fr: "Tous les événements" },
  { id: "auth_login", en: "Logins", fr: "Connexions" },
  { id: "auth_register", en: "Registrations", fr: "Inscriptions" },
  { id: "ai_message", en: "AI Tutor", fr: "Tuteur IA" },
  { id: "quiz_generated", en: "AI Quiz", fr: "Quiz IA" },
  { id: "exam_submitted", en: "Mock Exams", fr: "Examens blancs" },
  { id: "group_message", en: "Group Chat", fr: "Messages groupes" },
  { id: "dm_message", en: "Direct Messages", fr: "Messages privés" },
  { id: "document_uploaded", en: "Uploads", fr: "Documents" },
  { id: "report_created", en: "Reports", fr: "Signalements" },
  { id: "user_suspended", en: "User Suspensions", fr: "Suspensions utilisateurs" },
  { id: "group_suspended", en: "Group Suspensions", fr: "Suspensions groupes" },
];

export const AdminActivityView: React.FC = () => {
  const { state, goBack, navigate, adminFetchActivityFeed } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "audit.read");

  const [events, setEvents] = useState<AdminActivityEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [wsLive, setWsLive] = useState(false);

  const typeFilterRef = useRef(typeFilter);
  const searchRef = useRef(search);
  typeFilterRef.current = typeFilter;
  searchRef.current = search;

  const loadEvents = useCallback(async () => {
    setLoading(true);
    const list = await adminFetchActivityFeed({
      type: typeFilter,
      q: search.trim() || undefined,
    });
    setEvents(list);
    setLoading(false);
  }, [adminFetchActivityFeed, search, typeFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    loadEvents();
  }, [isAdmin, loadEvents]);

  useEffect(() => {
    if (!isAdmin) return;
    const token = getAccessToken();
    if (!token) return;
    const handle = createReconnectingSocket({
      url: resolveWsUrl(`/api/admin/feed/ws?token=${encodeURIComponent(token)}`),
      onStatusChange: (connected) => setWsLive(connected),
      onReconnect: loadEvents,
      onMessage: (msg) => {
        try {
          const parsed = JSON.parse(msg.data as string) as {
            event?: string;
            type?: string;
            payload?: AdminActivityEvent;
          };
          if ((parsed.event === "activity:created" || parsed.type === "activity:created") && parsed.payload) {
            const ev = parsed.payload;
            const activeType = typeFilterRef.current;
            const needle = searchRef.current.trim().toLowerCase();
            if (activeType !== "all" && ev.type !== activeType) return;
            if (
              needle &&
              !`${ev.actorName} ${ev.summary} ${ev.summaryFr} ${ev.targetLabel || ""}`
                .toLowerCase()
                .includes(needle)
            ) {
              return;
            }
            setEvents((prev) => {
              if (prev.some((x) => x.id === ev.id)) return prev;
              return [ev, ...prev].slice(0, 120);
            });
          }
        } catch {
          // Ignore malformed websocket payload
        }
      },
    });
    return () => handle.close();
  }, [isAdmin, loadEvents]);

  if (!isAdmin) {
    return <AdminAccessGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={s.admin.liveFeed}
        subtitle={
          isFr
            ? "Flux temps réel de toutes les actions étudiants et modérations."
            : "Real-time stream of student study actions and moderation events."
        }
        onBack={goBack}
        actions={
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
                wsLive
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-slate-100 text-slate-500 dark:bg-[#1E2433] dark:text-[#94A3B8]"
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${wsLive ? "animate-pulse" : ""}`} />
              <span>{wsLive ? "LIVE" : isFr ? "Hors ligne" : "Offline"}</span>
            </span>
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

      <MindoraCard className="space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFr ? "Filtrer par étudiant ou action..." : "Filter by student or event..."}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <BottomSheetPicker
            sheetTitle={isFr ? "Type d'activité" : "Activity Type"}
            value={typeFilter}
            options={ACTIVITY_TYPE_OPTIONS.map((opt) => ({
              value: opt.id,
              label: isFr ? opt.fr : opt.en,
            }))}
            onSelect={setTypeFilter}
            buttonClassName="!mt-0 min-h-[42px]"
          />
        </div>
      </MindoraCard>

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : events.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun événement trouvé" : "No matching activity"}
          description={
            isFr
              ? "Aucune activité enregistrée pour ces critères."
              : "No activity records match the active filter."
          }
        />
      ) : (
        <MindoraCard className="divide-y divide-slate-100 p-0 sm:p-0 dark:divide-[#2D3748]">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                    {ev.type}
                  </span>
                  {ev.actorId ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/users/${ev.actorId}`)}
                      className="text-xs font-bold text-slate-900 hover:text-indigo-600 hover:underline dark:text-white dark:hover:text-[#818CF8]"
                    >
                      {ev.actorName}
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {ev.actorName}
                    </span>
                  )}
                  {ev.targetLabel && (
                    <span className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                      · {ev.targetLabel}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-700 dark:text-[#E2E8F0]">
                  {isFr ? ev.summaryFr : ev.summary}
                </p>
              </div>
              <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                {formatDateTimeShort(ev.createdAt)}
              </span>
            </div>
          ))}
        </MindoraCard>
      )}
    </div>
  );
};

export const AdminGroupsControlView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchGroups,
    adminFetchGroupMessages,
    adminToggleSuspendGroup,
    adminDeleteGroup,
    adminFlagMessage,
    adminDeleteMessage,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "groups.moderate");

  const [groups, setGroups] = useState<AdminGroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "suspended">("all");
  const [search, setSearch] = useState("");
  const [inspecting, setInspecting] = useState<{
    group: StudyGroup;
    messages: GroupMessage[];
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminGroupSummary | null>(null);

  const loadGroups = useCallback(async () => {
    setLoading(true);
    const list = await adminFetchGroups();
    setGroups(list);
    setLoading(false);
  }, [adminFetchGroups]);

  useEffect(() => {
    if (!isAdmin) return;
    loadGroups();
  }, [isAdmin, loadGroups]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return groups.filter((g) => {
      if (filter === "active" && g.suspended) return false;
      if (filter === "suspended" && !g.suspended) return false;
      if (
        needle &&
        !`${g.name} ${g.subject} ${g.level} ${g.createdByName || ""}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    });
  }, [filter, groups, search]);

  if (!isAdmin) {
    return <AdminAccessGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  const openInspector = async (groupId: string) => {
    const res = await adminFetchGroupMessages(groupId);
    if (res) {
      setInspecting(res);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={s.admin.groups}
        subtitle={
          isFr
            ? "Inspectez tous les groupes publics et privés, consultez leurs messages et suspendez si nécessaire."
            : "Inspect all study groups, review chat messages, and suspend or delete groups."
        }
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => navigate("/admin/study-groups")}
            className="btn-interactive min-h-[40px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            {isFr ? "Créer groupe officiel" : "Manage Official Groups"}
          </button>
        }
      />

      <MindoraCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFr ? "Rechercher un groupe..." : "Search groups..."}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <div className="flex gap-1.5">
            {(
              [
                { id: "all", label: s.common.all },
                { id: "active", label: isFr ? "Actifs" : "Active" },
                { id: "suspended", label: isFr ? "Suspendus" : "Suspended" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  filter === tab.id
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </MindoraCard>

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          illustration="groups"
          title={isFr ? "Aucun groupe correspondant" : "No groups found"}
          description={
            isFr
              ? "Essayez un autre filtre ou mot-clé."
              : "Adjust your search or status filter."
          }
        />
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {filtered.map((g) => (
            <MindoraCard
              key={g.id}
              className={`flex flex-col justify-between gap-3.5 p-4 ${
                g.suspended ? "border-rose-300 dark:border-rose-900/70" : ""
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                      {g.subject}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-[#1E2433] dark:text-[#94A3B8]">
                      {g.visibility}
                    </span>
                    {g.suspended && (
                      <span className="rounded-lg bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        {isFr ? "Suspendu" : "Suspended"}
                      </span>
                    )}
                  </div>
                  {g.flaggedCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Flag className="h-3 w-3" />
                      {g.flaggedCount}
                    </span>
                  )}
                </div>

                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {g.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  {g.level} · {g.memberCount} {isFr ? "membres" : "members"} · {g.messageCount}{" "}
                  {isFr ? "messages" : "messages"}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                <button
                  type="button"
                  onClick={() => openInspector(g.id)}
                  className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{isFr ? "Messages" : "Inspect"}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const updated = await adminToggleSuspendGroup(g.id, !g.suspended);
                    if (updated) setGroups(updated);
                  }}
                  className={`btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    g.suspended
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                  }`}
                >
                  {g.suspended ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
                  <span>{g.suspended ? s.admin.unsuspend : s.admin.suspend}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(g)}
                  className="btn-interactive ml-auto inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{s.common.delete}</span>
                </button>
              </div>
            </MindoraCard>
          ))}
        </div>
      )}

      <ResponsiveModal
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={inspecting?.group.name || (isFr ? "Messages du groupe" : "Group Messages")}
        closeLabel={s.common.close}
        maxWidthClass="max-w-2xl"
      >
        {inspecting && (
          <div className="space-y-3">
            {inspecting.messages.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Aucun message dans ce groupe." : "No messages in this group yet."}
              </p>
            ) : (
              inspecting.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-xl border p-3 text-xs ${
                    msg.flagged
                      ? "border-amber-300 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-950/20"
                      : "border-slate-200 bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {msg.senderName}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {formatDateTimeShort(msg.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-slate-700 dark:text-[#E2E8F0]">
                    {msg.deletedAt ? (isFr ? "[Message supprimé]" : "[Message deleted]") : msg.content}
                  </p>
                  {!msg.deletedAt && (
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminFlagMessage(msg.id, "Admin review");
                          await openInspector(inspecting.group.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                      >
                        <Flag className="h-3 w-3" />
                        <span>{msg.flagged ? (isFr ? "Retirer flag" : "Unflag") : s.admin.flag}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminDeleteMessage(msg.id);
                          await openInspector(inspecting.group.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:border-rose-900/60 dark:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{s.common.delete}</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </ResponsiveModal>

      <ResponsiveModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={isFr ? "Supprimer le groupe ?" : "Delete Study Group?"}
        closeLabel={s.common.cancel}
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
              {isFr
                ? `Voulez-vous supprimer définitivement "${deleteTarget.name}" et masquer ses discussions ?`
                : `Permanently delete "${deleteTarget.name}" and hide its chat history?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]"
              >
                {s.common.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await adminDeleteGroup(deleteTarget.id);
                  if (ok) {
                    setGroups((prev) => prev.filter((x) => x.id !== deleteTarget.id));
                    setDeleteTarget(null);
                  }
                }}
                className="min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                {s.common.delete}
              </button>
            </div>
          </div>
        )}
      </ResponsiveModal>
    </div>
  );
};

export const AdminMessagesModerationView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchMessages,
    adminFlagMessage,
    adminDeleteMessage,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "messages.moderate");

  const [messages, setMessages] = useState<AdminMessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState<"all" | "group" | "dm">("all");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [search, setSearch] = useState("");

  const loadMessages = useCallback(async () => {
    setLoading(true);
    const list = await adminFetchMessages({
      kind,
      flagged: flaggedOnly,
      q: search.trim() || undefined,
    });
    setMessages(list);
    setLoading(false);
  }, [adminFetchMessages, flaggedOnly, kind, search]);

  useEffect(() => {
    if (!isAdmin) return;
    loadMessages();
  }, [isAdmin, loadMessages]);

  if (!isAdmin) {
    return <AdminAccessGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={s.admin.messages}
        subtitle={
          isFr
            ? "Modérez les messages des groupes et des discussions privées."
            : "Moderate group chat and direct messages across the platform."
        }
        onBack={goBack}
      />

      <MindoraCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isFr ? "Rechercher texte ou expéditeur..." : "Search message or sender..."}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(["all", "group", "dm"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  kind === k
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                }`}
              >
                {k === "all" ? s.common.all : k === "group" ? (isFr ? "Groupes" : "Groups") : "DM"}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setFlaggedOnly((v) => !v)}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                flaggedOnly
                  ? "bg-amber-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{isFr ? "Signalés" : "Flagged"}</span>
            </button>
          </div>
        </div>
      </MindoraCard>

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : messages.length === 0 ? (
        <EmptyState
          illustration="dm"
          title={isFr ? "Aucun message à afficher" : "No messages found"}
          description={
            isFr
              ? "Aucun message ne correspond à ces filtres."
              : "No messages match the current filters."
          }
        />
      ) : (
        <MindoraCard className="divide-y divide-slate-100 p-0 sm:p-0 dark:divide-[#2D3748]">
          {messages.map((msg) => (
            <div key={msg.id} className="space-y-2 px-4 py-3.5 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-bold uppercase ${
                      msg.kind === "group"
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]"
                        : "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                    }`}
                  >
                    {msg.kind}
                  </span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {msg.senderName}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    → {msg.containerName}
                  </span>
                  {msg.flagged && (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Flag className="h-3 w-3" />
                      {msg.flaggedReason || (isFr ? "Marqué" : "Flagged")}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {formatDateTimeShort(msg.timestamp)}
                </span>
              </div>

              <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
                {msg.content}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {msg.senderId && (
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/users/${msg.senderId}`)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                  >
                    {isFr ? "Voir auteur" : "View Author"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const nextFlag = await adminFlagMessage(
                      msg.id,
                      msg.flagged ? undefined : "Flagged by moderator"
                    );
                    if (nextFlag !== null) {
                      setMessages((prev) =>
                        prev.map((m) => (m.id === msg.id ? { ...m, flagged: nextFlag } : m))
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-300 px-2.5 py-1 text-[11px] font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-300"
                >
                  <Flag className="h-3 w-3" />
                  <span>{msg.flagged ? (isFr ? "Retirer flag" : "Unflag") : s.admin.flag}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await adminDeleteMessage(msg.id);
                    if (ok) {
                      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{s.common.delete}</span>
                </button>
              </div>
            </div>
          ))}
        </MindoraCard>
      )}
    </div>
  );
};

export const AdminReportsView: React.FC = () => {
  const { state, goBack, navigate, adminFetchReports, adminResolveReport } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "reports.manage");

  const [reports, setReports] = useState<ContentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<ReportStatus>("pending");
  const [actingId, setActingId] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    const list = await adminFetchReports(statusFilter);
    setReports(list);
    setLoading(false);
  }, [adminFetchReports, statusFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    loadReports();
  }, [isAdmin, loadReports]);

  if (!isAdmin) {
    return <AdminAccessGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  const handleAction = async (
    rep: ContentReport,
    status: "resolved" | "rejected",
    action?: ContentReport["resolutionAction"]
  ) => {
    if (actingId) return;
    setActingId(rep.id);
    const updated = await adminResolveReport(rep.id, { status, action });
    setActingId(null);
    if (updated) {
      setReports((prev) => prev.filter((r) => r.id !== rep.id));
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={s.admin.reports}
        subtitle={
          isFr
            ? "Traitez les signalements utilisateurs : supprimer le contenu, suspendre l'auteur ou rejeter."
            : "Review user reports: delete offending content, suspend accounts or groups, or dismiss."
        }
        onBack={goBack}
      />

      <AdminGuidingBanner
        isFr={isFr}
        where={
          isFr
            ? "Modération · File des signalements utilisateurs."
            : "Moderation · User reports queue."
        }
        what={
          isFr
            ? "Traiter chaque signalement : rejeter, supprimer le contenu ou suspendre l'auteur/groupe."
            : "Resolve each report: dismiss, delete offending content, or suspend the user/group."
        }
        how={
          isFr
            ? "Filtrez par statut puis sélectionnez l'action adaptée avec confirmation."
            : "Filter by status and apply the appropriate confirmed moderation action."
        }
      />

      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "pending", label: isFr ? "En attente" : "Pending" },
            { id: "resolved", label: isFr ? "Résolus" : "Resolved" },
            { id: "rejected", label: isFr ? "Rejetés" : "Dismissed" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              statusFilter === tab.id
                ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                : "border border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <CardListSkeleton cards={3} />
      ) : reports.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun signalement dans cette file" : "Queue is clear"}
          description={
            isFr
              ? "Aucun signalement correspondant à ce statut."
              : "No reports found for the selected status."
          }
        />
      ) : (
        <div className="space-y-3.5">
          {reports.map((rep) => (
            <MindoraCard key={rep.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-rose-100 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                    {rep.targetType}
                  </span>
                  {rep.reportedUserName && (
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {rep.reportedUserName}
                    </span>
                  )}
                  <span className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    · {isFr ? "Signalé par" : "Reported by"} {rep.reporterName}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {formatDateTimeShort(rep.createdAt)}
                </span>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-[#2D3748] dark:bg-[#0A0E1A]">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {isFr ? "Motif :" : "Reason:"} {rep.reason}
                </p>
                {rep.preview && (
                  <p className="mt-1 whitespace-pre-wrap break-words text-slate-600 dark:text-[#94A3B8]">
                    “{rep.preview}”
                  </p>
                )}
              </div>

              {rep.status === "pending" ? (
                <div className="flex flex-wrap gap-2">
                  {(rep.targetType === "group_message" || rep.targetType === "dm_message") && (
                    <button
                      type="button"
                      disabled={actingId === rep.id}
                      onClick={() => handleAction(rep, "resolved", "content_deleted")}
                      className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{isFr ? "Supprimer le contenu" : "Delete Content"}</span>
                    </button>
                  )}
                  {rep.reportedUserId && (
                    <button
                      type="button"
                      disabled={actingId === rep.id}
                      onClick={() => handleAction(rep, "resolved", "user_suspended")}
                      className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      <UserX className="h-3.5 w-3.5" />
                      <span>{isFr ? "Suspendre l'auteur" : "Suspend Author"}</span>
                    </button>
                  )}
                  {rep.targetType === "group" && (
                    <button
                      type="button"
                      disabled={actingId === rep.id}
                      onClick={() => handleAction(rep, "resolved", "group_suspended")}
                      className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>{isFr ? "Suspendre le groupe" : "Suspend Group"}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={actingId === rep.id}
                    onClick={() => handleAction(rep, "rejected", "dismissed")}
                    className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    <span>{s.admin.reject}</span>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Décision :" : "Resolution:"} {rep.resolutionAction || rep.status} ·{" "}
                  {formatDateTimeShort(rep.resolvedAt)}
                </p>
              )}
            </MindoraCard>
          ))}
        </div>
      )}
    </div>
  );
};

export const AdminUsersListView: React.FC = () => {
  const { state, goBack, navigate, adminFetchUsers, adminToggleSuspendUser } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "users.read");
  const canModerateUsers = hasAdminPermission(state.user.role, "users.moderate");

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const list = await adminFetchUsers({
      q: search.trim() || undefined,
      role: roleFilter,
      status: statusFilter,
    });
    setUsers(list);
    setLoading(false);
  }, [adminFetchUsers, roleFilter, search, statusFilter]);

  useEffect(() => {
    if (!isAdmin) return;
    loadUsers();
  }, [isAdmin, loadUsers]);

  if (!isAdmin) {
    return <AdminAccessGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={s.admin.users}
        subtitle={
          isFr
            ? "Inspectez tous les comptes étudiants et admins, leur activité et leurs suspensions."
            : "Inspect all student and admin accounts, activity metrics, and suspension state."
        }
        onBack={goBack}
      />

      <AdminGuidingBanner
        isFr={isFr}
        where={
          isFr
            ? "Utilisateurs · Annuaire complet des comptes étudiants et équipe."
            : "Users · Full directory of student and staff accounts."
        }
        what={
          isFr
            ? "Consulter l'activité, suspendre/réactiver, changer le rôle, gérer l'abonnement ou révoquer les sessions."
            : "Inspect activity, suspend/restore, update roles, adjust plans, or revoke sessions."
        }
        how={
          isFr
            ? "Recherchez un compte puis cliquez dessus pour ouvrir sa fiche détaillée."
            : "Search for an account and tap it to open the detailed user inspector."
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
              placeholder={isFr ? "Nom, email, ville..." : "Name, email, city..."}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <BottomSheetPicker
            sheetTitle={isFr ? "Filtrer par rôle" : "Filter by Role"}
            value={roleFilter}
            options={[
              { value: "all", label: isFr ? "Tous les rôles" : "All Roles" },
              ...ALL_USER_ROLES.map((r) => ({
                value: r,
                label: isFr ? ADMIN_ROLE_METADATA[r].labelFr : ADMIN_ROLE_METADATA[r].labelEn,
              })),
            ]}
            onSelect={setRoleFilter}
            buttonClassName="!mt-0 min-h-[42px]"
          />
          <BottomSheetPicker
            sheetTitle={isFr ? "Filtrer par statut" : "Filter by Status"}
            value={statusFilter}
            options={[
              { value: "all", label: isFr ? "Tous les statuts" : "All Statuses" },
              { value: "active", label: isFr ? "Actifs" : "Active" },
              { value: "suspended", label: isFr ? "Suspendus" : "Suspended" },
            ]}
            onSelect={setStatusFilter}
            buttonClassName="!mt-0 min-h-[42px]"
          />
        </div>
      </MindoraCard>

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : users.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun utilisateur trouvé" : "No users found"}
          description={
            isFr
              ? "Aucun compte ne correspond aux filtres sélectionnés."
              : "No accounts match the selected filters."
          }
        />
      ) : (
        <div className="space-y-2.5">
          {users.map((u) => (
            <MindoraCard key={u.id} className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => navigate(`/admin/users/${u.id}`)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-display text-xs font-bold text-white">
                    {u.initials || "ST"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                        {u.name}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-slate-600 dark:bg-[#1E2433] dark:text-[#94A3B8]">
                        {u.role}
                      </span>
                      {u.suspended && (
                        <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          {isFr ? "Suspendu" : "Suspended"}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                      {u.email} · {u.level} · {u.xp} XP · {u.streakDays}d
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/users/${u.id}`)}
                    className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{isFr ? "Inspecter" : "Inspect"}</span>
                  </button>
                  {canModerateUsers && u.id !== state.user.id && (
                    <button
                      type="button"
                      onClick={async () => {
                        const updated = await adminToggleSuspendUser(u.id, !u.suspended);
                        if (updated) {
                          setUsers((prev) => prev.map((x) => (x.id === u.id ? updated : x)));
                        }
                      }}
                      className={`btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                        u.suspended
                          ? "bg-emerald-600 text-white hover:bg-emerald-700"
                          : "border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                      }`}
                    >
                      {u.suspended ? <UserCheck className="h-3.5 w-3.5" /> : <UserX className="h-3.5 w-3.5" />}
                      <span>{u.suspended ? s.admin.unsuspend : s.admin.suspend}</span>
                    </button>
                  )}
                </div>
              </div>
            </MindoraCard>
          ))}
        </div>
      )}
    </div>
  );
};

export const AdminUserDetailView: React.FC<{ userId: string }> = ({ userId }) => {
  const {
    state,
    goBack,
    navigate,
    adminFetchUserActivity,
    adminToggleSuspendUser,
    adminUpdateUserRole,
    adminRevokeUserSessions,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "users.read");
  const canModerateUsers = hasAdminPermission(state.user.role, "users.moderate");
  const canManageRoles = hasAdminPermission(state.user.role, "roles.manage");

  const [payload, setPayload] = useState<AdminUserActivityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"profile" | "activity" | "groups" | "messages" | "documents">(
    "profile"
  );
  const [pendingRole, setPendingRole] = useState<UserRole | null>(null);
  const [revokeSessionsOpen, setRevokeSessionsOpen] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    const data = await adminFetchUserActivity(userId);
    setPayload(data);
    setLoading(false);
  }, [adminFetchUserActivity, userId]);

  useEffect(() => {
    if (!isAdmin) return;
    loadDetail();
  }, [isAdmin, loadDetail]);

  if (!isAdmin) {
    return <AdminAccessGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  const tabs: Array<{ id: typeof tab; label: string; count?: number }> = [
    { id: "profile", label: isFr ? "Profil" : "Profile" },
    { id: "activity", label: isFr ? "Activité" : "Activity", count: payload?.activities.length || 0 },
    { id: "groups", label: isFr ? "Groupes" : "Groups", count: payload?.groups.length || 0 },
    { id: "messages", label: isFr ? "Messages" : "Messages", count: payload?.messages.length || 0 },
    { id: "documents", label: isFr ? "Documents" : "Documents", count: payload?.documents.length || 0 },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={payload?.user.name || (isFr ? "Détail utilisateur" : "User Inspector")}
        subtitle={payload?.user.email}
        onBack={goBack}
        actions={
          payload && payload.user.id !== state.user.id ? (
            <div className="flex flex-wrap items-center gap-2">
              {canManageRoles && (
                <button
                  type="button"
                  onClick={() => setRevokeSessionsOpen(true)}
                  className="btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{isFr ? "Révoquer sessions" : "Force Sign-Out"}</span>
                </button>
              )}
              {canModerateUsers && (
                <button
                  type="button"
                  onClick={async () => {
                    const updated = await adminToggleSuspendUser(
                      payload.user.id,
                      !payload.user.suspended
                    );
                    if (updated) {
                      setPayload((prev) => (prev ? { ...prev, user: updated } : prev));
                    }
                  }}
                  className={`btn-interactive inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${
                    payload.user.suspended
                      ? "bg-emerald-600 text-white hover:bg-emerald-700"
                      : "bg-rose-600 text-white hover:bg-rose-700"
                  }`}
                >
                  {payload.user.suspended ? (
                    <UserCheck className="h-4 w-4" />
                  ) : (
                    <UserX className="h-4 w-4" />
                  )}
                  <span>{payload.user.suspended ? s.admin.unsuspend : s.admin.suspend}</span>
                </button>
              )}
            </div>
          ) : undefined
        }
      />

      {loading ? (
        <CardListSkeleton cards={3} />
      ) : !payload ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Utilisateur introuvable" : "User not found"}
          description={
            isFr ? "Ce compte n'existe pas ou a été supprimé." : "Account does not exist."
          }
        />
      ) : (
        <>
          <MindoraCard className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-[#0A0E1A]">
              <p className="font-display text-lg font-bold tabular-nums text-indigo-600 dark:text-[#818CF8]">
                {payload.user.xp}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">XP</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-[#0A0E1A]">
              <p className="font-display text-lg font-bold tabular-nums text-amber-600 dark:text-[#FBBF24]">
                {payload.user.streakDays}d
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">{s.home.streak}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-[#0A0E1A]">
              <p className="font-display text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {payload.user.credits}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">{s.common.credits}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-[#0A0E1A]">
              <p className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {payload.user.aiMessagesCount}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Prompts IA" : "AI Prompts"}
              </p>
            </div>
          </MindoraCard>

          <div className="flex flex-wrap gap-2">
            {tabs.map((tItem) => (
              <button
                key={tItem.id}
                type="button"
                onClick={() => setTab(tItem.id)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === tItem.id
                    ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border border-slate-200 bg-white text-slate-700 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                }`}
              >
                <span>{tItem.label}</span>
                {typeof tItem.count === "number" && (
                  <span className="font-mono text-[11px] opacity-75 tabular-nums">
                    {tItem.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {tab === "profile" && (
            <MindoraCard className="grid gap-4 p-5 sm:grid-cols-2">
              <div className="space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                    {isFr ? "Rôle :" : "Role:"}
                  </span>
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-[#818CF8]">
                    {payload.user.role}
                  </span>
                </div>
                {canManageRoles && payload.user.id !== state.user.id && (
                  <div className="pt-1">
                    <BottomSheetPicker
                      label={isFr ? "Modifier le rôle RBAC" : "Change RBAC Role"}
                      sheetTitle={isFr ? "Choisir le rôle RBAC" : "Select RBAC Role"}
                      value={payload.user.role}
                      options={ALL_USER_ROLES.map((r) => ({
                        value: r,
                        label: isFr
                          ? `${ADMIN_ROLE_METADATA[r].labelFr} (${r})`
                          : `${ADMIN_ROLE_METADATA[r].labelEn} (${r})`,
                        subtitle: isFr ? ADMIN_ROLE_METADATA[r].descFr : ADMIN_ROLE_METADATA[r].descEn,
                      }))}
                      onSelect={(nextRole) => {
                        if (nextRole !== payload.user.role) {
                          setPendingRole(nextRole as UserRole);
                        }
                      }}
                      buttonClassName="min-h-[42px]"
                    />
                  </div>
                )}
                <p>
                  <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                    {isFr ? "Système & Niveau :" : "Level:"}
                  </span>{" "}
                  <span className="text-slate-900 dark:text-white">
                    {payload.user.educationSystem} · {payload.user.level}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                    {s.profile.school}:
                  </span>{" "}
                  <span className="text-slate-900 dark:text-white">
                    {payload.user.school || "—"}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                    {s.profile.fieldOfStudy}:
                  </span>{" "}
                  <span className="text-slate-900 dark:text-white">
                    {payload.fieldOfStudy || "—"}
                  </span>
                </p>
              </div>
              <div className="space-y-2 text-xs">
                <p>
                  <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                    {s.profile.city}:
                  </span>{" "}
                  <span className="text-slate-900 dark:text-white">
                    {[payload.user.city, payload.user.country].filter(Boolean).join(", ")}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                    {isFr ? "Inscrit :" : "Joined:"}
                  </span>{" "}
                  <span className="font-mono text-slate-900 dark:text-white">
                    {formatDateTimeShort(payload.user.createdAt)}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                    {isFr ? "Dernière activité :" : "Last Active:"}
                  </span>{" "}
                  <span className="font-mono text-slate-900 dark:text-white">
                    {formatDateTimeShort(payload.user.lastActivityAt)}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">Bio:</span>{" "}
                  <span className="text-slate-900 dark:text-white">{payload.bio || "—"}</span>
                </p>
              </div>
            </MindoraCard>
          )}

          {tab === "activity" && (
            <MindoraCard className="divide-y divide-slate-100 p-0 sm:p-0 dark:divide-[#2D3748]">
              {payload.activities.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Aucune activité récente." : "No recent activity."}
                </p>
              ) : (
                payload.activities.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <div className="min-w-0">
                      <span className="mr-2 rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                        {ev.type}
                      </span>
                      <span className="text-slate-800 dark:text-[#E2E8F0]">
                        {isFr ? ev.summaryFr : ev.summary}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-slate-400">
                      {formatDateTimeShort(ev.createdAt)}
                    </span>
                  </div>
                ))
              )}
            </MindoraCard>
          )}

          {tab === "groups" && (
            <MindoraCard className="divide-y divide-slate-100 p-0 sm:p-0 dark:divide-[#2D3748]">
              {payload.groups.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Aucun groupe rejoint." : "No joined groups."}
                </p>
              ) : (
                payload.groups.map((g) => (
                  <div key={g.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{g.name}</p>
                      <p className="text-slate-500 dark:text-[#94A3B8]">
                        {g.subject} · {g.role}
                      </p>
                    </div>
                    {g.suspended && (
                      <span className="rounded-lg bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        {isFr ? "Suspendu" : "Suspended"}
                      </span>
                    )}
                  </div>
                ))
              )}
            </MindoraCard>
          )}

          {tab === "messages" && (
            <MindoraCard className="divide-y divide-slate-100 p-0 sm:p-0 dark:divide-[#2D3748]">
              {payload.messages.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Aucun message envoyé." : "No messages sent."}
                </p>
              ) : (
                payload.messages.map((m) => (
                  <div key={m.id} className="space-y-1 px-4 py-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-indigo-600 dark:text-[#818CF8]">
                        [{m.kind}] {m.containerName}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatDateTimeShort(m.timestamp)}
                      </span>
                    </div>
                    <p className="break-words text-slate-800 dark:text-[#E2E8F0]">{m.content}</p>
                  </div>
                ))
              )}
            </MindoraCard>
          )}

          {tab === "documents" && (
            <MindoraCard className="divide-y divide-slate-100 p-0 sm:p-0 dark:divide-[#2D3748]">
              {payload.documents.length === 0 ? (
                <p className="p-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Aucun document uploadé." : "No documents uploaded."}
                </p>
              ) : (
                payload.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">{doc.title}</p>
                      <p className="text-slate-500 dark:text-[#94A3B8]">
                        {doc.subject} · {doc.level} · {doc.status}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono font-bold text-amber-600 dark:text-[#FBBF24]">
                      +{doc.creditsAwarded}
                    </span>
                  </div>
                ))
              )}
            </MindoraCard>
          )}
        </>
      )}
      <ConfirmActionModal
        open={Boolean(pendingRole)}
        onClose={() => setPendingRole(null)}
        onConfirm={async () => {
          if (!payload || !pendingRole || actionBusy) return;
          setActionBusy(true);
          const updated = await adminUpdateUserRole(payload.user.id, pendingRole);
          setActionBusy(false);
          setPendingRole(null);
          if (updated) {
            setPayload((prev) => (prev ? { ...prev, user: updated } : prev));
          }
        }}
        busy={actionBusy}
        destructive={false}
        title={isFr ? "Confirmer le changement de rôle" : "Confirm Role Update"}
        description={
          payload && pendingRole
            ? isFr
              ? `Changer le rôle de ${payload.user.name} vers « ${pendingRole} » ? Cette modification prend effet immédiatement.`
              : `Change ${payload.user.name}'s role to "${pendingRole}"? This takes effect immediately.`
            : ""
        }
        confirmLabel={isFr ? "Appliquer" : "Apply"}
      />

      <ConfirmActionModal
        open={revokeSessionsOpen}
        onClose={() => setRevokeSessionsOpen(false)}
        onConfirm={async () => {
          if (!payload || actionBusy) return;
          setActionBusy(true);
          await adminRevokeUserSessions(payload.user.id);
          setActionBusy(false);
          setRevokeSessionsOpen(false);
        }}
        busy={actionBusy}
        destructive
        title={isFr ? "Révoquer toutes les sessions" : "Revoke All User Sessions"}
        description={
          payload
            ? isFr
              ? `Tous les appareils de ${payload.user.name} seront déconnectés immédiatement.`
              : `All active sessions for ${payload.user.name} will be signed out immediately.`
            : ""
        }
        confirmLabel={isFr ? "Tout révoquer" : "Revoke All"}
      />
    </div>
  );
};

export const AdminMetricsView: React.FC = () => {
  const { state, goBack, navigate, adminFetchMetrics } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "analytics.read");

  const [metrics, setMetrics] = useState<AdminMetricsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    adminFetchMetrics().then((data) => {
      if (active) {
        setMetrics(data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [adminFetchMetrics, isAdmin]);

  if (!isAdmin) {
    return <AdminAccessGuard onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        title={s.admin.metrics}
        subtitle={
          isFr
            ? "Indicateurs calculés uniquement à partir de la base réelle : engagement, rétention et conversion."
            : "Real database metrics: engagement, retention cohorts, onboarding funnel, and conversion."
        }
        onBack={goBack}
      />

      {loading ? (
        <CardListSkeleton cards={4} />
      ) : !metrics ? (
        <EmptyState
          illustration="dashboard"
          title={isFr ? "Données indisponibles" : "Metrics unavailable"}
          description={
            isFr
              ? "Impossible de charger les indicateurs pour le moment."
              : "Could not load platform metrics."
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">DAU (24h)</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-indigo-600 dark:text-[#818CF8]">
                {metrics.dau}
              </p>
            </MindoraCard>
            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">WAU (7j)</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {metrics.wau}
              </p>
            </MindoraCard>
            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">MAU (30j)</p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {metrics.mau}
              </p>
            </MindoraCard>
            <MindoraCard className="p-4">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Abonnés payants" : "Paid Subscribers"}
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {metrics.paidSubscribersCount}
              </p>
            </MindoraCard>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <MindoraCard className="space-y-4 p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
                <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                <span>{isFr ? "Rétention & Conversion" : "Retention & Conversion"}</span>
              </h2>
              <div className="space-y-3">
                {[
                  { label: isFr ? "Rétention J1" : "D1 Retention", pct: metrics.retentionJ1Percent },
                  { label: isFr ? "Rétention J7" : "D7 Retention", pct: metrics.retentionJ7Percent },
                  { label: isFr ? "Rétention J30" : "D30 Retention", pct: metrics.retentionJ30Percent },
                  { label: isFr ? "Conversion Gratuit → Payant" : "Free to Paid", pct: metrics.freeToPaidPercent },
                  { label: isFr ? "Taux d'attrition / suspension" : "Churn / Suspended", pct: metrics.churnPercent },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700 dark:text-[#E2E8F0]">{row.label}</span>
                      <span className="font-mono tabular-nums text-indigo-600 dark:text-[#818CF8]">
                        {row.pct}%
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[#1E2433]">
                      <div
                        className="h-full rounded-full bg-indigo-600 dark:bg-[#818CF8]"
                        style={{ width: `${Math.min(100, Math.max(0, row.pct))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </MindoraCard>

            <MindoraCard className="space-y-4 p-5">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
                <BarChart3 className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                <span>{isFr ? "Entonnoir d'onboarding" : "Onboarding Funnel"}</span>
              </h2>
              <div className="space-y-3">
                {metrics.onboardingFunnel.map((step) => (
                  <div key={step.step} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700 dark:text-[#E2E8F0]">
                        {isFr ? step.stepFr : step.step}
                      </span>
                      <span className="font-mono tabular-nums text-slate-500 dark:text-[#94A3B8]">
                        {step.count} ({step.percent}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[#1E2433]">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${Math.min(100, Math.max(0, step.percent))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </MindoraCard>
          </div>

          <MindoraCard className="space-y-3 p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <Layers className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
              <span>{isFr ? "Matières les plus actives" : "Top Active Subjects"}</span>
            </h2>
            {metrics.topSubjects.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Aucune matière enregistrée." : "No subject activity yet."}
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {metrics.topSubjects.map((sub) => (
                  <div
                    key={sub.subject}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-[#2D3748] dark:bg-[#0A0E1A]"
                  >
                    <span className="truncate font-semibold text-slate-800 dark:text-[#E2E8F0]">
                      {sub.subject}
                    </span>
                    <span className="ml-2 shrink-0 font-mono font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                      {sub.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </MindoraCard>
        </>
      )}
    </div>
  );
};
