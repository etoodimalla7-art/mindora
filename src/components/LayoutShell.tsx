import React, { useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CreditCard,
  FileSearch,
  FileText,
  Flame,
  Flag,
  Globe,
  HardDrive,
  HelpCircle,
  Home,
  Inbox,
  Info,
  KeyRound,
  LayoutDashboard,
  Layers,
  LifeBuoy,
  Menu,
  MessageCircle,
  MessageSquare,
  MessageSquareQuote,
  Newspaper,
  Scale,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  User,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  ADMIN_ROLE_METADATA,
  AdminPermission,
  AppLanguage,
  hasAdminPermission,
  isAdminRole,
} from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { triggerHaptic } from "../utils/feedback";
import { isStudentWebAppEnabled } from "../utils/apiBase";
import { MindoraLogo } from "./MindoraComponents";

interface LayoutShellProps {
  children: React.ReactNode;
  fullBleed?: boolean;
}

interface AdminNavGroup {
  id: string;
  label: string;
  items: Array<{
    path: string;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    perm?: AdminPermission;
    exact?: boolean;
  }>;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({ children, fullBleed = false }) => {
  const {
    state,
    currentPath,
    isOffline,
    backendOffline,
    storageQuotaWarning,
    dismissStorageQuotaWarning,
    unreadNotificationCount,
    unreadDmCount,
    unreadGroupCount,
    navigate,
  } = useMindora();
  const [adminDrawerOpen, setAdminDrawerOpen] = useState(false);

  const totalUnreadChatCount = unreadDmCount + unreadGroupCount;
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const routePath = currentPath.split("?")[0];
  const isAdminUser = isAdminRole(state.user.role);
  const isAdminLayout =
    isAdminUser && (routePath === "/admin" || routePath.startsWith("/admin/"));
  const canStudentApp = isStudentWebAppEnabled();

  const handleNavClick = (path: string) => {
    triggerHaptic(8);
    setAdminDrawerOpen(false);
    navigate(path);
  };

  // Dedicated 8-section Admin Navigation
  const adminNavGroups: AdminNavGroup[] = [
    {
      id: "vitrine",
      label: isFr ? "Vitrine" : "Showcase",
      items: [
        { path: "/admin/showcase", label: isFr ? "Console Vitrine" : "Showcase Hub", icon: Globe, perm: "content.manage", exact: true },
        { path: "/admin/showcase/reviews", label: isFr ? "Avis" : "Reviews", icon: Star, perm: "content.manage" },
        { path: "/admin/showcase/testimonials", label: isFr ? "Témoignages" : "Testimonials", icon: MessageSquareQuote, perm: "content.manage" },
        { path: "/admin/showcase/news", label: isFr ? "Actualités" : "News / Blog", icon: Newspaper, perm: "content.manage" },
        { path: "/admin/showcase/contact", label: "Contact", icon: Inbox, perm: "support.manage" },
        { path: "/admin/showcase/settings", label: isFr ? "Config vitrine" : "Site settings", icon: Settings, perm: "content.manage" },
      ],
    },
    {
      id: "app",
      label: "App",
      items: [
        { path: "/admin", label: isFr ? "Vue d'ensemble" : "Overview", icon: LayoutDashboard, exact: true },
        { path: "/admin/operations", label: isFr ? "Opérations" : "Operations", icon: Bell, perm: "content.manage" },
        { path: "/admin/feedback", label: "Feedback", icon: MessageCircle, perm: "support.manage" },
      ],
    },
    {
      id: "users",
      label: isFr ? "Utilisateurs" : "Users",
      items: [
        { path: "/admin/users", label: isFr ? "Comptes" : "Accounts", icon: Users, perm: "users.read" },
        { path: "/admin/roles", label: isFr ? "Rôles & RBAC" : "Roles & RBAC", icon: KeyRound, perm: "audit.read" },
      ],
    },
    {
      id: "content",
      label: isFr ? "Contenus" : "Content",
      items: [
        { path: "/admin/content", label: isFr ? "Catalogue officiel" : "Official Catalog", icon: Layers, perm: "content.manage" },
        { path: "/admin/contributions", label: isFr ? "Contributions" : "Contributions", icon: FileText, perm: "contributions.manage" },
        { path: "/admin/showcase/faq", label: "FAQ App & Web", icon: HelpCircle, perm: "faq.manage" },
        { path: "/admin/showcase/legal", label: isFr ? "Pages légales" : "Legal Pages", icon: Scale, perm: "content.manage" },
        { path: "/admin/showcase/about", label: isFr ? "Histoire / About" : "About / Story", icon: Info, perm: "content.manage" },
      ],
    },
    {
      id: "moderation",
      label: isFr ? "Modération" : "Moderation",
      items: [
        { path: "/admin/reports", label: isFr ? "Signalements" : "Reports", icon: Flag, perm: "reports.manage" },
        { path: "/admin/messages", label: "Messages", icon: MessageSquare, perm: "messages.moderate" },
        { path: "/admin/groups", label: isFr ? "Groupes" : "Groups", icon: Users, perm: "groups.moderate" },
        { path: "/admin/community", label: isFr ? "Communauté" : "Community", icon: Sparkles, perm: "reports.manage" },
      ],
    },
    {
      id: "billing",
      label: isFr ? "Abonnements" : "Billing",
      items: [
        { path: "/admin/subscriptions", label: isFr ? "Plans & Paiements" : "Plans & Payments", icon: CreditCard, perm: "content.manage" },
      ],
    },
    {
      id: "stats",
      label: isFr ? "Statistiques" : "Analytics",
      items: [
        { path: "/admin/analytics", label: isFr ? "Rétention & KPIs" : "Retention & KPIs", icon: BarChart3, perm: "analytics.read" },
        { path: "/admin/metrics", label: isFr ? "Métriques" : "Metrics", icon: Activity, perm: "analytics.read" },
        { path: "/admin/audit-logs", label: isFr ? "Journal d'audit" : "Audit Logs", icon: FileSearch, perm: "audit.read" },
        { path: "/admin/activity", label: isFr ? "Flux live" : "Live Feed", icon: Activity, perm: "audit.read" },
      ],
    },
    {
      id: "settings",
      label: isFr ? "Paramètres" : "Settings",
      items: [
        { path: "/admin/support-contacts", label: isFr ? "Contacts support" : "Support Contacts", icon: LifeBuoy, perm: "support.manage" },
      ],
    },
  ];

  const isAdminItemActive = (item: AdminNavGroup["items"][number]) =>
    item.exact ? routePath === item.path : routePath === item.path || routePath.startsWith(`${item.path}/`);

  const renderAdminSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-5 dark:border-[#2D3748]">
        <button
          type="button"
          onClick={() => handleNavClick("/admin")}
          aria-label="MINDORA Admin"
          className="flex items-center gap-2 text-left"
        >
          <MindoraLogo size="sm" />
          <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:bg-indigo-950/70 dark:text-[#818CF8]">
            Admin
          </span>
        </button>
        <button
          type="button"
          onClick={() => setAdminDrawerOpen(false)}
          aria-label={isFr ? "Fermer le menu" : "Close menu"}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1E2433] md:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav
        className="flex-1 space-y-5 overflow-y-auto p-3"
        aria-label={isFr ? "Navigation administration" : "Admin navigation"}
      >
        {adminNavGroups.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.perm || hasAdminPermission(state.user.role, item.perm)
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.id} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-[#64748B]">
                {group.label}
              </p>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const active = isAdminItemActive(item);
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => handleNavClick(item.path)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-150 ${
                      active
                        ? "bg-indigo-600 text-white shadow-sm dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.4 : 1.9} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-slate-200 p-4 dark:border-[#2D3748]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-[#818CF8]">
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
              {state.user.name}
            </p>
            <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
              {isFr
                ? (state.user.role && ADMIN_ROLE_METADATA[state.user.role]?.labelFr) || "Admin"
                : (state.user.role && ADMIN_ROLE_METADATA[state.user.role]?.labelEn) || "Admin"}
            </p>
          </div>
        </div>
        {canStudentApp && (
          <button
            type="button"
            onClick={() => handleNavClick("/home")}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            <Home className="h-3.5 w-3.5" />
            <span>{isFr ? "Ouvrir l'app élève" : "Open student app"}</span>
          </button>
        )}
      </div>
    </div>
  );

  // =========================================================================
  // STUDENT LAYOUT (Desktop sidebar + Mobile 5-tab bottom navigation)
  // =========================================================================
  const desktopNavItems = [
    { path: "/home", label: s.nav.home, icon: Home, match: ["/home", "/progress", "/session"] },
    { path: "/ai", label: s.nav.ai, icon: Sparkles, match: ["/ai"] },
    { path: "/planner", label: s.nav.planner, icon: Calendar, match: ["/planner"] },
    {
      path: "/learn",
      label: s.nav.learn,
      icon: BookOpen,
      match: [
        "/learn",
        "/past-papers",
        "/flashcards",
        "/mock-exams",
        "/mistakes",
        "/quiz",
        "/documents",
        "/contribute",
        "/groups",
        "/community",
        "/achievements",
        "/battles",
        "/leaderboard",
      ],
    },
    {
      path: "/messages",
      label: s.nav.messages,
      icon: MessageCircle,
      match: ["/messages"],
      badge: totalUnreadChatCount,
    },
    {
      path: "/profile",
      label: s.nav.profile,
      icon: User,
      match: [
        "/profile",
        "/users",
        "/notifications",
        "/subscriptions",
        "/support",
        "/help",
        "/settings",
        "/about",
        "/admin",
      ],
      badge: unreadNotificationCount,
    },
  ];

  const mobileBottomNavItems = [
    desktopNavItems[0],
    desktopNavItems[1],
    desktopNavItems[2],
    desktopNavItems[3],
    desktopNavItems[5],
  ];

  const isActive = (matches: string[]) =>
    matches.some((m) => routePath === m || routePath.startsWith(`${m}/`));

  if (isAdminLayout) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] transition-colors duration-300 dark:bg-[#0A0E1A] dark:text-white md:flex">
          <a href="#main-content" className="skip-to-content">
            {isFr ? "Aller au contenu principal" : "Skip to main content"}
          </a>

          {/* Desktop / Tablet Dedicated Admin Sidebar */}
          <aside className="hidden md:sticky md:top-0 md:flex md:h-[100dvh] md:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white md:dark:border-[#2D3748] md:dark:bg-[#131824]">
            {renderAdminSidebarContent()}
          </aside>

          {/* Mobile Admin Drawer */}
          <AnimatePresence>
            {adminDrawerOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setAdminDrawerOpen(false)}
                  className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs md:hidden"
                />
                <motion.aside
                  initial={{ x: "-100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "-100%" }}
                  transition={{ type: "spring", stiffness: 360, damping: 36 }}
                  aria-label={isFr ? "Menu administration" : "Admin menu"}
                  className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl dark:bg-[#131824] md:hidden"
                >
                  {renderAdminSidebarContent()}
                </motion.aside>
              </>
            )}
          </AnimatePresence>

          {/* Admin Main Content */}
          <div className="flex min-h-[100dvh] min-w-0 w-full flex-1 flex-col overflow-x-hidden">
            {/* Compact Mobile Admin Top Bar */}
            <header className="pt-safe sticky top-0 z-30 flex min-h-[56px] items-center justify-between border-b border-slate-200 bg-white/95 px-3 backdrop-blur-md dark:border-[#2D3748] dark:bg-[#131824]/95 md:hidden">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdminDrawerOpen(true)}
                  aria-label={isFr ? "Ouvrir le menu admin" : "Open admin menu"}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <MindoraLogo size="sm" />
                <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-950/70 dark:text-[#818CF8]">
                  Admin
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleNavClick("/admin/showcase")}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 dark:bg-[#1E2433] dark:text-[#818CF8]"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{isFr ? "Vitrine" : "Site"}</span>
              </button>
            </header>

            {(isOffline || backendOffline) && (
              <div
                role="status"
                className="flex items-center justify-center gap-2 border-b border-amber-300/60 bg-amber-50 px-4 py-1.5 text-xs font-semibold text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{s.common.offlineBanner}</span>
              </div>
            )}

            <main
              id="main-content"
              tabIndex={-1}
              className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 py-5 pb-safe outline-none sm:px-6 md:px-8 md:py-7"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={routePath}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="min-w-0"
                >
                  {children}
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] transition-colors duration-300 dark:bg-[#0A0E1A] dark:text-white md:flex">
        <a href="#main-content" className="skip-to-content">
          {isFr ? "Aller au contenu principal" : "Skip to main content"}
        </a>
        {/* Desktop & Tablet Student Sidebar */}
        <aside className="hidden md:flex md:w-56 lg:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white md:dark:border-[#2D3748] md:dark:bg-[#131824]">
          <div className="flex h-16 items-center border-b border-slate-200 px-5 dark:border-[#2D3748]">
            <button
              type="button"
              onClick={() => handleNavClick("/home")}
              aria-label="MINDORA Home"
              className="text-left"
            >
              <MindoraLogo size="sm" />
            </button>
          </div>

          <nav className="flex-1 space-y-1 p-3" aria-label={isFr ? "Navigation principale" : "Main navigation"}>
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.match);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNavClick(item.path)}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                    active
                      ? "bg-indigo-50 text-indigo-700 dark:bg-[#1E2433] dark:text-[#818CF8]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]/60 dark:hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon
                      className="h-4 w-4 shrink-0"
                      strokeWidth={active ? 2.4 : 1.9}
                    />
                    <span className={active ? "font-semibold" : ""}>{item.label}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Sidebar student status footer */}
          <div className="border-t border-slate-200 p-4 dark:border-[#2D3748]">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-[#FBBF24]">
                <Flame className="h-3.5 w-3.5" />
                <span className="tabular-nums">{state.user.streakDays}d</span>
              </span>
              <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                {state.user.credits} {s.common.credits}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleNavClick("/search")}
              className={`btn-interactive mt-3 flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                routePath === "/search"
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-[#1E2433] dark:text-[#818CF8]"
                  : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433]/60 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                <span>{s.common.search}</span>
              </span>
              <span className="font-mono text-[10px] opacity-60">/</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavClick("/notifications")}
              className="btn-interactive mt-2 flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433]/60 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              <span className="inline-flex items-center gap-2">
                <Bell className="h-3.5 w-3.5" />
                <span>{s.profile.notifications}</span>
              </span>
              {unreadNotificationCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1.5 text-[11px] font-bold text-white tabular-nums">
                  {unreadNotificationCount}
                </span>
              )}
            </button>
            {isAdminUser && (
              <button
                type="button"
                onClick={() => handleNavClick("/admin")}
                className="btn-interactive mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-[#1E2433] dark:text-[#818CF8]"
              >
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span>{isFr ? "Console Admin" : "Admin Console"}</span>
              </button>
            )}
          </div>
        </aside>

        {/* Main Content Area — each screen owns its contextual header */}
        <div
          className={`flex min-w-0 w-full flex-1 flex-col overflow-x-hidden ${
            fullBleed ? "h-[100dvh] overflow-hidden" : "min-h-[100dvh]"
          }`}
        >
          {(isOffline || backendOffline) && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 border-b border-amber-300/60 bg-amber-50 px-4 py-1.5 text-xs font-semibold text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/50 dark:text-amber-200"
            >
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{s.common.offlineBanner}</span>
            </div>
          )}

          {storageQuotaWarning && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-300/70 bg-rose-50 px-4 py-2 text-xs text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <div className="flex min-w-0 items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span className="truncate">
                  {isFr
                    ? "Stockage local plein — videz le cache ou supprimez des fichiers hors-ligne."
                    : "Local storage full — clear cache or remove offline files."}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    dismissStorageQuotaWarning();
                    navigate("/settings?section=storage");
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                >
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>{isFr ? "Vider le cache" : "Manage Storage"}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissStorageQuotaWarning}
                  aria-label={isFr ? "Fermer" : "Dismiss"}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-100 dark:text-rose-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Native Horizontal Slide + Fade Screen Transitions */}
          <main
            id="main-content"
            tabIndex={-1}
            className={
              fullBleed
                ? "flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden pb-[calc(3.6rem+env(safe-area-inset-bottom,0px))] outline-none md:pb-0"
                : "pt-safe mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-4 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] outline-none sm:px-6 md:px-8 md:py-6 md:pb-8"
            }
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={routePath}
                initial={{ opacity: 0, x: fullBleed ? 0 : 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: fullBleed ? 0 : -14 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={fullBleed ? "flex min-h-0 flex-1 flex-col min-w-0" : "min-w-0"}
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Fluid Mobile Bottom Navigation (W2: min 56px height, 5 core tabs, 24px icons, 11px labels) */}
        <nav
          aria-label={isFr ? "Navigation mobile" : "Mobile navigation"}
          className="fixed inset-x-0 bottom-0 z-40 grid min-h-[56px] grid-cols-5 items-center border-t border-slate-200 bg-white/95 px-1 pb-safe backdrop-blur-md dark:border-[#2D3748] dark:bg-[#131824]/95 md:hidden"
        >
          {mobileBottomNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.match);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNavClick(item.path)}
                aria-current={active ? "page" : undefined}
                aria-label={item.label}
                className={`relative flex min-h-[56px] min-w-0 flex-col items-center justify-center gap-1 rounded-xl py-1 text-[11px] leading-tight transition-colors duration-150 ${
                  active
                    ? "font-bold text-indigo-600 dark:text-[#818CF8]"
                    : "font-medium text-slate-500 hover:text-slate-800 dark:text-[#94A3B8] dark:hover:text-[#E2E8F0]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-bottom-nav-indicator"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute top-0 h-0.5 w-8 rounded-full bg-indigo-600 dark:bg-[#818CF8]"
                  />
                )}
                <div className="relative">
                  <Icon
                    className={`h-6 w-6 transition-transform duration-150 ${
                      active ? "scale-105 fill-indigo-600/15 dark:fill-[#818CF8]/20" : ""
                    }`}
                    strokeWidth={active ? 2.3 : 1.8}
                  />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -right-2.5 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="max-w-full truncate px-0.5 text-[11px]">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </MotionConfig>
  );
};
