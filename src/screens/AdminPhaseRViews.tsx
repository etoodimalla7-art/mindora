import React, { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Bell,
  Bug,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ExternalLink,
  FileSearch,
  FileText,
  Flag,
  Globe,
  GripVertical,
  HelpCircle,
  Info,
  KeyRound,
  Layers,
  LifeBuoy,
  MessageSquare,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Send,
  Shield,
  ShieldCheck,
  Smartphone,
  Star,
  Trash2,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  ADMIN_ROLE_METADATA,
  AboutChangelogEntry,
  AboutMetadata,
  AboutTeamMember,
  AdminContributionItem,
  AdminOverviewPayload,
  AdminPermission,
  AppLanguage,
  BetaFeedbackItem,
  BetaFeedbackStatus,
  DocumentRecord,
  FaqCategory,
  FaqEntry,
  SupportContact,
  hasAdminPermission,
  isAdminRole,
} from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { PdfCanvasViewer } from "../components/PdfCanvasViewer";
import {
  EmptyState,
  MindoraCard,
  ModalContainer,
  PageHeader,
} from "../components/MindoraComponents";
import { CardListSkeleton } from "../components/Skeletons";
import { AdminGuidingBanner } from "../components/AdminGuidingBanner";

const AdminAccessDenied: React.FC<{ onBack: () => void; onHome: () => void; isFr: boolean }> = ({
  onBack,
  onHome,
  isFr,
}) => (
  <div className="space-y-6">
    <PageHeader title={isFr ? "Accès restreint" : "Admin Access Required"} onBack={onBack} />
    <EmptyState
      illustration="learn"
      title={isFr ? "Réservé aux administrateurs" : "Administrators Only"}
      description={
        isFr
          ? "Seuls les comptes administrateurs peuvent accéder à cette console."
          : "Only administrator accounts can access this management console."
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

export const AdminDashboardView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchOverview,
    setupTwoFactor,
    disableTwoFactor,
    showToast,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [totpSecret, setTotpSecret] = useState<string>("");
  const [otpauthUrl, setOtpauthUrl] = useState<string>("");
  const [totpCode, setTotpCode] = useState<string>("");
  const [disablePassword, setDisablePassword] = useState<string>("");
  const [loading2fa, setLoading2fa] = useState<boolean>(false);

  const isAdmin = isAdminRole(state.user.role);

  useEffect(() => {
    if (!isAdmin) return;
    let active = true;
    adminFetchOverview().then((data) => {
      if (active && data) setOverview(data);
    });
    return () => {
      active = false;
    };
  }, [adminFetchOverview, isAdmin]);

  if (!isAdmin) {
    return (
      <AdminAccessDenied onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }

  const handleLoadOrRotateQr = async (rotate = false) => {
    if (loading2fa) return;
    setLoading2fa(true);
    const res = await setupTwoFactor(undefined, rotate);
    setLoading2fa(false);
    if (res.ok && res.secret && res.otpauthUrl) {
      setTotpSecret(res.secret);
      setOtpauthUrl(res.otpauthUrl);
    }
  };

  const handleActivate2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading2fa || totpCode.trim().length < 6) return;
    setLoading2fa(true);
    const res = await setupTwoFactor(totpCode.trim(), false);
    setLoading2fa(false);
    if (res.ok && res.totpEnabled) {
      setTotpCode("");
    }
  };

  const handleDisable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading2fa || !disablePassword.trim()) return;
    setLoading2fa(true);
    const res = await disableTwoFactor(disablePassword);
    setLoading2fa(false);
    if (res.ok) {
      setDisablePassword("");
    }
  };

  const modules: Array<{
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    desc: string;
    badge?: string;
    perm: AdminPermission;
  }> = [
    {
      path: "/admin/showcase",
      icon: Globe,
      perm: "content.manage",
      title: isFr ? "Console Vitrine" : "Showcase Console",
      desc: isFr
        ? "Pilotez avis, témoignages, actualités, FAQ, pages légales, histoire, contact et paramètres du site public."
        : "Manage reviews, testimonials, news, FAQ, legal pages, story, contact inbox, and public site settings.",
      badge: isFr ? "Nouveau" : "New",
    },
    {
      path: "/admin/assistant",
      icon: MessageSquare,
      perm: "content.manage",
      title: isFr ? "Assistant Vitrine (Q/R)" : "Showcase Assistant (Q&A)",
      desc: isFr
        ? "Gérer le catalogue Q/R prédéfini, l'ordre et l'arbre de conversation sans LLM."
        : "Manage the deterministic Q&A catalog, order, and conversation tree (no LLM).",
      badge: isFr ? "Nouveau" : "New",
    },
    {
      path: "/admin/audit-logs",
      icon: FileSearch,
      perm: "audit.read",
      title: isFr ? "Journal d'audit sécurité" : "Security Audit Log",
      desc: isFr
        ? "Historique immuable des actions admin, modérations, connexions, IP et RGPD."
        : "Filterable audit trail of admin actions, moderation, logins, IP addresses, and GDPR.",
    },
    {
      path: "/admin/roles",
      icon: KeyRound,
      perm: "audit.read",
      title: isFr ? "Rôles & Permissions (RBAC)" : "Roles & Permissions (RBAC)",
      desc: isFr
        ? "Matrice des permissions serveur (Support, Modérateur, Admin, Super Admin)."
        : "Granular server-enforced permission matrix and staff role assignment.",
    },
    {
      path: "/admin/activity",
      icon: Activity,
      perm: "audit.read",
      title: s.admin.liveFeed,
      desc: isFr
        ? "Flux temps réel des connexions, prompts IA, examens et modérations."
        : "Real-time stream of logins, AI chats, exams, and moderation actions.",
    },
    {
      path: "/admin/groups",
      icon: Users,
      perm: "groups.moderate",
      title: s.admin.groups,
      desc: isFr
        ? "Inspecter tous les groupes, lire leurs messages et suspendre en un clic."
        : "Inspect all public/private groups, messages, and suspend or delete.",
      badge: overview ? `${overview.groupsActiveCount} ${isFr ? "actifs" : "active"}` : undefined,
    },
    {
      path: "/admin/messages",
      icon: MessageSquare,
      perm: "messages.moderate",
      title: s.admin.messages,
      desc: isFr
        ? "Modérer et filtrer les messages groupes et discussions privées."
        : "Search, flag, and moderate group and direct messages.",
    },
    {
      path: "/admin/reports",
      icon: Flag,
      perm: "reports.manage",
      title: s.admin.reports,
      desc: isFr
        ? "File des signalements utilisateurs avec actions de sanction directe."
        : "Review user content reports and enforce moderation actions.",
      badge:
        overview && overview.pendingReportsCount > 0
          ? `${overview.pendingReportsCount} ${isFr ? "en attente" : "pending"}`
          : undefined,
    },
    {
      path: "/admin/users",
      icon: Shield,
      perm: "users.read",
      title: s.admin.users,
      desc: isFr
        ? "Inspecteur utilisateurs complet : profil, activité, groupes, messages, docs."
        : "Full user inspector: profile, activity, groups, messages, and documents.",
      badge: overview ? `${overview.totalUsers}` : undefined,
    },
    {
      path: "/admin/analytics",
      icon: BarChart3,
      perm: "analytics.read",
      title: isFr ? "Analytics & Rétention" : "Analytics & Retention",
      desc: isFr
        ? "KPIs DAU/WAU/MAU, cohortes heatmap, entonnoir, top features et exports CSV."
        : "DAU/WAU/MAU KPIs, retention cohort heatmap, conversion funnel, and CSV exports.",
    },
    {
      path: "/admin/metrics",
      icon: BarChart3,
      perm: "analytics.read",
      title: s.admin.metrics,
      desc: isFr
        ? "DAU, WAU, MAU, rétention J1/J7/J30, entonnoir et conversion payante."
        : "DAU/WAU/MAU, D1/D7/D30 retention, onboarding funnel, and conversion.",
    },
    {
      path: "/admin/contributions",
      icon: FileText,
      perm: "contributions.manage",
      title: isFr ? "Modération Documents" : "Document Moderation",
      desc: isFr
        ? "Valider ou refuser les cours partagés et créditer les étudiants."
        : "Approve or reject community study uploads and award AI credits.",
      badge:
        overview && overview.pendingDocsCount > 0
          ? `${overview.pendingDocsCount} ${isFr ? "en attente" : "pending"}`
          : undefined,
    },
    {
      path: "/admin/study-groups",
      icon: Users,
      perm: "groups.moderate",
      title: isFr ? "Groupes officiels" : "Official Study Groups",
      desc: isFr
        ? "Créer et animer les salons officiels par matière."
        : "Create and curate official subject study rooms.",
    },
    {
      path: "/admin/support-contacts",
      icon: LifeBuoy,
      perm: "support.manage",
      title: isFr ? "Contacts Support" : "Support Contacts",
      desc: isFr
        ? "Gérer les numéros WhatsApp, téléphone et e-mails d'assistance."
        : "Configure WhatsApp, phone, and email support channels.",
    },
    {
      path: "/admin/faq",
      icon: HelpCircle,
      perm: "faq.manage",
      title: isFr ? "Gestion FAQ" : "FAQ Manager",
      desc: isFr
        ? "Éditer et publier les questions fréquentes bilingues FR / EN."
        : "Author and publish bilingual FR / EN help articles.",
    },
    {
      path: "/admin/about",
      icon: Info,
      perm: "faq.manage",
      title: isFr ? "Page À propos & Légal" : "About & Legal",
      desc: isFr
        ? "Mettre à jour la version, l'équipe, le changelog et les mentions légales."
        : "Update release notes, team roster, social links, and legal notices.",
    },
    {
      path: "/admin/feedback",
      icon: Bug,
      perm: "support.manage",
      title: isFr ? "Feedbacks Beta" : "Beta Feedback",
      desc: isFr
        ? "Consulter les bugs/suggestions des testeurs, marquer traité et répondre."
        : "Review tester bug reports & ideas, mark resolved, and notify users.",
    },
    {
      path: "/admin/content",
      icon: Layers,
      perm: "content.manage",
      title: isFr ? "Contenus Officiels" : "Official Content",
      desc: isFr
        ? "Gérer les flashcards officiels, examens blancs et annales MINDORA."
        : "Create and publish official flashcard decks, mock exams, and past papers.",
    },
    {
      path: "/admin/subscriptions",
      icon: Coins,
      perm: "billing.manage",
      title: isFr ? "Abonnements & Quotas" : "Billing & Quotas",
      desc: isFr
        ? "Configurer les quotas IA mensuels, le mode bêta et valider les paiements."
        : "Manage monthly AI quotas, free beta mode, credits, and MoMo payments.",
    },
    {
      path: "/admin/operations",
      icon: Bell,
      perm: "notifications.broadcast",
      title: isFr ? "Notifications & Duels" : "Broadcast & Battles",
      desc: isFr
        ? "Diffuser des annonces ciblées et modérer les duels entre étudiants."
        : "Broadcast announcements by level and moderate peer quiz battles.",
    },
    {
      path: "/admin/reviews",
      icon: Star,
      perm: "content.manage",
      title: isFr ? "Modération des avis" : "Reviews Moderation",
      desc: isFr
        ? "Valider ou rejeter les avis étudiants affichés sur le site public."
        : "Approve or reject student reviews shown on the public homepage.",
    },
  ];

  const permittedModules = modules.filter((mod) => hasAdminPermission(state.user.role, mod.perm));
  const roleMeta =
    (state.user.role && ADMIN_ROLE_METADATA[state.user.role]) || ADMIN_ROLE_METADATA.admin;

  const maxChartCount = Math.max(
    1,
    ...(overview?.dailyActiveUsers7d || []).map((d) => d.count)
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title={isFr ? "Console Administration MINDORA" : "MINDORA Admin Console"}
        subtitle={`${state.user.name} (${state.user.email}) · ${
          isFr ? roleMeta.labelFr : roleMeta.labelEn
        }`}
        onBack={goBack}
      />

      <AdminGuidingBanner
        isFr={isFr}
        where={
          isFr
            ? "Tableau de bord principal — centre de pilotage Vitrine, App mobile et Backend."
            : "Main admin hub — central control for Showcase, Mobile App, and Backend."
        }
        what={
          isFr
            ? "Surveiller l'activité en temps réel, sécuriser le compte (2FA) et ouvrir n'importe quel module."
            : "Monitor live KPIs, protect admin access (2FA), and jump to any management console."
        }
        how={
          isFr
            ? "Utilisez la barre latérale classée en 8 sections ou cliquez sur une carte ci-dessous."
            : "Use the 8-section sidebar or open any module card below."
        }
      />

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            label: isFr ? "Actifs 24h" : "Active 24h",
            val: overview ? overview.activeUsers24h : "—",
            accent: "text-indigo-600 dark:text-[#818CF8]",
          },
          {
            label: isFr ? "Utilisateurs" : "Total Users",
            val: overview ? overview.totalUsers : "—",
            accent: "text-slate-900 dark:text-white",
          },
          {
            label: isFr ? "Prompts IA (24h)" : "AI Prompts (24h)",
            val: overview ? overview.aiMessagesToday : "—",
            accent: "text-violet-600 dark:text-violet-400",
          },
          {
            label: isFr ? "Groupes actifs" : "Active Groups",
            val: overview ? overview.groupsActiveCount : "—",
            accent: "text-emerald-600 dark:text-emerald-400",
          },
          {
            label: isFr ? "Signalements" : "Reports Pending",
            val: overview ? overview.pendingReportsCount : "—",
            accent: "text-rose-600 dark:text-rose-400",
          },
          {
            label: isFr ? "Crédits / Docs" : "Credits Today",
            val: overview ? overview.creditsConsumedToday : "—",
            accent: "text-amber-600 dark:text-[#FBBF24]",
          },
        ].map((kpi) => (
          <MindoraCard key={kpi.label} className="p-3.5 text-center">
            <p className={`font-display text-xl font-bold tabular-nums ${kpi.accent}`}>
              {kpi.val}
            </p>
            <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
              {kpi.label}
            </p>
          </MindoraCard>
        ))}
      </div>

      {/* 7-Day Activity Bar Chart & Live Feed Snapshot */}
      {overview && (
        <div className="grid gap-4 lg:grid-cols-2">
          <MindoraCard className="space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {isFr ? "Utilisateurs actifs (7 jours)" : "Daily Active Users (7 Days)"}
              </h2>
              <button
                type="button"
                onClick={() => navigate("/admin/metrics")}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
              >
                {s.admin.metrics} →
              </button>
            </div>
            <div className="grid h-36 grid-cols-7 items-end gap-2 pt-2">
              {overview.dailyActiveUsers7d.map((day) => {
                const heightPct = Math.max(8, Math.round((day.count / maxChartCount) * 100));
                return (
                  <div key={day.date} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="font-mono text-[10px] font-bold text-slate-500 tabular-nums dark:text-[#94A3B8]">
                      {day.count}
                    </span>
                    <div
                      className="w-full max-w-[32px] rounded-t-lg bg-indigo-600 transition-all dark:bg-[#818CF8]"
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="truncate text-[10px] font-semibold text-slate-500 dark:text-[#94A3B8]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </MindoraCard>

          <MindoraCard className="space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                <Radio className="h-3.5 w-3.5 text-emerald-500" />
                <span>{s.admin.liveFeed}</span>
              </h2>
              <button
                type="button"
                onClick={() => navigate("/admin/activity")}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
              >
                {isFr ? "Tout voir" : "Open Feed"} →
              </button>
            </div>
            {overview.recentActivity.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Aucune activité récente enregistrée." : "No recent events recorded."}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#2D3748]">
                {overview.recentActivity.slice(0, 5).map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                    <p className="min-w-0 truncate text-slate-700 dark:text-[#E2E8F0]">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {ev.actorName}
                      </span>{" "}
                      · {isFr ? ev.summaryFr : ev.summary}
                    </p>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                      {ev.createdAt.slice(11, 16)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </MindoraCard>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {permittedModules.map((mod) => {
          const Icon = mod.icon;
          return (
            <MindoraCard key={mod.path} className="flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                    <Icon className="h-5 w-5" />
                  </div>
                  {mod.badge && (
                    <span className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 tabular-nums">
                      {mod.badge}
                    </span>
                  )}
                </div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {mod.title}
                </h2>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-[#94A3B8]">
                  {mod.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(mod.path)}
                className="btn-interactive min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#818CF8]"
              >
                {isFr ? "Ouvrir le module" : "Open Module"}
              </button>
            </MindoraCard>
          );
        })}
      </div>

      {/* 2FA Authenticator Security Card */}
      <MindoraCard className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
              <KeyRound className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>
                {isFr
                  ? "Double authentification (2FA TOTP / Google Authenticator)"
                  : "Two-Factor Authentication (TOTP / Authenticator App)"}
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isFr
                ? "Protégez l'accès administrateur avec un code TOTP à 6 chiffres (RFC 6238)."
                : "Protect administrator sign-in with a 6-digit RFC 6238 TOTP authenticator code."}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              state.user.totpEnabled
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            {state.user.totpEnabled ? (
              <>
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{isFr ? "2FA activée" : "2FA Enabled"}</span>
              </>
            ) : (
              <>
                <Shield className="h-3.5 w-3.5" />
                <span>{isFr ? "2FA prête (non exigée au login)" : "2FA Optional (Not enforced)"}</span>
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={loading2fa}
            onClick={() => handleLoadOrRotateQr(false)}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>
              {otpauthUrl
                ? isFr
                  ? "Actualiser le QR 2FA"
                  : "Refresh 2FA QR"
                : isFr
                  ? "Afficher QR & Clé secrète 2FA"
                  : "Show 2FA QR & Secret Key"}
            </span>
          </button>
          <button
            type="button"
            disabled={loading2fa}
            onClick={() => handleLoadOrRotateQr(true)}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isFr ? "Régénérer le secret" : "Rotate Secret"}</span>
          </button>
        </div>

        {otpauthUrl && (
          <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2D3748] dark:bg-[#0A0E1A] sm:flex-row sm:items-center">
            <div className="shrink-0 self-start rounded-xl bg-white p-3 shadow-xs">
              <QRCodeSVG value={otpauthUrl} size={140} level="M" />
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {isFr
                    ? "Clé secrète Base32 (Google Authenticator / Authy / 1Password) :"
                    : "Base32 Secret Key (Google Authenticator / Authy / 1Password):"}
                </p>
                <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                  <code className="flex-1 truncate font-mono text-xs font-bold tracking-wider text-indigo-700 dark:text-indigo-300">
                    {totpSecret}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(totpSecret);
                      showToast(isFr ? "Secret 2FA copié" : "2FA secret copied", "success");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{isFr ? "Copier" : "Copy"}</span>
                  </button>
                </div>
              </div>

              {!state.user.totpEnabled && (
                <form onSubmit={handleActivate2fa} className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder={isFr ? "Code à 6 chiffres" : "6-digit TOTP code"}
                    className="min-h-[40px] w-44 rounded-xl border border-slate-300 bg-white px-3 font-mono text-xs font-bold tracking-widest dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={loading2fa || totpCode.length < 6}
                    className="btn-interactive min-h-[40px] rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {isFr ? "Valider et activer la 2FA" : "Verify & Enable 2FA"}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {state.user.totpEnabled && (
          <form
            onSubmit={handleDisable2fa}
            className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
          >
            <input
              type="password"
              required
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              placeholder={
                isFr ? "Mot de passe actuel pour désactiver la 2FA" : "Current password to disable 2FA"
              }
              className="min-h-[40px] w-full flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:min-w-[240px]"
            />
            <button
              type="submit"
              disabled={loading2fa || !disablePassword.trim()}
              className="btn-interactive min-h-[40px] rounded-xl border border-rose-200 px-4 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-400"
            >
              {isFr ? "Désactiver 2FA" : "Disable 2FA"}
            </button>
          </form>
        )}
      </MindoraCard>
    </div>
  );
};

export const AdminSupportContactsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchSupportContacts,
    adminCreateSupportContact,
    adminUpdateSupportContact,
    adminDeleteSupportContact,
    adminReorderSupportContacts,
  } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const s = tStrings(state.language);

  const [contacts, setContacts] = useState<SupportContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<SupportContact> | null>(null);
  const [saving, setSaving] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await adminFetchSupportContacts();
    setContacts([...list].sort((a, b) => a.displayOrder - b.displayOrder));
    setLoading(false);
  }, [adminFetchSupportContacts]);

  useEffect(() => {
    if (isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "support.manage")) {
      load();
    }
  }, [load, state.user.role]);

  if (!isAdminRole(state.user.role) || !hasAdminPermission(state.user.role, "support.manage")) {
    return (
      <AdminAccessDenied onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }

  const moveContact = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= contacts.length) return;
    const copy = [...contacts];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setContacts(copy);
    const updated = await adminReorderSupportContacts(copy.map((c) => c.id));
    if (updated.length > 0) {
      setContacts([...updated].sort((a, b) => a.displayOrder - b.displayOrder));
    }
  };

  const handleDropOn = async (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;
    const fromIdx = contacts.findIndex((c) => c.id === draggingId);
    const toIdx = contacts.findIndex((c) => c.id === targetId);
    setDraggingId(null);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...contacts];
    const [item] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, item);
    setContacts(copy);
    const updated = await adminReorderSupportContacts(copy.map((c) => c.id));
    if (updated.length > 0) {
      setContacts([...updated].sort((a, b) => a.displayOrder - b.displayOrder));
    }
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name?.trim() || saving) return;
    setSaving(true);
    if (editing.id) {
      await adminUpdateSupportContact(editing.id, editing);
    } else {
      await adminCreateSupportContact({
        ...editing,
        displayOrder: contacts.length + 1,
      });
    }
    setSaving(false);
    setEditing(null);
    await load();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={isFr ? "Admin — Contacts Support" : "Admin — Support Contacts"}
        subtitle={
          isFr
            ? "Gérez les canaux WhatsApp, e-mail et téléphone affichés aux étudiants."
            : "Manage WhatsApp, email, and phone support contacts shown in Help & Support."
        }
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: "",
                role: "Student Support",
                roleFr: "Support Étudiants",
                whatsapp: "",
                phone: "",
                email: "",
                isActive: true,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{isFr ? "Ajouter contact" : "Add Contact"}</span>
          </button>
        }
      />

      {loading ? (
        <CardListSkeleton cards={3} />
      ) : contacts.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun contact support" : "No support contacts"}
          description={
            isFr
              ? "Ajoutez au moins un canal WhatsApp, e-mail ou téléphone."
              : "Add at least one WhatsApp, email, or phone contact."
          }
        />
      ) : (
        <div className="space-y-3">
          {contacts.map((c, idx) => (
            <MindoraCard
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <div
                draggable
                onDragStart={() => setDraggingId(c.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOn(c.id)}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-slate-400" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {c.name}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        c.isActive
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {c.isActive ? (isFr ? "Actif" : "Active") : isFr ? "Inactif" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                    {c.roleFr} / {c.role}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    WhatsApp: {c.whatsapp || "—"} · Tel: {c.phone || "—"} · {c.email || "—"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveContact(idx, -1)}
                  aria-label="Move up"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === contacts.length - 1}
                  onClick={() => moveContact(idx, 1)}
                  aria-label="Move down"
                  className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminUpdateSupportContact(c.id, { isActive: !c.isActive });
                    await load();
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                >
                  {c.isActive ? (isFr ? "Désactiver" : "Disable") : isFr ? "Activer" : "Enable"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing({ ...c })}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400"
                >
                  {isFr ? "Modifier" : "Edit"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await adminDeleteSupportContact(c.id);
                    if (ok) await load();
                  }}
                  className="rounded-xl border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </MindoraCard>
          ))}
        </div>
      )}

      <ModalContainer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={
          editing?.id
            ? isFr
              ? "Modifier le contact"
              : "Edit Contact"
            : isFr
              ? "Nouveau contact support"
              : "New Support Contact"
        }
        maxWidthClass="max-w-lg"
      >
        {editing && (
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editing.id
                  ? isFr
                    ? "Modifier le contact"
                    : "Edit Contact"
                  : isFr
                    ? "Nouveau contact support"
                    : "New Support Contact"}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label={isFr ? "Fermer" : "Close"}
                className="btn-interactive flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={editing.name || ""}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder={isFr ? "Nom affiché" : "Display name"}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={editing.role || ""}
                  onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                  placeholder="Role (EN)"
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
                <input
                  type="text"
                  required
                  value={editing.roleFr || ""}
                  onChange={(e) => setEditing({ ...editing, roleFr: e.target.value })}
                  placeholder="Rôle (FR)"
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={editing.whatsapp || ""}
                  onChange={(e) => setEditing({ ...editing, whatsapp: e.target.value })}
                  placeholder="WhatsApp (ex: 237655001122)"
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
                <input
                  type="text"
                  value={editing.phone || ""}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  placeholder="Phone (ex: +237 655 00 11 22)"
                  className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                />
              </div>
              <input
                type="email"
                value={editing.email || ""}
                onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                placeholder="support@mindora.app"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                <input
                  type="checkbox"
                  checked={editing.isActive ?? true}
                  onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
                <span>{isFr ? "Contact actif sur la page Support" : "Visible on Support page"}</span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="btn-interactive min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]"
                >
                  {s.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-interactive min-h-[40px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? s.common.loading : s.common.save}
                </button>
              </div>
            </form>
          </div>
        )}
      </ModalContainer>
    </div>
  );
};

