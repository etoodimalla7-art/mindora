import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileSearch,
  FilterX,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  ADMIN_ROLE_METADATA,
  ALL_ADMIN_PERMISSIONS,
  ALL_USER_ROLES,
  AdminPermission,
  AdminUserSummary,
  AppLanguage,
  AuditLogCategory,
  AuditLogEntry,
  RbacRoleMatrixRow,
  UserRole,
  hasAdminPermission,
  isAdminRole,
} from "../types/mindora";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { DatePickerSheet } from "../components/PlannerCalendarWidgets";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  PageHeader,
  PaginationBar,
  PullToRefresh,
} from "../components/MindoraComponents";
import { CardListSkeleton } from "../components/Skeletons";
import { AdminGuidingBanner } from "../components/AdminGuidingBanner";

const PERMISSION_LABELS: Record<AdminPermission, { fr: string; en: string }> = {
  "audit.read": { fr: "Lire le journal d'audit", en: "Read Audit Logs" },
  "users.read": { fr: "Consulter les utilisateurs", en: "Inspect Users" },
  "users.moderate": { fr: "Suspendre / réactiver comptes", en: "Suspend / Restore Users" },
  "groups.moderate": { fr: "Modérer & créer des groupes", en: "Moderate & Manage Groups" },
  "messages.moderate": { fr: "Modérer les messages", en: "Moderate Messages" },
  "reports.manage": { fr: "Traiter les signalements", en: "Manage Reports" },
  "contributions.manage": { fr: "Valider les cours partagés", en: "Approve Contributions" },
  "content.manage": { fr: "Gérer contenus officiels", en: "Manage Official Content" },
  "analytics.read": { fr: "Consulter analytics & CSV", en: "View Analytics & CSV" },
  "billing.manage": { fr: "Gérer quotas & paiements", en: "Manage Quotas & Billing" },
  "support.manage": { fr: "Gérer support & feedbacks", en: "Manage Support & Feedback" },
  "faq.manage": { fr: "Éditer FAQ & À propos", en: "Edit FAQ & About Legal" },
  "notifications.broadcast": { fr: "Diffuser des annonces", en: "Broadcast Notifications" },
  "operations.manage": { fr: "Modérer les duels", en: "Moderate Quiz Battles" },
  "roles.manage": { fr: "Gérer rôles RBAC & sessions", en: "Manage RBAC & Force Sign-Out" },
};

