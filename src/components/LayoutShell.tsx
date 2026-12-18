import React from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Calendar,
  Flame,
  HardDrive,
  Home,
  MessageCircle,
  Search,
  Shield,
  Sparkles,
  User,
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
import { MindoraLogo } from "./MindoraComponents";

interface LayoutShellProps {
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({ children }) => {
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
    setLanguage,
  } = useMindora();
  const totalUnreadChatCount = unreadDmCount + unreadGroupCount;
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const routePath = currentPath.split("?")[0];

  // Desktop sidebar includes Messages as a full item + all 5 primary sections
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

  // Mobile Bottom Navigation (T8): exact 5 core tabs — Home, AI Tutor, Planner, Learn, Profil
  const mobileBottomNavItems = [
    desktopNavItems[0],
    desktopNavItems[1],
    desktopNavItems[2],
    desktopNavItems[3],
    desktopNavItems[5],
  ];

  const isActive = (matches: string[]) =>
    matches.some((m) => routePath === m || routePath.startsWith(`${m}/`));

  const handleNavClick = (path: string) => {
    triggerHaptic(8);
    navigate(path);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] transition-colors duration-300 dark:bg-[#0A0E1A] dark:text-white md:flex">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white md:dark:border-[#2D3748] md:dark:bg-[#131824]">
          <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-[#2D3748]">
            <button
              type="button"
              onClick={() => handleNavClick("/home")}
              aria-label="MINDORA Home"
              className="text-left"
            >
              <MindoraLogo size="sm" />
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(8);
                setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN);
              }}
              className="btn-interactive rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0] dark:hover:bg-[#2D3748]"
              aria-label={isFr ? "Changer de langue" : "Switch language"}
            >
              {state.language}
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
            {isAdminRole(state.user.role) && (
              <div className="mt-2.5 space-y-1.5 border-t border-slate-200 pt-2.5 dark:border-[#2D3748]">
                <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
                  {isFr
                    ? ((state.user.role && ADMIN_ROLE_METADATA[state.user.role]?.labelFr) || "Admin")
                    : ((state.user.role && ADMIN_ROLE_METADATA[state.user.role]?.labelEn) || "Admin")}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      {
                        path: "/admin",
                        label: isFr ? "Console" : "Overview",
                      },
                      {
                        path: "/admin/audit-logs",
                        label: isFr ? "Audit" : "Audit",
                        perm: "audit.read" as AdminPermission,
                      },
                      {
                        path: "/admin/roles",
                        label: "RBAC",
                        perm: "audit.read" as AdminPermission,
                      },
                      {
                        path: "/admin/activity",
                        label: isFr ? "Activité" : "Activity",
                        perm: "audit.read" as AdminPermission,
                      },
                      {
                        path: "/admin/groups",
                        label: isFr ? "Groupes" : "Groups",
                        perm: "groups.moderate" as AdminPermission,
                      },
                      {
                        path: "/admin/messages",
                        label: "Messages",
                        perm: "messages.moderate" as AdminPermission,
                      },
                      {
                        path: "/admin/community",
                        label: isFr ? "Communauté" : "Community",
                        perm: "reports.manage" as AdminPermission,
                      },
                      {
                        path: "/admin/reports",
                        label: isFr ? "Signal." : "Reports",
                        perm: "reports.manage" as AdminPermission,
                      },
                      {
                        path: "/admin/users",
                        label: isFr ? "Users" : "Users",
                        perm: "users.read" as AdminPermission,
                      },
                      {
                        path: "/admin/analytics",
                        label: "Analytics",
                        perm: "analytics.read" as AdminPermission,
                      },
                      {
                        path: "/admin/metrics",
                        label: isFr ? "Métriques" : "Metrics",
                        perm: "analytics.read" as AdminPermission,
                      },
                      {
                        path: "/admin/contributions",
                        label: "Docs",
                        perm: "contributions.manage" as AdminPermission,
                      },
                      {
                        path: "/admin/support-contacts",
                        label: "Support",
                        perm: "support.manage" as AdminPermission,
                      },
                      {
                        path: "/admin/faq",
                        label: "FAQ",
                        perm: "faq.manage" as AdminPermission,
                      },
                      {
                        path: "/admin/about",
                        label: isFr ? "À propos" : "About",
                        perm: "faq.manage" as AdminPermission,
                      },
                      {
                        path: "/admin/reviews",
                        label: isFr ? "Avis" : "Reviews",
                        perm: "content.manage" as AdminPermission,
                      },
                    ] as Array<{ path: string; label: string; perm?: AdminPermission }>
                  )
                    .filter((adm) => !adm.perm || hasAdminPermission(state.user.role, adm.perm))
                    .map((adm) => (
                      <button
                        key={adm.path}
                        type="button"
                        onClick={() => handleNavClick(adm.path)}
                        className={`flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition whitespace-nowrap shrink-0 ${
                          (adm.path === "/admin" ? routePath === "/admin" : routePath.startsWith(adm.path))
                            ? "border-indigo-500 bg-indigo-600 text-white"
                            : "border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#818CF8]"
                        }`}
                      >
                        <Shield className="h-3 w-3 shrink-0" />
                        <span className="truncate">{adm.label}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex min-h-screen min-w-0 w-full flex-1 flex-col overflow-x-hidden">
          {/* Mobile Top Bar */}
          <header className="pt-safe sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-md dark:border-[#2D3748] dark:bg-[#131824]/95 md:hidden">
            <button
              type="button"
              onClick={() => handleNavClick("/home")}
              aria-label="MINDORA Home"
              className="flex min-h-[44px] min-w-0 shrink items-center"
            >
              <MindoraLogo size="sm" />
            </button>
            <div className="flex shrink-0 items-center gap-1">
              <span className="max-w-[68px] truncate font-mono text-xs font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                {state.user.credits} cr
              </span>
              <button
                type="button"
                onClick={() => handleNavClick("/search")}
                aria-label={s.common.search}
                className={`relative inline-flex h-11 w-11 items-center justify-center rounded-xl transition ${
                  routePath === "/search"
                    ? "bg-indigo-50 text-indigo-600 dark:bg-[#1E2433] dark:text-[#818CF8]"
                    : "text-slate-600 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                }`}
              >
                <Search className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNavClick("/messages")}
                aria-label={s.nav.messages}
                className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              >
                <MessageCircle className="h-4 w-4" />
                {totalUnreadChatCount > 0 && (
                  <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white tabular-nums">
                    {totalUnreadChatCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleNavClick("/notifications")}
                aria-label={s.profile.notifications}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              >
                <Bell className="h-4 w-4" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute right-1 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white tabular-nums">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(8);
                  setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN);
                }}
                aria-label={isFr ? "Changer de langue" : "Switch language"}
                className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl border border-slate-200 px-2 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
              >
                {state.language}
              </button>
            </div>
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
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                >
                  <HardDrive className="h-3.5 w-3.5" />
                  <span>{isFr ? "Vider le cache" : "Manage Storage"}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissStorageQuotaWarning}
                  aria-label={isFr ? "Fermer" : "Dismiss"}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-100 dark:text-rose-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Native Horizontal Slide + Fade Screen Transitions */}
          <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-5 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] sm:px-6 md:px-8 md:py-6 md:pb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={routePath}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0"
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