export const AdminFaqView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchFaqs,
    adminCreateFaq,
    adminUpdateFaq,
    adminDeleteFaq,
    adminBulkPublishFaq,
  } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const s = tStrings(state.language);

  const [faqs, setFaqs] = useState<FaqEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editing, setEditing] = useState<Partial<FaqEntry> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await adminFetchFaqs();
    setFaqs(list);
    setLoading(false);
  }, [adminFetchFaqs]);

  useEffect(() => {
    if (isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "faq.manage")) {
      load();
    }
  }, [load, state.user.role]);

  const filtered = useMemo(
    () =>
      faqs.filter((f) => {
        const matchCat = categoryFilter === "All" || f.category === categoryFilter;
        const matchQ =
          !query.trim() ||
          `${f.questionEn} ${f.questionFr} ${f.answerEn} ${f.answerFr}`
            .toLowerCase()
            .includes(query.trim().toLowerCase());
        return matchCat && matchQ;
      }),
    [categoryFilter, faqs, query]
  );

  if (!isAdminRole(state.user.role) || !hasAdminPermission(state.user.role, "faq.manage")) {
    return (
      <AdminAccessDenied onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    if (editing.id) {
      await adminUpdateFaq(editing.id, editing);
    } else {
      await adminCreateFaq({
        ...editing,
        displayOrder: faqs.length + 1,
      });
    }
    setSaving(false);
    setEditing(null);
    await load();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={isFr ? "Admin — Gestion FAQ" : "Admin — FAQ Manager"}
        subtitle={
          isFr
            ? "Rédigez et publiez les questions fréquentes bilingues (FR / EN)."
            : "Author and publish bilingual (FR / EN) FAQ items."
        }
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({
                questionFr: "",
                questionEn: "",
                answerFr: "",
                answerEn: "",
                category: "Account",
                isPublished: true,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{isFr ? "Nouvelle FAQ" : "New FAQ"}</span>
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full flex-1 sm:min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={s.common.search}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <BottomSheetPicker
          sheetTitle={isFr ? "Filtrer par catégorie FAQ" : "Filter FAQ Category"}
          value={categoryFilter}
          options={[
            { value: "All", label: s.common.all },
            { value: "Account", label: isFr ? "Compte" : "Account" },
            { value: "AI", label: "AI" },
            { value: "Payments", label: isFr ? "Paiements" : "Payments" },
            { value: "Technical", label: isFr ? "Technique" : "Technical" },
          ]}
          onSelect={setCategoryFilter}
          buttonClassName="!mt-0 min-h-[42px] sm:min-w-[180px]"
        />
      </div>

      {selectedIds.length > 0 && (
        <MindoraCard className="flex flex-wrap items-center justify-between gap-3 border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-900 dark:bg-indigo-950/30">
          <span className="text-xs font-semibold text-indigo-800 dark:text-indigo-200 tabular-nums">
            {selectedIds.length} {isFr ? "sélectionnée(s)" : "selected"}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                await adminBulkPublishFaq(selectedIds, true);
                setSelectedIds([]);
                await load();
              }}
              className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {isFr ? "Publier sélection" : "Publish Selected"}
            </button>
            <button
              type="button"
              onClick={async () => {
                await adminBulkPublishFaq(selectedIds, false);
                setSelectedIds([]);
                await load();
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {isFr ? "Dépublier" : "Unpublish"}
            </button>
          </div>
        </MindoraCard>
      )}

      {loading ? (
        <CardListSkeleton cards={3} />
      ) : filtered.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucune question trouvée" : "No FAQ items found"}
          description={
            isFr
              ? "Ajustez la recherche ou ajoutez une nouvelle entrée FAQ."
              : "Adjust your search or create a new FAQ entry."
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <MindoraCard key={item.id} className="space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(item.id)}
                    onChange={() => toggleSelected(item.id)}
                    className="mt-1 h-4 w-4 accent-indigo-600"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span className="text-indigo-600 dark:text-indigo-400">{item.category}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.isPublished
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-slate-400"
                        }
                      >
                        {item.isPublished ? (isFr ? "Publiée" : "Published") : isFr ? "Brouillon" : "Draft"}
                      </span>
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-slate-900 dark:text-white">
                      {isFr ? item.questionFr : item.questionEn}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {isFr ? item.answerFr : item.answerEn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing({ ...item })}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400"
                  >
                    {isFr ? "Modifier" : "Edit"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await adminDeleteFaq(item.id);
                      if (ok) await load();
                    }}
                    className="rounded-xl border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </MindoraCard>
          ))}
        </div>
      )}

      <ModalContainer
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={
          editing?.id
            ? isFr
              ? "Modifier FAQ"
              : "Edit FAQ"
            : isFr
              ? "Créer une FAQ bilingue"
              : "Create Bilingual FAQ"
        }
        maxWidthClass="max-w-xl"
      >
        {editing && (
          <div className="max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editing.id
                  ? isFr
                    ? "Modifier FAQ"
                    : "Edit FAQ"
                  : isFr
                    ? "Créer une FAQ bilingue"
                    : "Create Bilingual FAQ"}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label={isFr ? "Fermer" : "Close"}
                className="btn-interactive flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <BottomSheetPicker
                  sheetTitle={isFr ? "Catégorie FAQ" : "FAQ Category"}
                  value={editing.category || "Account"}
                  options={[
                    { value: "GCE", label: "GCE" },
                    { value: "Bac", label: "Bac" },
                    { value: "Account", label: isFr ? "Compte" : "Account" },
                    { value: "AI", label: "AI" },
                    { value: "Payments", label: isFr ? "Paiements" : "Payments" },
                    { value: "Technical", label: isFr ? "Technique" : "Technical" },
                    { value: "Offline", label: isFr ? "Hors-ligne" : "Offline" },
                  ]}
                  onSelect={(val) =>
                    setEditing({ ...editing, category: val as FaqCategory })
                  }
                  buttonClassName="!mt-0 min-h-[42px]"
                />
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                  <input
                    type="checkbox"
                    checked={editing.isPublished ?? true}
                    onChange={(e) => setEditing({ ...editing, isPublished: e.target.checked })}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  <span>{isFr ? "Publier immédiatement" : "Publish immediately"}</span>
                </label>
              </div>

              <input
                type="text"
                required
                value={editing.questionFr || ""}
                onChange={(e) => setEditing({ ...editing, questionFr: e.target.value })}
                placeholder="Question (FR)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <textarea
                rows={2}
                required
                value={editing.answerFr || ""}
                onChange={(e) => setEditing({ ...editing, answerFr: e.target.value })}
                placeholder="Réponse (FR)"
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <input
                type="text"
                required
                value={editing.questionEn || ""}
                onChange={(e) => setEditing({ ...editing, questionEn: e.target.value })}
                placeholder="Question (EN)"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <textarea
                rows={2}
                required
                value={editing.answerEn || ""}
                onChange={(e) => setEditing({ ...editing, answerEn: e.target.value })}
                placeholder="Answer (EN)"
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="btn-interactive min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]"
                >
                  {s.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="btn-interactive min-h-[40px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? s.common.loading : s.common.save}
                </button>
              </div>
            </form>
          </div>
        )}
      </ModalContainer>
    </div>
  );
};

