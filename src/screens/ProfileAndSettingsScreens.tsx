import React, { useRef, useState } from "react";
import {
  Award,
  Bell,
  Camera,
  ChevronRight,
  CreditCard,
  Flame,
  HelpCircle,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Sliders,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  AppAvatar,
  AppBadge,
  AppEmptyState,
  AppSurface,
  ConfirmDialog,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { SeedCatalog } from "../data/seedCatalog";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";
import type { AppLanguage, ThemeModeSetting } from "../types/mindora";

export const ProfileScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
}> = ({ onNavigate }) => {
  const { state, saveLocalAvatar, signOut } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const unreadAlerts = state.notifications.filter((n) => !n.isRead).length;

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        saveLocalAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const links = [
    {
      label: s.progressAnalytics,
      icon: <TrendingUp className="w-5 h-5" />,
      route: { name: "progress" } as AppRoute,
    },
    {
      label: s.studyGroups,
      icon: <Users className="w-5 h-5" />,
      route: { name: "groups" } as AppRoute,
    },
    {
      label: s.subscriptions,
      icon: <CreditCard className="w-5 h-5" />,
      route: { name: "subscriptions" } as AppRoute,
      badge: state.activeSubscription?.planName,
    },
    {
      label: s.notifications,
      icon: <Bell className="w-5 h-5" />,
      route: { name: "notifications" } as AppRoute,
      badge: unreadAlerts > 0 ? String(unreadAlerts) : undefined,
    },
    {
      label: isFr ? "Modifier profil académique" : "Academic Setup Wizard",
      icon: <Sliders className="w-5 h-5" />,
      route: { name: "onboarding" } as AppRoute,
    },
    {
      label: s.support,
      icon: <HelpCircle className="w-5 h-5" />,
      route: { name: "support" } as AppRoute,
    },
    {
      label: s.settings,
      icon: <Settings className="w-5 h-5" />,
      route: { name: "settings" } as AppRoute,
    },
  ];

  return (
    <div className="pb-8">
      <MindoraTopBar title={s.tabProfile} />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Identity Header */}
        <AppSurface className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <AppAvatar
                name={state.profile.fullName || state.profile.email || "M"}
                imageUrl={state.profile.avatarLocalPath}
                size={64}
              />
              <button
                type="button"
                aria-label="Upload avatar"
                onClick={() => fileRef.current?.click()}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center shadow-sm hover:bg-indigo-700"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {state.profile.fullName || (isFr ? "Étudiant MINDORA" : "MINDORA Student")}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{state.profile.email}</p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <AppBadge label={`${state.profile.educationSystem} · ${state.profile.level}`} tone="primary" />
                {state.profile.isVerified && (
                  <AppBadge
                    label={isFr ? "Vérifié" : "Verified"}
                    tone="success"
                    icon={<ShieldCheck className="w-3 h-3" />}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:flex-col sm:items-end">
            <AppBadge label={s.creditsLabel(state.creditsBalance)} tone="primary" icon={<Award className="w-3.5 h-3.5" />} />
            <AppBadge label={s.streakDaysLabel(state.streakDays)} tone="warning" icon={<Flame className="w-3.5 h-3.5" />} />
          </div>
        </AppSurface>

        {/* Achievements Row */}
        <AppSurface className="p-4 flex flex-wrap gap-2">
          <AppBadge
            label={isFr ? `${state.sessionsCompleted} sessions` : `${state.sessionsCompleted} sessions`}
            tone="success"
          />
          <AppBadge
            label={isFr ? `${state.flashcardsReviewed} flashcards` : `${state.flashcardsReviewed} flashcards`}
            tone="info"
          />
          <AppBadge
            label={isFr ? `${state.mockExamsCompleted} examens` : `${state.mockExamsCompleted} mock exams`}
            tone="primary"
          />
        </AppSurface>

        {/* Navigation Links */}
        <AppSurface className="divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {links.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.route)}
              className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/60 transition text-left"
            >
              <div className="flex items-center gap-3 text-slate-700 dark:text-slate-200">
                <span className="text-indigo-600 dark:text-indigo-400">{item.icon}</span>
                <span className="text-sm font-semibold">{item.label}</span>
              </div>
              <div className="flex items-center gap-2">
                {item.badge && <AppBadge label={item.badge} tone="primary" />}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
            </button>
          ))}
        </AppSurface>

        <button
          type="button"
          onClick={() => setSignOutOpen(true)}
          className="w-full py-3 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-red-100/70 dark:hover:bg-red-950/50 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>{s.signOut}</span>
        </button>
      </div>

      <ConfirmDialog
        open={signOutOpen}
        title={isFr ? "Se déconnecter ?" : "Sign out of MINDORA?"}
        message={
          isFr
            ? "Tu pourras te reconnecter à tout moment."
            : "Your local session data will be cleared until you sign back in."
        }
        confirmLabel={s.signOut}
        cancelLabel={s.cancel}
        destructive
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => {
          setSignOutOpen(false);
          void signOut();
          onNavigate({ name: "welcome" });
        }}
      />
    </div>
  );
};