const CATEGORY_BADGE_CLASS: Record<AuditLogCategory, string> = {
  auth: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
  session: "bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300",
  admin: "bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300",
  moderation: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  billing: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  rgpd: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

const CATEGORY_LABELS: Record<AuditLogCategory, { fr: string; en: string }> = {
  auth: { fr: "Authentification", en: "Authentication" },
  session: { fr: "Sessions", en: "Sessions" },
  admin: { fr: "Administration", en: "Administration" },
  moderation: { fr: "Modération", en: "Moderation" },
  billing: { fr: "Facturation", en: "Billing" },
  rgpd: { fr: "RGPD", en: "GDPR" },
};

function formatAuditTimestamp(iso?: string): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 19).replace("T", " ");
    return d.toLocaleString(undefined, {
      year: "numeric",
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

const PermissionDeniedCard: React.FC<{
  isFr: boolean;
  onBack: () => void;
  onConsole: () => void;
  requiredLabelFr: string;
  requiredLabelEn: string;
}> = ({ isFr, onBack, onConsole, requiredLabelFr, requiredLabelEn }) => (
  <div className="mx-auto max-w-3xl space-y-6">
    <PageHeader
      title={isFr ? "Permission insuffisante" : "Insufficient Permissions"}
      subtitle={
        isFr
          ? "Votre rôle actuel ne dispose pas des droits requis pour cet écran."
          : "Your current role does not grant access to this security console."
      }
      onBack={onBack}
    />
    <EmptyState
      illustration="learn"
      title={isFr ? "Accès RBAC restreint" : "RBAC Access Restricted"}
      description={
        isFr
          ? `Permission requise : ${requiredLabelFr}. Demandez à un Super Admin de mettre à jour votre rôle si nécessaire.`
          : `Required permission: ${requiredLabelEn}. Contact a Super Admin if you need elevated access.`
      }
      action={
        <button
          type="button"
          onClick={onConsole}
          className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          {isFr ? "Retour à la console" : "Back to Console"}
        </button>
      }
    />
  </div>
);

export const AdminAuditLogsView: React.FC = () => {
  const { state, goBack, navigate, adminFetchAuditLogs } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const canReadAudit =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "audit.read");

  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [availableEvents, setAvailableEvents] = useState<string[]>([]);
  const [availableActors, setAvailableActors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [eventFilter, setEventFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("all");
  const [targetFilter, setTargetFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [openDateField, setOpenDateField] = useState<"from" | "to" | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    const res = await adminFetchAuditLogs({
      q: query.trim() || undefined,
      category: categoryFilter,
      event: eventFilter,
      actor: actorFilter,
      target: targetFilter.trim() || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
      page,
      pageSize,
    });
    if (res) {
      setLogs(res.logs);
      setTotal(res.total);
      setAvailableEvents(res.availableEvents);
      setAvailableActors(res.availableActors);
    }
    setLoading(false);
  }, [
    actorFilter,
    adminFetchAuditLogs,
    categoryFilter,
    eventFilter,
    fromDate,
    page,
    pageSize,
    query,
    targetFilter,
    toDate,
  ]);

  useEffect(() => {
    if (!canReadAudit) return;
    loadLogs();
  }, [canReadAudit, loadLogs]);

  if (!canReadAudit) {
    return (
      <PermissionDeniedCard
        isFr={isFr}
        onBack={goBack}
        onConsole={() => navigate(isAdminRole(state.user.role) ? "/admin" : "/home")}
        requiredLabelFr="audit.read (Support, Modérateur, Admin ou Super Admin)"
        requiredLabelEn="audit.read (Support, Moderator, Admin, or Super Admin)"
      />
    );
  }

  const hasFilters =
    Boolean(query.trim()) ||
    categoryFilter !== "all" ||
    eventFilter !== "all" ||
    actorFilter !== "all" ||
    Boolean(targetFilter.trim()) ||
    Boolean(fromDate) ||
    Boolean(toDate);

  const resetFilters = () => {
    setQuery("");
    setCategoryFilter("all");
    setEventFilter("all");
    setActorFilter("all");
    setTargetFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  return (
    <PullToRefresh onRefresh={loadLogs}>
      <div className="mx-auto max-w-6xl space-y-5">
        <PageHeader
          title={isFr ? "Journal d'audit sécurité & admin" : "Security & Admin Audit Log"}
          subtitle={
            isFr
              ? "Consultez qui a effectué quelle action sensible, sur quel compte ou contenu, et depuis quelle adresse IP."
              : "Inspect sensitive admin, moderation, authentication, session, and GDPR actions with full actor and IP trail."
          }
          onBack={goBack}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/admin/roles")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              >
                <KeyRound className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                <span>{isFr ? "Rôles RBAC" : "RBAC Roles"}</span>
              </button>
              <button
                type="button"
                onClick={loadLogs}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                <span>{isFr ? "Actualiser" : "Refresh"}</span>
              </button>
            </div>
          }
        />

        <AdminGuidingBanner
          isFr={isFr}
          where={
            isFr
              ? "Statistiques & Sécurité · Journal d'audit immuable."
              : "Analytics & Security · Immutable audit trail."
          }
          what={
            isFr
              ? "Tracer chaque action admin, modération, connexion, IP et export de données."
              : "Audit every admin, moderation, login, IP, and data-export event."
          }
          how={
            isFr
              ? "Filtrez par catégorie, acteur ou événement puis inspectez le détail d'une ligne."
              : "Filter by category, actor, or event type, then inspect any entry."
          }
        />

        {/* Quick stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <MindoraCard className="p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Entrées correspondantes" : "Matching Entries"}
            </p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {total}
            </p>
          </MindoraCard>
          <MindoraCard className="p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Types d'actions" : "Action Types"}
            </p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-indigo-600 dark:text-[#818CF8]">
              {availableEvents.length}
            </p>
          </MindoraCard>
          <MindoraCard className="p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Acteurs suivis" : "Tracked Actors"}
            </p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {availableActors.length}
            </p>
          </MindoraCard>
          <MindoraCard className="p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Page affichée" : "Current Page"}
            </p>
            <p className="mt-1 font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {page} / {Math.max(1, Math.ceil(total / pageSize))}
            </p>
          </MindoraCard>
        </div>

        {/* Filters */}
        <MindoraCard className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Filtres d'audit" : "Audit Filters"}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              >
                <FilterX className="h-3.5 w-3.5" />
                <span>{isFr ? "Réinitialiser" : "Reset"}</span>
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={isFr ? "Action, IP, détail, cible..." : "Event, IP, details, target..."}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>

            <BottomSheetPicker
              sheetTitle={isFr ? "Catégorie d'audit" : "Audit Category"}
              value={categoryFilter}
              options={[
                { value: "all", label: isFr ? "Toutes catégories" : "All Categories" },
                ...(["admin", "moderation", "auth", "session", "billing", "rgpd"] as AuditLogCategory[]).map(
                  (cat) => ({
                    value: cat,
                    label: isFr ? CATEGORY_LABELS[cat].fr : CATEGORY_LABELS[cat].en,
                  })
                ),
              ]}
              onSelect={(val) => {
                setCategoryFilter(val);
                setPage(1);
              }}
              buttonClassName="!mt-0 min-h-[44px]"
            />

            <BottomSheetPicker
              sheetTitle={isFr ? "Type d'action exacte" : "Exact Event Type"}
              value={eventFilter}
              options={[
                { value: "all", label: isFr ? "Toutes les actions" : "All Action Types" },
                ...availableEvents.map((ev) => ({ value: ev, label: ev })),
              ]}
              onSelect={(val) => {
                setEventFilter(val);
                setPage(1);
              }}
              buttonClassName="!mt-0 min-h-[44px]"
            />

            <BottomSheetPicker
              sheetTitle={isFr ? "Filtrer par admin / acteur" : "Filter by Admin / Actor"}
              value={actorFilter}
              options={[
                { value: "all", label: isFr ? "Tous les acteurs" : "All Actors" },
                ...availableActors.map((actor) => ({ value: actor, label: actor })),
              ]}
              onSelect={(val) => {
                setActorFilter(val);
                setPage(1);
              }}
              buttonClassName="!mt-0 min-h-[44px]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={targetFilter}
              onChange={(e) => {
                setTargetFilter(e.target.value);
                setPage(1);
              }}
              placeholder={
                isFr ? "Utilisateur / ID cible (optionnel)" : "Target user / ID (optional)"
              }
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
            <button
              type="button"
              onClick={() => setOpenDateField("from")}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
                <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Du" : "From"}
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {fromDate || (isFr ? "Toutes" : "Any")}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setOpenDateField("to")}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
                <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Au" : "To"}
                </span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {toDate || (isFr ? "Toutes" : "Any")}
                </span>
              </span>
            </button>
          </div>
          <DatePickerSheet
            open={openDateField !== null}
            onClose={() => setOpenDateField(null)}
            title={
              openDateField === "from"
                ? isFr
                  ? "Date de début"
                  : "Start Date"
                : isFr
                  ? "Date de fin"
                  : "End Date"
            }
            value={openDateField === "from" ? fromDate : toDate}
            isFr={isFr}
            allowYearJump
            allowClear
            hideQuickChoices
            maxDate={openDateField === "from" && toDate ? toDate : undefined}
            minDate={openDateField === "to" && fromDate ? fromDate : undefined}
            onSelect={(iso) => {
              if (openDateField === "from") setFromDate(iso);
              else setToDate(iso);
              setPage(1);
            }}
          />
        </MindoraCard>

        {/* Log entries */}
        {loading ? (
          <CardListSkeleton cards={5} />
        ) : logs.length === 0 ? (
          <EmptyState
            illustration="learn"
            title={isFr ? "Aucune trace d'audit trouvée" : "No Audit Entries Found"}
            description={
              hasFilters
                ? isFr
                  ? "Aucun événement ne correspond aux filtres sélectionnés. Réinitialisez les filtres pour tout afficher."
                  : "No events match your current filters. Clear filters to view all logged security events."
                : isFr
                  ? "Aucune action sensible enregistrée pour le moment."
                  : "No sensitive actions have been recorded yet."
            }
            action={
              hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {isFr ? "Réinitialiser les filtres" : "Reset Filters"}
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-2.5">
            {logs.map((entry) => {
              const cat: AuditLogCategory = entry.category || "auth";
              const catLabel = isFr ? CATEGORY_LABELS[cat].fr : CATEGORY_LABELS[cat].en;
              return (
                <MindoraCard key={entry.id} className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                          CATEGORY_BADGE_CLASS[cat] || CATEGORY_BADGE_CLASS.auth
                        }`}
                      >
                        {catLabel}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        {entry.event}
                      </span>
                      {entry.actorRole && (
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#94A3B8]">
                          {entry.actorRole}
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 tabular-nums dark:text-[#94A3B8]">
                      <Clock className="h-3 w-3" />
                      {formatAuditTimestamp(entry.timestamp)}
                    </span>
                  </div>

                  <div className="grid gap-1.5 text-xs sm:grid-cols-3">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                        {isFr ? "Acteur : " : "Actor: "}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {entry.actorName || entry.actorEmail || entry.actorId || "System"}
                      </span>
                      {entry.actorEmail && entry.actorName && (
                        <span className="ml-1 text-[11px] text-slate-500 dark:text-[#94A3B8]">
                          ({entry.actorEmail})
                        </span>
                      )}
                    </div>

                    <div className="min-w-0">
                      <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                        {isFr ? "Cible : " : "Target: "}
                      </span>
                      <span className="text-slate-800 dark:text-[#E2E8F0]">
                        {entry.targetLabel ||
                          (entry.targetType && entry.targetId
                            ? `${entry.targetType}:${entry.targetId}`
                            : entry.targetId || "—")}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <span className="font-semibold text-slate-500 dark:text-[#94A3B8]">
                        IP :{" "}
                      </span>
                      <span className="font-mono text-slate-700 dark:text-[#CBD5E1]">
                        {entry.ip || "—"}
                      </span>
                    </div>
                  </div>

                  {entry.details && (
                    <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:bg-[#0A0E1A] dark:text-[#CBD5E1]">
                      {entry.details}
                    </p>
                  )}

                  {entry.userAgent && (
                    <p className="truncate font-mono text-[10px] text-slate-400 dark:text-[#64748B]">
                      UA: {entry.userAgent}
                    </p>
                  )}
                </MindoraCard>
              );
            })}
          </div>
        )}

        <PaginationBar
          page={page}
          pageSize={pageSize}
          totalItems={total}
          onPageChange={setPage}
        />
      </div>
    </PullToRefresh>
  );
};

export const AdminRolesView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchRoles,
    adminFetchUsers,
    adminUpdateUserRole,
  } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const isStaff = isAdminRole(state.user.role);
  const canManageRoles = hasAdminPermission(state.user.role, "roles.manage");

  const [roles, setRoles] = useState<RbacRoleMatrixRow[]>([]);
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [targetRole, setTargetRole] = useState<UserRole>("moderator");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [roleRows, userList] = await Promise.all([
      adminFetchRoles(),
      adminFetchUsers(),
    ]);
    setRoles(roleRows);
    setUsers(userList);
    setLoading(false);
  }, [adminFetchRoles, adminFetchUsers]);

  useEffect(() => {
    if (!isStaff) return;
    loadData();
  }, [isStaff, loadData]);

  const assignableUsers = useMemo(
    () => users.filter((u) => u.id !== state.user.id),
    [state.user.id, users]
  );

  const selectedUser = useMemo(
    () => assignableUsers.find((u) => u.id === selectedUserId) || null,
    [assignableUsers, selectedUserId]
  );

  if (!isStaff) {
    return (
      <PermissionDeniedCard
        isFr={isFr}
        onBack={goBack}
        onConsole={() => navigate("/home")}
        requiredLabelFr="Compte membre de l'équipe admin"
        requiredLabelEn="Admin staff account"
      />
    );
  }

  const handleAssignRole = async () => {
    if (!selectedUser || saving) return;
    setSaving(true);
    const updated = await adminUpdateUserRole(selectedUser.id, targetRole);
    setSaving(false);
    setConfirmOpen(false);
    if (updated) {
      await loadData();
    }
  };

  return (
    <PullToRefresh onRefresh={loadData}>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          title={isFr ? "Rôles & Permissions (RBAC)" : "Admin Roles & Permissions (RBAC)"}
          subtitle={
            isFr
              ? "Contrôlez précisément les permissions accordées à chaque rôle et affectez les accès de l'équipe."
              : "Inspect server-enforced RBAC permissions per role and assign staff roles safely."
          }
          onBack={goBack}
          actions={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate("/admin/audit-logs")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              >
                <FileSearch className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                <span>{isFr ? "Journal d'audit" : "Audit Log"}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/admin/users")}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <Users className="h-4 w-4" />
                <span>{isFr ? "Liste utilisateurs" : "User List"}</span>
              </button>
            </div>
          }
        />

        <AdminGuidingBanner
          isFr={isFr}
          where={
            isFr
              ? "Utilisateurs · Matrice des rôles et permissions (RBAC)."
              : "Users · Role & permission matrix (RBAC)."
          }
          what={
            isFr
              ? "Vérifier les droits par rôle et attribuer les accès équipe de façon contrôlée."
              : "Review permissions per role and assign staff access safely."
          }
          how={
            isFr
              ? "Sélectionnez un utilisateur et un rôle ci-dessous puis confirmez la modification."
              : "Pick an account and target role below, then confirm the change."
          }
        />

        {/* Role assignment widget (super_admin only) */}
        <MindoraCard className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
                <UserCog className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                <span>
                  {isFr ? "Attribuer un rôle à un compte" : "Assign Account Role"}
                </span>
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
                {canManageRoles
                  ? isFr
                    ? "Sélectionnez un utilisateur et son nouveau rôle RBAC. Chaque changement est tracé dans le journal d'audit."
                    : "Select a user and assign a server-enforced RBAC role. Every role change is recorded in the audit log."
                  : isFr
                    ? "Lecture seule : seul un Super Admin peut modifier les rôles d'administration."
                    : "Read-only view: only a Super Admin can modify staff RBAC roles."}
              </p>
            </div>
            <span className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 font-mono text-[11px] font-bold text-indigo-700 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-[#818CF8]">
              {isFr ? "Votre rôle : " : "Your role: "}
              {state.user.role}
            </span>
          </div>

          {canManageRoles && (
            <div className="grid gap-3 sm:grid-cols-3">
              <BottomSheetPicker
                sheetTitle={isFr ? "Choisir un utilisateur" : "Choose a User"}
                value={selectedUserId}
                placeholder={isFr ? "Sélectionner un compte..." : "Select an account..."}
                options={assignableUsers.map((u) => ({
                  value: u.id,
                  label: `${u.name} (${u.role})`,
                  subtitle: u.email,
                }))}
                onSelect={(val) => {
                  setSelectedUserId(val);
                  const found = assignableUsers.find((u) => u.id === val);
                  if (found) setTargetRole(found.role);
                }}
                buttonClassName="!mt-0 min-h-[44px]"
              />

              <BottomSheetPicker
                sheetTitle={isFr ? "Nouveau rôle RBAC" : "New RBAC Role"}
                value={targetRole}
                options={ALL_USER_ROLES.map((r) => ({
                  value: r,
                  label: isFr
                    ? `${ADMIN_ROLE_METADATA[r].labelFr} (${r})`
                    : `${ADMIN_ROLE_METADATA[r].labelEn} (${r})`,
                  subtitle: isFr ? ADMIN_ROLE_METADATA[r].descFr : ADMIN_ROLE_METADATA[r].descEn,
                }))}
                onSelect={(val) => setTargetRole(val as UserRole)}
                buttonClassName="!mt-0 min-h-[44px]"
              />

              <button
                type="button"
                disabled={!selectedUser || selectedUser.role === targetRole || saving}
                onClick={() => setConfirmOpen(true)}
                className="btn-interactive inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{isFr ? "Appliquer le rôle" : "Apply Role"}</span>
              </button>
            </div>
          )}
        </MindoraCard>

        {/* RBAC Role Cards & Permission Matrix */}
        {loading ? (
          <CardListSkeleton cards={4} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {roles.map((row) => (
              <MindoraCard key={row.role} className="space-y-3 p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      {row.role === "super_admin" ? (
                        <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                      ) : row.role === "student" ? (
                        <Users className="h-4 w-4 text-slate-500" />
                      ) : (
                        <Shield className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                      )}
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {isFr ? row.labelFr : row.labelEn}
                      </h3>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600 dark:bg-[#0A0E1A] dark:text-[#94A3B8]">
                        {row.role}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8]">
                      {isFr ? row.descFr : row.descEn}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-xl bg-slate-100 px-3 py-1.5 text-center dark:bg-[#0A0E1A]">
                    <p className="font-display text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                      {row.userCount}
                    </p>
                    <p className="text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                      {isFr ? "comptes" : "accounts"}
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                    {isFr
                      ? `Permissions (${row.permissions.length}/${ALL_ADMIN_PERMISSIONS.length})`
                      : `Permissions (${row.permissions.length}/${ALL_ADMIN_PERMISSIONS.length})`}
                  </p>
                  {row.permissions.length === 0 ? (
                    <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-[#0A0E1A] dark:text-[#94A3B8]">
                      <Lock className="h-3.5 w-3.5" />
                      <span>
                        {isFr
                          ? "Aucune permission d'administration (utilisateur standard)."
                          : "No administrative permissions (standard learner account)."}
                      </span>
                    </div>
                  ) : (
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      {ALL_ADMIN_PERMISSIONS.map((perm) => {
                        const granted = row.permissions.includes(perm);
                        return (
                          <div
                            key={perm}
                            className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] ${
                              granted
                                ? "bg-emerald-50/80 font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                                : "bg-slate-50/60 text-slate-400 dark:bg-[#0A0E1A]/60 dark:text-[#64748B]"
                            }`}
                          >
                            <CheckCircle2
                              className={`h-3.5 w-3.5 shrink-0 ${
                                granted
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "opacity-30"
                              }`}
                            />
                            <span className="truncate">
                              {isFr ? PERMISSION_LABELS[perm].fr : PERMISSION_LABELS[perm].en}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </MindoraCard>
            ))}
          </div>
        )}

        <ConfirmActionModal
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={handleAssignRole}
          busy={saving}
          destructive={false}
          title={isFr ? "Confirmer le changement de rôle" : "Confirm Role Update"}
          description={
            selectedUser
              ? isFr
                ? `Voulez-vous changer le rôle de ${selectedUser.name} (${selectedUser.email}) de « ${selectedUser.role} » vers « ${targetRole} » ? Cette action est enregistrée dans l'audit.`
                : `Change ${selectedUser.name} (${selectedUser.email}) from "${selectedUser.role}" to "${targetRole}"? This action is recorded in the security audit log.`
              : ""
          }
          confirmLabel={isFr ? "Confirmer" : "Confirm"}
        />
      </div>
    </PullToRefresh>
  );
};