export const AdminAboutView: React.FC = () => {
  const { state, goBack, navigate, adminUpdateAbout, refreshSupportPublic } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const s = tStrings(state.language);

  const [form, setForm] = useState<AboutMetadata | null>(state.aboutMetadata);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!state.aboutMetadata) {
      refreshSupportPublic();
    } else {
      setForm(state.aboutMetadata);
    }
  }, [refreshSupportPublic, state.aboutMetadata]);

  if (!isAdminRole(state.user.role) || !hasAdminPermission(state.user.role, "faq.manage")) {
    return (
      <AdminAccessDenied onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }

  if (!form) return <CardListSkeleton cards={3} />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const updated = await adminUpdateAbout(form);
    setSaving(false);
    if (updated) setForm(updated);
  };

  const addTeamMember = () => {
    const next: AboutTeamMember = {
      id: `team-${Date.now()}`,
      name: "New Team Member",
      roleEn: "Academic Contributor",
      roleFr: "Contributeur Pédagogique",
      location: "Yaoundé, Cameroon",
    };
    setForm({ ...form, team: [...form.team, next] });
  };

  const addChangelog = () => {
    const next: AboutChangelogEntry = {
      version: form.version,
      date: new Date().toISOString().slice(0, 10),
      notesEn: ["New update"],
      notesFr: ["Nouvelle mise à jour"],
    };
    setForm({ ...form, changelog: [next, ...form.changelog] });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={isFr ? "Admin — À propos de l'app" : "Admin — About Page"}
        subtitle={
          isFr
            ? "Mettez à jour la version, le changelog, l'équipe et les textes légaux."
            : "Update app version, team roster, changelog, social links, and legal notices."
        }
        onBack={goBack}
      />

      <form onSubmit={handleSave} className="space-y-6">
        <MindoraCard className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
            <Info className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isFr ? "Identité & Version" : "Identity & Version"}</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                App Name
              </label>
              <input
                type="text"
                value={form.appName}
                onChange={(e) => setForm({ ...form, appName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Version
              </label>
              <input
                type="text"
                value={form.version}
                onChange={(e) => setForm({ ...form, version: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tagline (FR)
              </label>
              <input
                type="text"
                value={form.taglineFr}
                onChange={(e) => setForm({ ...form, taglineFr: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tagline (EN)
              </label>
              <input
                type="text"
                value={form.taglineEn}
                onChange={(e) => setForm({ ...form, taglineEn: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Footer Note (FR)
              </label>
              <input
                type="text"
                value={form.madeWithLoveFr}
                onChange={(e) => setForm({ ...form, madeWithLoveFr: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Footer Note (EN)
              </label>
              <input
                type="text"
                value={form.madeWithLoveEn}
                onChange={(e) => setForm({ ...form, madeWithLoveEn: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>
        </MindoraCard>

        <MindoraCard className="space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isFr ? "Réseaux sociaux" : "Social Links"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["whatsapp", "instagram", "youtube", "facebook", "tiktok"] as const).map((key) => (
              <div key={key}>
                <label className="text-xs font-semibold capitalize text-slate-600 dark:text-slate-300">
                  {key}
                </label>
                <input
                  type="url"
                  value={form.socialLinks[key] || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      socialLinks: { ...form.socialLinks, [key]: e.target.value },
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            ))}
          </div>
        </MindoraCard>

        <MindoraCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {isFr ? "Équipe" : "Team"}
            </h2>
            <button
              type="button"
              onClick={addTeamMember}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isFr ? "Membre" : "Add Member"}</span>
            </button>
          </div>
          <div className="space-y-3">
            {form.team.map((member, idx) => (
              <div
                key={member.id}
                className="grid gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800 sm:grid-cols-4"
              >
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => {
                    const team = [...form.team];
                    team[idx] = { ...member, name: e.target.value };
                    setForm({ ...form, team });
                  }}
                  placeholder="Name"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <input
                  type="text"
                  value={member.roleFr}
                  onChange={(e) => {
                    const team = [...form.team];
                    team[idx] = { ...member, roleFr: e.target.value };
                    setForm({ ...form, team });
                  }}
                  placeholder="Rôle (FR)"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <input
                  type="text"
                  value={member.location}
                  onChange={(e) => {
                    const team = [...form.team];
                    team[idx] = { ...member, location: e.target.value };
                    setForm({ ...form, team });
                  }}
                  placeholder="Location"
                  className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, team: form.team.filter((t) => t.id !== member.id) })
                  }
                  className="inline-flex items-center justify-center rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:border-rose-900 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </MindoraCard>

        <MindoraCard className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Changelog
            </h2>
            <button
              type="button"
              onClick={addChangelog}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{isFr ? "Entrée" : "Add Release"}</span>
            </button>
          </div>
          <div className="space-y-3">
            {form.changelog.map((entry, idx) => (
              <div
                key={`${entry.version}-${idx}`}
                className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={entry.version}
                    onChange={(e) => {
                      const changelog = [...form.changelog];
                      changelog[idx] = { ...entry, version: e.target.value };
                      setForm({ ...form, changelog });
                    }}
                    placeholder="1.1.0"
                    className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <input
                    type="text"
                    value={entry.date}
                    onChange={(e) => {
                      const changelog = [...form.changelog];
                      changelog[idx] = { ...entry, date: e.target.value };
                      setForm({ ...form, changelog });
                    }}
                    placeholder="2026-12-01"
                    className="w-36 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        changelog: form.changelog.filter((_, i) => i !== idx),
                      })
                    }
                    className="ml-auto rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 dark:border-rose-900 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <textarea
                    rows={2}
                    value={entry.notesFr.join("\n")}
                    onChange={(e) => {
                      const changelog = [...form.changelog];
                      changelog[idx] = {
                        ...entry,
                        notesFr: e.target.value.split("\n").filter(Boolean),
                      };
                      setForm({ ...form, changelog });
                    }}
                    placeholder="Notes FR (1 par ligne)"
                    className="rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <textarea
                    rows={2}
                    value={entry.notesEn.join("\n")}
                    onChange={(e) => {
                      const changelog = [...form.changelog];
                      changelog[idx] = {
                        ...entry,
                        notesEn: e.target.value.split("\n").filter(Boolean),
                      };
                      setForm({ ...form, changelog });
                    }}
                    placeholder="Notes EN (1 per line)"
                    className="rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </MindoraCard>

        <MindoraCard className="space-y-4">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isFr ? "Textes légaux (Confidentialité / CGU / Cookies)" : "Legal Notices"}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <textarea
              rows={3}
              value={form.legal.privacyPolicyFr}
              onChange={(e) =>
                setForm({
                  ...form,
                  legal: { ...form.legal, privacyPolicyFr: e.target.value },
                })
              }
              placeholder="Politique de confidentialité (FR)"
              className="rounded-xl border border-slate-300 p-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <textarea
              rows={3}
              value={form.legal.privacyPolicyEn}
              onChange={(e) =>
                setForm({
                  ...form,
                  legal: { ...form.legal, privacyPolicyEn: e.target.value },
                })
              }
              placeholder="Privacy Policy (EN)"
              className="rounded-xl border border-slate-300 p-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <textarea
              rows={3}
              value={form.legal.termsOfServiceFr}
              onChange={(e) =>
                setForm({
                  ...form,
                  legal: { ...form.legal, termsOfServiceFr: e.target.value },
                })
              }
              placeholder="Conditions d'utilisation (FR)"
              className="rounded-xl border border-slate-300 p-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <textarea
              rows={3}
              value={form.legal.termsOfServiceEn}
              onChange={(e) =>
                setForm({
                  ...form,
                  legal: { ...form.legal, termsOfServiceEn: e.target.value },
                })
              }
              placeholder="Terms of Service (EN)"
              className="rounded-xl border border-slate-300 p-3 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </MindoraCard>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? s.common.loading : s.common.save}
          </button>
        </div>
      </form>
    </div>
  );
};

export const AdminContributionsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    adminFetchContributions,
    adminApproveContribution,
    adminRejectContribution,
  } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const s = tStrings(state.language);

  const [filter, setFilter] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [items, setItems] = useState<AdminContributionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [approveTarget, setApproveTarget] = useState<{ ids: string[]; defaultCredits: number } | null>(
    null
  );
  const [creditsInput, setCreditsInput] = useState<string>("");
  const [rejectTarget, setRejectTarget] = useState<string[] | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [processing, setProcessing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await adminFetchContributions(filter);
    setItems(list);
    setSelectedIds([]);
    setLoading(false);
  }, [adminFetchContributions, filter]);

  useEffect(() => {
    if (isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "contributions.manage")) {
      load();
    }
  }, [load, state.user.role]);

  if (!isAdminRole(state.user.role) || !hasAdminPermission(state.user.role, "contributions.manage")) {
    return (
      <AdminAccessDenied onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveTarget || processing) return;
    setProcessing(true);
    const parsedOverride =
      creditsInput.trim() !== "" && Number.isFinite(Number(creditsInput))
        ? Number(creditsInput)
        : undefined;
    for (const id of approveTarget.ids) {
      await adminApproveContribution(id, approveTarget.ids.length === 1 ? parsedOverride : undefined);
    }
    setProcessing(false);
    setApproveTarget(null);
    setCreditsInput("");
    await load();
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || !rejectReason.trim() || processing) return;
    setProcessing(true);
    for (const id of rejectTarget) {
      await adminRejectContribution(id, rejectReason.trim());
    }
    setProcessing(false);
    setRejectTarget(null);
    setRejectReason("");
    await load();
  };

  const statusBadge = (status: string) => {
    if (status === "PENDING") {
      return (
        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
          {isFr ? "En attente" : "Pending"}
        </span>
      );
    }
    if (status === "REJECTED") {
      return (
        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          {isFr ? "Refusé" : "Rejected"}
        </span>
      );
    }
    return (
      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
        {isFr ? "Approuvé" : "Approved"}
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={isFr ? "Admin — Modération Contributions" : "Admin — Document Moderation"}
        subtitle={
          isFr
            ? "Validez les cours partagés pour créditer les étudiants et activer l'indexation RAG."
            : "Review uploaded study materials, award AI credits, or request corrections."
        }
        onBack={goBack}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              { id: "PENDING", label: isFr ? "En attente" : "Pending" },
              { id: "APPROVED", label: isFr ? "Approuvés" : "Approved" },
              { id: "REJECTED", label: isFr ? "Refusés" : "Rejected" },
              { id: "ALL", label: s.common.all },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCreditsInput("");
                setApproveTarget({ ids: selectedIds, defaultCredits: 5 });
              }}
              className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {isFr ? `Approuver (${selectedIds.length})` : `Approve (${selectedIds.length})`}
            </button>
            <button
              type="button"
              onClick={() => {
                setRejectReason("");
                setRejectTarget(selectedIds);
              }}
              className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
            >
              {isFr ? `Refuser (${selectedIds.length})` : `Reject (${selectedIds.length})`}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <CardListSkeleton cards={3} />
      ) : items.length === 0 ? (
        <EmptyState
          illustration="documents"
          title={isFr ? "Aucune contribution dans cet onglet" : "No contributions in this queue"}
          description={
            isFr
              ? "Les documents soumis par les étudiants apparaîtront ici."
              : "Documents uploaded by students will appear here for moderation."
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((doc) => (
            <MindoraCard key={doc.id} className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  {doc.status === "PENDING" && (
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(doc.id)}
                      onChange={() => toggleSelect(doc.id)}
                      className="mt-1 h-4 w-4 accent-indigo-600"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {statusBadge(doc.status)}
                      <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {doc.subject} · {doc.level} · {doc.fileType} ({doc.fileSizeKb} KB)
                      </span>
                      <span className="font-mono text-xs font-bold text-amber-600 tabular-nums dark:text-amber-400">
                        +{doc.creditsAwarded || doc.creditsPotential || 3} cr
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/contributions/${doc.id}`)}
                      className="mt-1 text-left font-display text-base font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                    >
                      {doc.title}
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isFr ? "Par" : "By"} {doc.authorName || "Student"} ({doc.authorEmail || "—"}) ·{" "}
                      {doc.uploadedAt}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/contributions/${doc.id}`)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                  >
                    {isFr ? "Inspecter" : "Review"}
                  </button>
                  {doc.status === "PENDING" && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setCreditsInput(String(doc.creditsPotential || 3));
                          setApproveTarget({
                            ids: [doc.id],
                            defaultCredits: doc.creditsPotential || 3,
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{isFr ? "Approuver" : "Approve"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectReason("");
                          setRejectTarget([doc.id]);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>{isFr ? "Refuser" : "Reject"}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
              {doc.rejectionReason && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                  {isFr ? "Motif :" : "Reason:"} {doc.rejectionReason}
                </p>
              )}
            </MindoraCard>
          ))}
        </div>
      )}

      <ModalContainer
        open={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title={isFr ? "Confirmer l'approbation" : "Confirm Approval"}
        maxWidthClass="max-w-md"
      >
        {approveTarget && (
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {isFr ? "Confirmer l'approbation" : "Confirm Approval"}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
              {isFr
                ? "Le document sera indexé pour le RAG IA et l'auteur recevra ses crédits."
                : "The document will be indexed for AI RAG and credits will be awarded to the student."}
            </p>
            <form onSubmit={handleConfirmApprove} className="mt-4 space-y-4">
              {approveTarget.ids.length === 1 && (
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                    {isFr ? "Crédits à attribuer" : "Credits to award"}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={creditsInput}
                    onChange={(e) => setCreditsInput(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                  />
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setApproveTarget(null)}
                  className="btn-interactive min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]"
                >
                  {s.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="btn-interactive min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {processing ? s.common.loading : isFr ? "Valider & Créditer" : "Approve & Credit"}
                </button>
              </div>
            </form>
          </div>
        )}
      </ModalContainer>

      <ModalContainer
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={isFr ? "Motif du refus (obligatoire)" : "Rejection Reason (Required)"}
        maxWidthClass="max-w-md"
      >
        {rejectTarget && (
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {isFr ? "Motif du refus (obligatoire)" : "Rejection Reason (Required)"}
            </h3>
            <form onSubmit={handleConfirmReject} className="mt-4 space-y-4">
              <textarea
                rows={3}
                required
                minLength={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={
                  isFr
                    ? "Ex : Image floue ou hors programme, merci d'envoyer un scan lisible."
                    : "e.g. Blurry scan or incomplete notes — please upload a clearer copy."
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="btn-interactive min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#E2E8F0]"
                >
                  {s.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={processing || rejectReason.trim().length < 3}
                  className="btn-interactive min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {processing ? s.common.loading : isFr ? "Confirmer le refus" : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        )}
      </ModalContainer>
    </div>
  );
};

export const AdminContributionDetailView: React.FC<{ docId: string }> = ({ docId }) => {
  const {
    state,
    goBack,
    navigate,
    fetchContributionDetail,
    adminApproveContribution,
    adminRejectContribution,
  } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const s = tStrings(state.language);

  const [doc, setDoc] = useState<DocumentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [credits, setCredits] = useState("");
  const [reason, setReason] = useState("");
  const [showReject, setShowReject] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const found = await fetchContributionDetail(docId);
      if (active) {
        setDoc(found);
        if (found) setCredits(String(found.creditsPotential || 3));
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [docId, fetchContributionDetail]);

  if (!isAdminRole(state.user.role) || !hasAdminPermission(state.user.role, "contributions.manage")) {
    return (
      <AdminAccessDenied onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }
  if (loading) return <CardListSkeleton cards={3} />;
  if (!doc) {
    return (
      <PageHeader title={isFr ? "Document introuvable" : "Document not found"} onBack={goBack} />
    );
  }

  const isImage = doc.mimeType?.startsWith("image/") || ["PNG", "JPG", "JPEG"].includes(doc.fileType);
  const isPdf = doc.mimeType === "application/pdf" || doc.fileType === "PDF";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={doc.title}
        subtitle={`${doc.subject} · ${doc.level} · ${doc.fileType} · ${doc.fileSizeKb} KB`}
        onBack={goBack}
      />

      <MindoraCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            {doc.status === "REJECTED" ? (
              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                <XCircle className="h-4 w-4" />
                {doc.status}
              </span>
            ) : doc.status === "PENDING" ? (
              <span className="text-amber-600 dark:text-amber-400">{doc.status}</span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                {doc.status}
              </span>
            )}
            <span aria-hidden="true">·</span>
            <span>
              {isFr ? "Auteur :" : "Author:"} {doc.authorName || "—"}
            </span>
          </div>

          {doc.fileUrl && (
            <a
              href={doc.fileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{isFr ? "Ouvrir le fichier" : "Open file"}</span>
            </a>
          )}
        </div>

        {doc.description && (
          <p className="text-sm text-slate-700 dark:text-slate-200">{doc.description}</p>
        )}

        {doc.tags && doc.tags.length > 0 && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tags: {doc.tags.join(" · ")}
          </p>
        )}

        {doc.fileUrl && isImage && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
            <img
              src={doc.fileUrl}
              alt={doc.title}
              referrerPolicy="no-referrer"
              className="max-h-[420px] w-full object-contain"
            />
          </div>
        )}

        {doc.fileUrl && isPdf && (
          <PdfCanvasViewer
            url={doc.fileUrl}
            title={doc.title}
            heightClass="h-[440px]"
            isFr={isFr}
          />
        )}

        {doc.excerpt && (
          <div className="rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <p className="mb-1 font-bold text-slate-900 dark:text-white">
              {isFr ? "Extrait indexé" : "Extracted / Key Excerpt"}
            </p>
            <p className="whitespace-pre-wrap">{doc.excerpt}</p>
          </div>
        )}

        {doc.status === "PENDING" && (
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {isFr ? "Crédits :" : "Credits:"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  className="w-20 rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <button
                type="button"
                onClick={async () => {
                  const val = Number(credits);
                  const updated = await adminApproveContribution(
                    doc.id,
                    Number.isFinite(val) && val > 0 ? val : undefined
                  );
                  if (updated) setDoc(updated);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{isFr ? "Approuver & Créditer" : "Approve & Credit"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowReject((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>{isFr ? "Refuser" : "Reject"}</span>
              </button>
            </div>

            {showReject && (
              <div className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50/50 p-3 dark:border-rose-900 dark:bg-rose-950/30">
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={isFr ? "Motif du refus..." : "Rejection reason..."}
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReject(false)}
                    className="px-3 py-1 text-xs font-semibold text-slate-500"
                  >
                    {s.common.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={reason.trim().length < 3}
                    onClick={async () => {
                      const updated = await adminRejectContribution(doc.id, reason.trim());
                      if (updated) {
                        setDoc(updated);
                        setShowReject(false);
                      }
                    }}
                    className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    {isFr ? "Envoyer le refus" : "Submit Rejection"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </MindoraCard>
    </div>
  );
};

export const AdminFeedbackView: React.FC = () => {
  const { state, goBack, navigate, adminFetchFeedbacks, adminUpdateFeedback } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const isAdmin =
    isAdminRole(state.user.role) && hasAdminPermission(state.user.role, "support.manage");

  const [items, setItems] = useState<BetaFeedbackItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>("");
  const [replyMarkResolved, setReplyMarkResolved] = useState<boolean>(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const loadFeedbacks = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    const data = await adminFetchFeedbacks({
      type: typeFilter,
      status: statusFilter,
      q: search.trim() || undefined,
    });
    setLoading(false);
    if (data) {
      setItems(data.feedbacks);
      setCounts(data.counts);
    }
  }, [adminFetchFeedbacks, isAdmin, search, statusFilter, typeFilter]);

  useEffect(() => {
    loadFeedbacks();
  }, [loadFeedbacks]);

  if (!isAdmin) {
    return (
      <AdminAccessDenied onBack={goBack} onHome={() => navigate("/home")} isFr={isFr} />
    );
  }

  const handleStatusChange = async (id: string, status: BetaFeedbackStatus) => {
    setSavingId(id);
    const updated = await adminUpdateFeedback(id, { status });
    setSavingId(null);
    if (updated) {
      setItems((prev) => prev.map((f) => (f.id === id ? updated : f)));
      loadFeedbacks();
    }
  };

  const handleSendReply = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (!replyText.trim() || savingId) return;
    setSavingId(id);
    const updated = await adminUpdateFeedback(id, {
      adminReply: replyText.trim(),
      status: replyMarkResolved ? "resolved" : "reviewed",
    });
    setSavingId(null);
    if (updated) {
      setItems((prev) => prev.map((f) => (f.id === id ? updated : f)));
      setReplyingId(null);
      setReplyText("");
      loadFeedbacks();
    }
  };

  const typeLabel = (t: BetaFeedbackItem["type"]) => {
    if (t === "bug") return "Bug";
    if (t === "feature") return isFr ? "Suggestion" : "Suggestion";
    return isFr ? "Général" : "General";
  };

  const statusBadge = (status: BetaFeedbackStatus) => {
    if (status === "resolved") {
      return {
        label: isFr ? "Traité" : "Resolved",
        cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
      };
    }
    if (status === "reviewed") {
      return {
        label: isFr ? "En cours" : "Reviewed",
        cls: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
      };
    }
    return {
      label: isFr ? "Nouveau" : "Open",
      cls: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    };
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        title={isFr ? "Feedbacks Beta Testeurs" : "Beta Tester Feedback"}
        subtitle={
          isFr
            ? "Suis les bugs, suggestions et retours terrain puis réponds directement aux testeurs."
            : "Triage tester bug reports and suggestions, mark resolved, and send reply notifications."
        }
        onBack={goBack}
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: isFr ? "Total" : "Total", val: counts.total ?? items.length },
          { label: isFr ? "Nouveaux" : "Open", val: counts.open ?? 0 },
          { label: "Bugs", val: counts.bug ?? 0 },
          { label: isFr ? "Traités" : "Resolved", val: counts.resolved ?? 0 },
        ].map((kpi) => (
          <MindoraCard key={kpi.label} className="p-3.5 text-center">
            <p className="font-display text-xl font-bold text-slate-900 tabular-nums dark:text-white">
              {kpi.val}
            </p>
            <p className="text-[11px] font-semibold text-slate-500 dark:text-[#94A3B8]">
              {kpi.label}
            </p>
          </MindoraCard>
        ))}
      </div>

      {/* Filters */}
      <MindoraCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: isFr ? "Tous types" : "All Types" },
              { id: "bug", label: "Bug" },
              { id: "feature", label: isFr ? "Suggestion" : "Suggestion" },
              { id: "general", label: isFr ? "Général" : "General" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  typeFilter === tab.id
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#1E2433] dark:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: isFr ? "Tous statuts" : "All Status" },
              { id: "open", label: isFr ? "Nouveau" : "Open" },
              { id: "reviewed", label: isFr ? "En cours" : "Reviewed" },
              { id: "resolved", label: isFr ? "Traité" : "Resolved" },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === st.id
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#1E2433] dark:text-slate-300"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isFr
                ? "Rechercher par message, testeur ou modèle d'appareil..."
                : "Search by message, tester, or device model..."
            }
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
        </div>
      </MindoraCard>

      {/* Feedback List / Table */}
      {loading ? (
        <CardListSkeleton cards={3} />
      ) : items.length === 0 ? (
        <EmptyState
          illustration="learn"
          title={isFr ? "Aucun feedback trouvé" : "No feedback submissions found"}
          description={
            isFr
              ? "Aucun retour ne correspond aux filtres sélectionnés."
              : "No beta feedback items match the active filters."
          }
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const st = statusBadge(item.status);
            const isReplying = replyingId === item.id;
            return (
              <MindoraCard key={item.id} className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.type === "bug"
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                            : item.type === "feature"
                              ? "bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                              : "bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-slate-200"
                        }`}
                      >
                        {typeLabel(item.type)}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.userName}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-[#94A3B8]">
                        ({item.userEmail})
                      </span>
                    </div>
                    <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-500 dark:text-[#94A3B8]">
                      <Smartphone className="h-3.5 w-3.5 text-indigo-500" />
                      {[
                        item.deviceInfo?.deviceModel,
                        item.deviceInfo?.osVersion || item.deviceInfo?.platform,
                        item.deviceInfo?.appVersion ? `v${item.deviceInfo.appVersion}` : undefined,
                        item.deviceInfo?.viewport,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Web"}
                    </p>
                  </div>

                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {item.createdAt.slice(0, 16).replace("T", " ")}
                  </span>
                </div>

                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {item.message}
                </p>

                {item.screenshotUrl && (
                  <button
                    type="button"
                    onClick={() => setPreviewUrl(item.screenshotUrl || null)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#818CF8]"
                  >
                    <img
                      src={item.screenshotUrl}
                      alt="Screenshot"
                      className="h-12 w-12 rounded-lg object-cover"
                    />
                    <span>{isFr ? "Voir la capture" : "View screenshot"}</span>
                  </button>
                )}

                {item.adminReply && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                    <p className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                      {isFr ? "Réponse envoyée" : "Admin Reply"}
                      {item.adminRepliedBy ? ` (${item.adminRepliedBy})` : ""}
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-xs text-slate-700 dark:text-slate-200">
                      {item.adminReply}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {item.status !== "resolved" ? (
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => handleStatusChange(item.id, "resolved")}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{isFr ? "Marquer comme traité" : "Mark Resolved"}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => handleStatusChange(item.id, "open")}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-slate-200"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>{isFr ? "Rouvrir" : "Reopen"}</span>
                    </button>
                  )}

                  {item.status === "open" && (
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => handleStatusChange(item.id, "reviewed")}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-900 dark:text-indigo-300"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{isFr ? "Marquer vu" : "Mark Reviewed"}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (isReplying) {
                        setReplyingId(null);
                      } else {
                        setReplyingId(item.id);
                        setReplyText(item.adminReply || "");
                        setReplyMarkResolved(true);
                      }
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-slate-200"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{isFr ? "Répondre (notif)" : "Reply & Notify"}</span>
                  </button>
                </div>

                {isReplying && (
                  <form
                    onSubmit={(e) => handleSendReply(e, item.id)}
                    className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20"
                  >
                    <textarea
                      rows={2}
                      required
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={
                        isFr
                          ? "Écris une réponse (envoie automatiquement une notification au testeur)..."
                          : "Write a reply (automatically sends a notification to the tester)..."
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={replyMarkResolved}
                          onChange={(e) => setReplyMarkResolved(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        <span>{isFr ? "Marquer comme traité" : "Mark as resolved"}</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setReplyingId(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-500"
                        >
                          {isFr ? "Annuler" : "Cancel"}
                        </button>
                        <button
                          type="submit"
                          disabled={!replyText.trim() || savingId === item.id}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>{isFr ? "Envoyer" : "Send Reply"}</span>
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </MindoraCard>
            );
          })}
        </div>
      )}

      <ModalContainer
        open={Boolean(previewUrl)}
        onClose={() => setPreviewUrl(null)}
        title={isFr ? "Capture d'écran" : "Screenshot Preview"}
        maxWidthClass="max-w-2xl"
      >
        {previewUrl && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {isFr ? "Capture jointe" : "Attached Screenshot"}
              </p>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setPreviewUrl(null)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1E2433]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={previewUrl}
              alt="Beta feedback screenshot"
              className="max-h-[70vh] w-full rounded-xl object-contain"
            />
          </div>
        )}
      </ModalContainer>
    </div>
  );
};