export const SettingsScreen: React.FC<{
  onBack: () => void;
}> = ({ onBack }) => {
  const { state, apiBaseUrl, setThemeMode, setLanguage, updateApiBaseUrl, refreshAllFromServer } =
    useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const [urlInput, setUrlInput] = useState(apiBaseUrl);

  return (
    <div className="pb-8">
      <MindoraTopBar title={s.settings} onBack={onBack} />
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <AppSurface className="p-5 space-y-3">
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">{s.theme}</h2>
          <div className="grid grid-cols-3 gap-2">
            {(["system", "light", "dark"] as ThemeModeSetting[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setThemeMode(mode)}
                className={`py-2.5 rounded-xl border text-xs font-bold capitalize transition ${
                  state.themeMode === mode
                    ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                    : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </AppSurface>

        <AppSurface className="p-5 space-y-3">
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">{s.language}</h2>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { code: "en", label: "English" },
                { code: "fr", label: "Français" },
              ] as { code: AppLanguage; label: string }[]
            ).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLanguage(opt.code)}
                className={`py-2.5 rounded-xl border text-xs font-bold transition ${
                  state.language === opt.code
                    ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300"
                    : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </AppSurface>

        <AppSurface className="p-5 space-y-3">
          <h2 className="font-bold text-sm text-slate-900 dark:text-slate-100">
            {isFr ? "Serveur API & Synchronisation" : "API Server & Sync"}
          </h2>
          <div className="flex gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => updateApiBaseUrl(urlInput)}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
            >
              {s.save}
            </button>
          </div>
          <button
            type="button"
            disabled={state.isLoading}
            onClick={() => void refreshAllFromServer()}
            className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${state.isLoading ? "animate-spin" : ""}`} />
            <span>{isFr ? "Synchroniser maintenant" : "Sync now"}</span>
          </button>
        </AppSurface>

        <AppSurface className="p-4 flex items-center justify-between text-xs text-slate-500">
          <span>MINDORA Web Edition</span>
          <span className="font-mono font-semibold">v1.0.0</span>
        </AppSurface>
      </div>
    </div>
  );
};

export const StudyGroupsScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ onNavigate, onBack }) => {
  const { state, createStudyGroup, joinStudyGroup } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("Mathematics");
  const subjects = Object.keys(SeedCatalog.subjectTopics);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createStudyGroup(name, subject, state.profile.level);
    setName("");
    setModalOpen(false);
  };

  return (
    <div className="pb-8">
      <MindoraTopBar
        title={s.studyGroups}
        onBack={onBack}
        rightContent={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? "Créer un groupe" : "Create Group"}</span>
          </button>
        }
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 space-y-3">
        {state.studyGroups.length === 0 ? (
          <AppEmptyState
            icon={<Users className="w-6 h-6" />}
            title={isFr ? "Aucun groupe d'étude" : "No study groups yet"}
            description={isFr ? "Rejoins ou crée une salle pour réviser entre pairs." : "Create or join a peer revision group."}
            actionLabel={isFr ? "Créer un groupe" : "Create Group"}
            onAction={() => setModalOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {state.studyGroups.map((grp) => (
              <AppSurface key={grp.id} className="p-5 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <AppBadge label={grp.subject} tone="primary" />
                    <span className="text-xs text-slate-500 tabular-nums">
                      {grp.memberCount} {isFr ? "membres" : "members"}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 pt-1">
                    {grp.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{grp.examLevel}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-500">
                    {grp.messages.length} {isFr ? "messages" : "messages"}
                  </span>
                  {grp.isMember ? (
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: "groups-chat", groupId: grp.id })}
                      className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold"
                    >
                      {isFr ? "Ouvrir le chat" : "Open Chat"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        joinStudyGroup(grp.id);
                        onNavigate({ name: "groups-chat", groupId: grp.id });
                      }}
                      className="px-3.5 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
                    >
                      {isFr ? "Rejoindre" : "Join"}
                    </button>
                  )}
                </div>
              </AppSurface>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              {isFr ? "Créer un groupe d'étude" : "Create Study Group"}
            </h3>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="GCE Physics Revision Circle"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            >
              {subjects.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                {s.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                {s.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const StudyGroupChatScreen: React.FC<{
  groupId: string;
  onBack: () => void;
}> = ({ groupId, onBack }) => {
  const { state, leaveStudyGroup, sendGroupMessage } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const group = state.studyGroups.find((g) => g.id === groupId);
  const [text, setText] = useState("");
  const [leaveOpen, setLeaveOpen] = useState(false);

  if (!group) {
    return (
      <div>
        <MindoraTopBar title="Study Group" onBack={onBack} />
        <div className="p-6 text-center text-sm text-slate-500">Group not found.</div>
      </div>
    );
  }

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendGroupMessage(group.id, text);
    setText("");
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] md:h-screen">
      <MindoraTopBar
        title={group.name}
        onBack={onBack}
        rightContent={
          <button
            type="button"
            onClick={() => setLeaveOpen(true)}
            className="px-3 py-1.5 rounded-xl border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 text-xs font-semibold"
          >
            {isFr ? "Quitter" : "Leave"}
          </button>
        }
      />

      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 max-w-4xl w-full mx-auto space-y-3">
        {group.messages.map((m) => (
          <div key={m.id} className={`flex ${m.isMe ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 space-y-0.5 ${
                m.isMe
                  ? "bg-indigo-600 text-white"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
              }`}
            >
              {!m.isMe && (
                <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                  {m.senderName}
                </div>
              )}
              <p className="text-sm">{m.content}</p>
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSend}
        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4 max-w-4xl w-full mx-auto flex gap-2"
      >
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={isFr ? "Partager une astuce ou poser une question..." : "Share a study tip or question..."}
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
        />
        <button
          type="submit"
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold inline-flex items-center gap-1.5"
        >
          <Send className="w-4 h-4" />
          <span>{s.send}</span>
        </button>
      </form>

      <ConfirmDialog
        open={leaveOpen}
        title={isFr ? "Quitter ce groupe ?" : "Leave study group?"}
        message={
          isFr
            ? "Tu ne recevras plus les messages de ce groupe."
            : "You can rejoin anytime from the Study Groups list."
        }
        confirmLabel={isFr ? "Quitter" : "Leave"}
        cancelLabel={s.cancel}
        destructive
        onCancel={() => setLeaveOpen(false)}
        onConfirm={() => {
          leaveStudyGroup(group.id);
          setLeaveOpen(false);
          onBack();
        }}
      />
    </div>
  );
};
