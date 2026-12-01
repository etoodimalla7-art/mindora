import React from "react";
import {
  Bell,
  BookOpen,
  Calendar,
  Flame,
  Home,
  MessageCircle,
  Shield,
  Sparkles,
  User,
  WifiOff,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { MindoraLogo } from "./MindoraComponents";

interface LayoutShellProps {
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({ children }) => {
  const {
    state,
    currentPath,
    isOffline,
    unreadNotificationCount,
    unreadDmCount,
    navigate,
    setLanguage,
  } = useMindora();
  const s = tStrings(state.language);

  const navItems = [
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
        "/documents",
        "/groups",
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
      badge: unreadDmCount,
    },
    {
      path: "/profile",
      label: s.nav.profile,
      icon: User,
      match: ["/profile", "/notifications", "/subscriptions", "/support", "/settings"],
      badge: unreadNotificationCount,
    },
  ];

  const isActive = (matches: string[]) =>
    matches.some((m) => currentPath === m || currentPath.startsWith(`${m}/`));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50 md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white md:dark:border-slate-800 md:dark:bg-slate-900">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <button type="button" onClick={() => navigate("/home")} className="text-left">
            <MindoraLogo size="sm" />
          </button>
          <button
            type="button"
            onClick={() =>
              setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN)
            }
            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            title="Switch language"
          >
            {state.language}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.match);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Sidebar student status footer */}
        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
              <Flame className="h-3.5 w-3.5" />
              <span className="tabular-nums">{state.user.streakDays}d</span>
            </span>
            <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
              {state.user.credits} {s.common.credits}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate("/notifications")}
            className="mt-3 flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span className="inline-flex items-center gap-2">
              <Bell className="h-3.5 w-3.5" />
              <span>{s.profile.notifications}</span>
            </span>
            {unreadNotificationCount > 0 && (
              <span className="font-semibold text-amber-600 tabular-nums dark:text-amber-400">
                {unreadNotificationCount}
              </span>
            )}
          </button>
          {state.user.role === "admin" && (
            <button
              type="button"
              onClick={() => navigate("/admin/study-groups")}
              className="mt-2 flex w-full items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300"
            >
              <Shield className="h-3.5 w-3.5" />
              <span className="whitespace-nowrap">
                {state.language === AppLanguage.FR ? "Groupes Admin" : "Official Groups"}
              </span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
          <button type="button" onClick={() => navigate("/home")}>
            <MindoraLogo size="sm" />
          </button>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
              {state.user.credits} cr
            </span>
            <button
              type="button"
              onClick={() => navigate("/notifications")}
              aria-label="Notifications"
              className="relative rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Bell className="h-4 w-4" />
              {unreadNotificationCount > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                setLanguage(state.language === AppLanguage.EN ? AppLanguage.FR : AppLanguage.EN)
              }
              className="rounded-lg border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              {state.language}
            </button>
          </div>
        </header>

        {isOffline && (
          <div className="flex items-center justify-center gap-2 bg-amber-500 px-4 py-1.5 text-xs font-semibold text-slate-950">
            <WifiOff className="h-3.5 w-3.5" />
            <span>{s.common.offlineBanner}</span>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 px-2 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.match);
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
                active
                  ? "text-indigo-600 dark:text-indigo-400"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="absolute right-1/4 top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
