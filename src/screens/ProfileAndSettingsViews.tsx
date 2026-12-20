import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Award,
  Ban,
  BarChart3,
  Bell,
  Bug,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Flag,
  Flame,
  Globe,
  GraduationCap,
  HardDrive,
  Heart,
  HelpCircle,
  Info,
  KeyRound,
  Languages,
  LifeBuoy,
  Lightbulb,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Monitor,
  Moon,
  Plus,
  RefreshCw,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Swords,
  Target,
  Trash2,
  Trophy,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AppLanguage,
  AppTheme,
  BetaFeedbackDeviceInfo,
  BetaFeedbackItem,
  BetaFeedbackType,
  ExamStatus,
  FollowerSummary,
  PeerProfileSummary,
  PublicProfilePayload,
  SessionStatus,
  UserSessionSummary,
  isAdminRole,
} from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { siteStrings } from "../i18n/site";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  MindoraLogo,
  MindoraSwitch,
  ModalContainer,
  PageHeader,
  ProgressBar,
  ReadinessRing,
} from "../components/MindoraComponents";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { DatePickerSheet } from "../components/PlannerCalendarWidgets";
import { BlockUserConfirmSheet, ReportContentSheet } from "../components/ReportAndBlockModals";
import { CardListSkeleton, ProfileSkeleton } from "../components/Skeletons";
import { AchievementBadgeSvg } from "../components/AchievementBadges";
import { PasswordStrengthMeter } from "../components/PasswordStrengthMeter";
import { getPasswordPolicyError } from "../utils/passwordPolicy";
import { getSoundEnabled, playSuccessSound, setSoundEnabled } from "../utils/feedback";
import { FeedbackSubmitMutation, getOfflineOutbox } from "../utils/offlineStore";
import {
  clearLocalCrashLogs,
  formatCrashLogsReport,
  getLocalCrashLogs,
  LocalCrashEntry,
} from "../utils/sentry";
import {
  computeLocalStorageStats,
  formatStorageBytes,
  LocalStorageBreakdown,
  purgeNonEssentialCache,
} from "../utils/storageManager";
import {
  buildStudyReminderCopy,
  getNotificationPermissionState,
  getOsNotificationSettingsGuide,
  normalizeReminderTime,
  REMINDER_TIME_OPTIONS,
} from "../utils/localReminders";
import { getNativePlatform } from "../utils/capacitorSafe";

type AiStyleOption = { id: string; en: string; fr: string };

const AiStyleSelectorButton: React.FC<{
  value: string;
  options: AiStyleOption[];
  isFr: boolean;
  onSelect: (styleId: string) => void;
}> = ({ value, options, isFr, onSelect }) => {
  const [open, setOpen] = useState(false);
  const selectedOpt =
    options.find((opt) => opt.id === value || opt.en === value || opt.fr === value) || options[0];
  const currentLabel = selectedOpt ? (isFr ? selectedOpt.fr : selectedOpt.en) : value;
  const currentTitle = currentLabel.split(/\s+[—-]\s+|\s*:\s*/)[0];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-1.5 flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-left transition hover:border-indigo-400 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:hover:border-[#818CF8]"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Sparkles className="h-4 w-4 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
          <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
            {currentTitle || (isFr ? "Choisir un style" : "Choose style")}
          </span>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      <ResponsiveModal
        open={open}
        onClose={() => setOpen(false)}
        title={isFr ? "Style du Tuteur IA" : "AI Tutor Style"}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-2.5">
          {options.map((styleOpt) => {
              const label = isFr ? styleOpt.fr : styleOpt.en;
              const [title, ...rest] = label.split(/\s+[—-]\s+|\s*:\s*/);
              const desc = rest.join(" — ");
              const active =
                value === styleOpt.id || value === styleOpt.en || value === styleOpt.fr;
              return (
                <button
                  key={styleOpt.id}
                  type="button"
                  onClick={() => {
                    onSelect(styleOpt.id);
                    setOpen(false);
                  }}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? "border-indigo-600 bg-indigo-50/80 dark:border-[#818CF8] dark:bg-indigo-950/40"
                      : "border-slate-200 bg-white hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:hover:bg-[#1E2433]"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {title || label}
                    </p>
                    {desc && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
                        {desc}
                      </p>
                    )}
                  </div>
                  {active && (
                    <Check className="h-4 w-4 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
                  )}
                </button>
              );
          })}
        </div>
      </ResponsiveModal>
    </>
  );
};

const DeleteAccountModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { state, deleteAccount, navigate } = useMindora();
  const s = tStrings(state.language);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setPassword("");
      setErr(null);
      setSubmitting(false);
    }
  }, [open]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || submitting) return;
    setSubmitting(true);
    setErr(null);
    const res = await deleteAccount(password);
    setSubmitting(false);
    if (res.ok) {
      onClose();
      navigate("/login");
    } else {
      setErr(res.error || s.common.loadError);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={s.profile.deleteConfirmTitle}
      closeLabel={s.common.close}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs leading-relaxed text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="space-y-1">
            <p>{s.profile.deleteConfirmPrompt}</p>
            <p className="opacity-90">
              {state.language === AppLanguage.FR
                ? "Conformément au RGPD, vos sessions, plannings, flashcards, examens, discussions IA, messages privés et relations sociales seront définitivement supprimés. Seules les pièces comptables légales sont conservées de façon anonymisée."
                : "Under GDPR, your sessions, study plans, flashcards, mock exams, AI chats, direct messages, and social links are permanently erased. Legal payment records are retained only in anonymized form."}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            {s.auth.password}
          </label>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={s.profile.enterPassword}
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-rose-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
        </div>

        {err && (
          <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
            {err}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            {s.common.cancel}
          </button>
          <button
            type="submit"
            disabled={submitting || !password.trim()}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{s.profile.deleteAccount}</span>
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
};

export const FollowersModal: React.FC<{
  userId: string;
  mode: "followers" | "following";
  onClose: () => void;
}> = ({ userId, mode, onClose }) => {
  const { state, navigate, fetchFollowers, fetchFollowing, followUser, unfollowUser } =
    useMindora();
  const isFr = state.language === AppLanguage.FR;

  const [items, setItems] = useState<FollowerSummary[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadPage = useCallback(
    async (p: number) => {
      setLoading(true);
      const res =
        mode === "followers"
          ? await fetchFollowers(userId, p)
          : await fetchFollowing(userId, p);
      setItems(res.items);
      setPage(res.page);
      setTotalPages(res.totalPages);
      setLoading(false);
    },
    [fetchFollowers, fetchFollowing, mode, userId]
  );

  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  const handleToggleFollow = async (target: FollowerSummary) => {
    if (target.isFollowing) {
      const ok = await unfollowUser(target.id);
      if (ok) {
        setItems((prev) =>
          prev.map((x) => (x.id === target.id ? { ...x, isFollowing: false } : x))
        );
      }
    } else {
      const res = await followUser(target.id);
      if (res) {
        setItems((prev) =>
          prev.map((x) => (x.id === target.id ? { ...x, isFollowing: true } : x))
        );
      }
    }
  };

  const modalTitle =
    mode === "followers"
      ? isFr
        ? "Abonnés"
        : "Followers"
      : isFr
        ? "Abonnements"
        : "Following";

  return (
    <ModalContainer open onClose={onClose} title={modalTitle} maxWidthClass="max-w-md">
      <div className="flex max-h-[78vh] flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-[#2D3748]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {modalTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? "Fermer" : "Close"}
            className="btn-interactive flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433] dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          {loading ? (
            <CardListSkeleton cards={2} />
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
              {mode === "followers"
                ? isFr
                  ? "Aucun abonné pour le moment."
                  : "No followers yet."
                : isFr
                  ? "Aucun abonnement pour le moment."
                  : "Not following anyone yet."}
            </p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const isSelf = item.id === state.user.id;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-[#2D3748] dark:bg-[#1E2433]/60"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        navigate(`/users/${item.id}`);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      {item.avatarUrl ? (
                        <img
                          src={item.avatarUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="h-10 w-10 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-[#818CF8]">
                          {item.initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                          {item.level}
                          {item.school ? ` · ${item.school}` : item.city ? ` · ${item.city}` : ""}
                        </p>
                      </div>
                    </button>

                    {!isSelf && (
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(item)}
                        className={`btn-interactive min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                          item.isFollowing
                            ? "border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                            : "bg-indigo-600 text-white hover:bg-indigo-700"
                        }`}
                      >
                        {item.isFollowing
                          ? isFr
                            ? "Suivi"
                            : "Following"
                          : isFr
                            ? "Suivre"
                            : "Follow"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-[#2D3748]">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => loadPage(page - 1)}
              className="btn-interactive min-h-[44px] rounded-lg border border-slate-200 px-3.5 py-1.5 font-semibold disabled:opacity-40 dark:border-[#2D3748]"
            >
              {isFr ? "Précédent" : "Prev"}
            </button>
            <span className="font-mono text-slate-500 tabular-nums dark:text-[#94A3B8]">
              {page}/{totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => loadPage(page + 1)}
              className="btn-interactive min-h-[44px] rounded-lg border border-slate-200 px-3.5 py-1.5 font-semibold disabled:opacity-40 dark:border-[#2D3748]"
            >
              {isFr ? "Suivant" : "Next"}
            </button>
          </div>
        )}
      </div>
    </ModalContainer>
  );
};

const ProfileRichTabs: React.FC<{
  payload: PublicProfilePayload | null;
  loading: boolean;
  isFr: boolean;
}> = ({ payload, loading, isFr }) => {
  const { navigate } = useMindora();
  const s = tStrings(isFr ? AppLanguage.FR : AppLanguage.EN);
  const [tab, setTab] = useState<"activity" | "achievements" | "battles" | "groups">("activity");

  const tabs = [
    { id: "activity" as const, label: s.profile.activity, icon: Activity },
    { id: "achievements" as const, label: s.social.achievements, icon: Award },
    { id: "battles" as const, label: s.social.battles, icon: Swords },
    { id: "groups" as const, label: s.learn.studyGroups, icon: Users },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#2D3748] dark:bg-[#131824]">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`btn-interactive flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                active
                  ? "bg-white text-slate-900 shadow-xs dark:bg-[#1E2433] dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-[#E2E8F0]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <CardListSkeleton cards={2} />
      ) : !payload ? (
        <MindoraCard className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          {isFr ? "Données détaillées indisponibles." : "Detailed profile activity unavailable."}
        </MindoraCard>
      ) : tab === "activity" ? (
        payload.activities.length === 0 ? (
          <MindoraCard className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {isFr
              ? "Aucune activité récente enregistrée."
              : "No recent study activities yet."}
          </MindoraCard>
        ) : (
          <div className="space-y-2.5">
            {payload.activities.map((act) => (
              <MindoraCard
                key={act.id}
                onClick={act.targetRoute ? () => navigate(act.targetRoute!) : undefined}
                className="flex items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {isFr ? act.titleFr : act.title}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {act.subtitle}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                  {act.date}
                </span>
              </MindoraCard>
            ))}
          </div>
        )
      ) : tab === "achievements" ? (
        payload.achievements.length === 0 ? (
          <MindoraCard className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {isFr ? "Aucun badge débloqué pour l'instant." : "No achievements unlocked yet."}
          </MindoraCard>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {payload.achievements.map((ach) => (
              <MindoraCard key={ach.id} className="flex items-start gap-3 p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                  <Trophy className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {isFr ? ach.nameFr : ach.nameEn}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {isFr ? ach.descriptionFr : ach.descriptionEn}
                  </p>
                  <p className="mt-1 font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                    +{ach.xpReward} XP · {ach.unlockedAt.slice(0, 10)}
                  </p>
                </div>
              </MindoraCard>
            ))}
          </div>
        )
      ) : tab === "battles" ? (
        payload.battles.length === 0 ? (
          <MindoraCard className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            {isFr ? "Aucun duel quiz enregistré." : "No peer quiz battles yet."}
          </MindoraCard>
        ) : (
          <div className="space-y-2.5">
            {payload.battles.map((b) => {
              const won = b.winnerId === payload.profile.id;
              const draw = b.status === "finished" && b.winnerId === null;
              return (
                <MindoraCard
                  key={b.id}
                  onClick={() => navigate(`/battles/${b.id}`)}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {b.challengerName} vs {b.opponentName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {b.subject} · {b.createdAt.slice(0, 10)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold ${
                      b.status !== "finished"
                        ? "text-slate-500 dark:text-slate-400"
                        : won
                          ? "text-emerald-600 dark:text-emerald-400"
                          : draw
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {b.status !== "finished"
                      ? b.status
                      : won
                        ? isFr
                          ? "Victoire"
                          : "Won"
                        : draw
                          ? isFr
                            ? "Nul"
                            : "Draw"
                          : isFr
                            ? "Défaite"
                            : "Lost"}
                  </span>
                </MindoraCard>
              );
            })}
          </div>
        )
      ) : payload.groups.length === 0 ? (
        <MindoraCard className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          {isFr ? "Aucun groupe d'étude rejoint." : "No study groups joined yet."}
        </MindoraCard>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {payload.groups.map((g) => (
            <MindoraCard
              key={g.id}
              onClick={() => navigate(`/groups/${g.id}`)}
              className="flex items-center justify-between gap-3 p-4"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {g.name}
                </p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {g.subject} · {g.level}
                </p>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                {g.memberCount} {isFr ? "membres" : "members"}
              </span>
            </MindoraCard>
          ))}
        </div>
      )}
    </div>
  );
};

export const ProfileView: React.FC = () => {
  const {
    state,
    navigate,
    unreadNotificationCount,
    examReadinessPercent,
    uploadAvatarFile,
    uploadCoverFile,
    fetchPublicUserProfile,
    logout,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [richData, setRichData] = useState<PublicProfilePayload | null>(null);
  const [loadingRich, setLoadingRich] = useState(true);
  const [followModal, setFollowModal] = useState<"followers" | "following" | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    if (!state.user.id) return;
    (async () => {
      setLoadingRich(true);
      const data = await fetchPublicUserProfile(state.user.id);
      if (active) {
        setRichData(data);
        setLoadingRich(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchPublicUserProfile, state.user.id]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadAvatarFile(file);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadCoverFile(file);
  };

  const initials = state.user.name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const quickLinks: Array<{
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    subtitle: string;
    tintClass: string;
    meta?: string;
  }> = [
    {
      path: "/settings",
      icon: Settings,
      label: s.profile.settings,
      subtitle: isFr ? "Thème, langue, confidentialité & IA" : "Theme, language, privacy & AI consent",
      tintClass: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]",
    },
    {
      path: "/notifications",
      icon: Bell,
      label: s.profile.notifications,
      subtitle: isFr ? "Rappels d'étude & alertes groupes" : "Study reminders & group alerts",
      tintClass: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
      meta: unreadNotificationCount > 0 ? `${unreadNotificationCount}` : undefined,
    },
    {
      path: "/subscriptions",
      icon: CreditCard,
      label: s.profile.subscriptions,
      subtitle: isFr ? "Offre actuelle & recharges crédits" : "Current plan & credit packs",
      tintClass: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
      meta: state.user.subscriptionTier,
    },
    {
      path: "/progress",
      icon: BarChart3,
      label: s.profile.progress,
      subtitle: isFr ? "Maîtrise par matière & examens blancs" : "Subject mastery & mock exam stats",
      tintClass: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]",
    },
    {
      path: "/battles",
      icon: Swords,
      label: isFr ? "Mes duels & scores" : "My Battles & Scores",
      subtitle: isFr ? "Historique victoires / défaites entre amis" : "Friend duel wins & loss history",
      tintClass: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
      meta: (() => {
        const finished = state.battles.filter((b) => b.status === "finished");
        if (finished.length === 0) return undefined;
        const wins = finished.filter((b) => b.winnerId === state.user.id).length;
        const losses = finished.filter((b) => b.winnerId && b.winnerId !== state.user.id).length;
        return `${wins}${isFr ? "V" : "W"}·${losses}${isFr ? "D" : "L"}`;
      })(),
    },
    {
      path: "/profile/feedback",
      icon: MessageSquare,
      label: s.profile.feedback,
      subtitle: isFr ? "Signaler un bug ou suggérer une idée" : "Report a bug or suggest a feature",
      tintClass: "bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]",
    },
    {
      path: "/support",
      icon: LifeBuoy,
      label: s.profile.support,
      subtitle: isFr ? "FAQ GCE / Bac, WhatsApp & assistance" : "GCE / Bac FAQ, WhatsApp & tickets",
      tintClass: "bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]",
    },
    {
      path: "/about",
      icon: Info,
      label: s.profile.about,
      subtitle: isFr ? "Équipe, notes de version & légal" : "Team, changelog & legal notices",
      tintClass: "bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]",
    },
    ...(isAdminRole(state.user.role)
      ? [
          {
            path: "/admin",
            icon: Shield,
            label: isFr ? "Admin — Console & 2FA" : "Admin — Console & 2FA",
            subtitle: isFr ? "Utilisateurs, groupes & modération" : "Users, groups & moderation",
            tintClass: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]",
          },
          {
            path: "/admin/feedback",
            icon: Bug,
            label: isFr ? "Admin — Feedbacks Beta" : "Admin — Beta Feedback",
            subtitle: isFr ? "Retours utilisateurs & captures" : "Beta bug reports & suggestions",
            tintClass: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
          },
          {
            path: "/admin/contributions",
            icon: Shield,
            label: isFr ? "Admin — Modération Documents" : "Admin — Document Moderation",
            subtitle: isFr ? "Validation des cours partagés" : "Review shared study documents",
            tintClass: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
          },
        ]
      : []),
  ];

  const followersCount =
    richData?.stats.followers_count ?? state.user.followersCount ?? 0;
  const followingCount =
    richData?.stats.following_count ?? state.user.followingCount ?? 0;

  const unlockedBadges = (richData?.achievements || []).slice(0, 6);
  const recentActivities = (richData?.activities || []).slice(0, 3);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={s.profile.title}
        actions={
          <button
            type="button"
            onClick={() => navigate("/profile/edit")}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
          >
            <span>{isFr ? "Éditer" : "Edit"}</span>
          </button>
        }
      />

      {/* Cover 160px & 80px Avatar Header Card */}
      <MindoraCard className="overflow-hidden p-0 sm:p-0">
        <div className="relative h-40 w-full bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800">
          {state.user.coverUrl && (
            <img
              src={state.user.coverUrl}
              alt={s.profile.coverPhoto}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          )}
          <input
            ref={coverInputRef}
            type="file"
            accept="image/png,image/jpeg"
            onChange={handleCoverUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            className="absolute bottom-3 right-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-950/75 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-xs hover:bg-slate-950/90"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{isFr ? "Couverture" : "Cover"}</span>
          </button>
        </div>

        <div className="px-4 pb-5 sm:px-6 sm:pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
            <div className="relative">
              {state.user.avatarUrl ? (
                <img
                  src={state.user.avatarUrl}
                  alt={state.user.name}
                  referrerPolicy="no-referrer"
                  className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover shadow-md dark:border-slate-900 dark:bg-slate-900"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-indigo-600 font-display text-xl font-bold text-white shadow-md dark:border-slate-900">
                  {initials || "ST"}
                </div>
              )}
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                aria-label={s.profile.avatarPhoto}
                className="absolute -bottom-1 -right-1 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-white shadow-xs hover:bg-indigo-600 dark:border-slate-900"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => navigate(`/users/${state.user.id}`)}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{s.profile.viewPublic}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/profile/edit")}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
              >
                {s.profile.editBtn}
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-slate-900 break-words dark:text-white">
                {state.user.name}
              </h2>
              {isAdminRole(state.user.role) && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-[#818CF8]">
                  <span aria-hidden="true">·</span>
                  <Shield className="h-3.5 w-3.5" />
                  <span>{state.user.role === "super_admin" ? "Super Admin" : "Admin"}</span>
                </span>
              )}
              {state.user.emailVerified && (
                <ShieldCheck
                  className="h-4 w-4 shrink-0 text-emerald-500"
                  aria-label={isFr ? "Compte vérifié" : "Verified account"}
                />
              )}
            </div>

            {state.user.bio && (
              <p className="text-sm leading-relaxed text-slate-600 break-words dark:text-slate-300">
                {state.user.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              {(state.user.city || state.user.country) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  {[state.user.city, state.user.country].filter(Boolean).join(", ")}
                </span>
              )}
              {state.user.school && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  {state.user.school}
                </span>
              )}
              <span className="font-medium text-indigo-600 dark:text-[#818CF8]">
                {state.user.level}
                {state.user.fieldOfStudy ? ` · ${state.user.fieldOfStudy}` : ""}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs">
              <button
                type="button"
                onClick={() => setFollowModal("followers")}
                className="font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400"
              >
                <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                  {followersCount}
                </span>{" "}
                {s.profile.followers}
              </button>
              <button
                type="button"
                onClick={() => setFollowModal("following")}
                className="font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400"
              >
                <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                  {followingCount}
                </span>{" "}
                {s.profile.following}
              </button>
              <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                {state.user.credits} {s.common.credits}
              </span>
            </div>
          </div>

          {/* 2x2 Stats Grid */}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 dark:border-[#2D3748]">
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-[#1E2433]">
              <p className="inline-flex items-center justify-center gap-1 font-display text-lg font-bold tabular-nums text-amber-600 dark:text-[#FBBF24]">
                <Flame className="h-4 w-4" />
                {state.user.streakDays}d
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">{s.home.streak}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-[#1E2433]">
              <p className="font-display text-lg font-bold tabular-nums text-indigo-600 dark:text-[#818CF8]">
                {examReadinessPercent}%
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">{s.home.readiness}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-[#1E2433]">
              <p className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {richData?.stats.achievements_count ?? state.userAchievements.length}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">{s.social.achievements}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-[#1E2433]">
              <p className="font-display text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {richData?.stats.xp ?? state.user.xp ?? 0}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">{s.profile.xpLabel}</p>
            </div>
          </div>
        </div>
      </MindoraCard>

      {/* 3x2 Unlocked Badges Showcase */}
      <MindoraCard className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {s.profile.unlockedBadges}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/achievements")}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
          >
            {s.profile.seeAll} →
          </button>
        </div>

        {loadingRich ? (
          <CardListSkeleton cards={2} />
        ) : unlockedBadges.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Aucun badge débloqué pour l'instant." : "No badges unlocked yet."}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {unlockedBadges.map((ach) => (
              <button
                key={ach.id}
                type="button"
                onClick={() => navigate("/achievements")}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-center transition hover:border-indigo-300 dark:border-[#2D3748] dark:bg-[#1E2433]"
              >
                <AchievementBadgeSvg
                  code={ach.code || ach.id}
                  unlocked
                  className="h-10 w-10 shrink-0"
                />
                <p className="line-clamp-2 text-[11px] font-bold leading-tight text-slate-900 dark:text-white">
                  {isFr ? ach.nameFr : ach.nameEn}
                </p>
              </button>
            ))}
          </div>
        )}
      </MindoraCard>

      {/* Last 3 Recent Activities */}
      <MindoraCard className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {s.profile.recentActivity}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/progress")}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
          >
            {s.profile.seeAll} →
          </button>
        </div>
        {loadingRich ? (
          <CardListSkeleton cards={2} />
        ) : recentActivities.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Aucune activité récente enregistrée." : "No recent study activities yet."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-[#2D3748]">
            {recentActivities.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => act.targetRoute && navigate(act.targetRoute)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {isFr ? act.titleFr : act.title}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                    {act.subtitle}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                  {act.date}
                </span>
              </button>
            ))}
          </div>
        )}
      </MindoraCard>

      {/* Quick Links — WhatsApp/Instagram Grouped Rows */}
      <MindoraCard className="divide-y divide-slate-100 overflow-hidden p-0 sm:p-0 dark:divide-[#2D3748]">
        {quickLinks.map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.path}
              type="button"
              onClick={() => navigate(row.path)}
              className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 active:bg-slate-100 sm:px-5 dark:hover:bg-[#1E2433]/60"
            >
              <span className="flex min-w-0 flex-1 items-center gap-3.5">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${row.tintClass}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {row.label}
                  </span>
                  <span className="block truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                    {row.subtitle}
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                {row.meta && (
                  <span className="font-mono text-indigo-600 tabular-nums dark:text-[#818CF8]">
                    {row.meta}
                  </span>
                )}
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </span>
            </button>
          );
        })}
      </MindoraCard>

      {/* Danger Zone: Logout & Delete Account */}
      <MindoraCard className="space-y-3 border-rose-200 bg-rose-50/30 p-4 sm:p-5 dark:border-rose-900/60 dark:bg-rose-950/15">
        <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
          {s.profile.dangerZone}
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => logout()}
            className="btn-interactive inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
          >
            <LogOut className="h-4 w-4" />
            <span>{s.profile.signOut}</span>
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="btn-interactive inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-rose-400 hover:bg-rose-950/50 dark:bg-[#0A0E1A]"
          >
            <Trash2 className="h-4 w-4" />
            <span>{s.profile.deleteAccount}</span>
          </button>
        </div>
      </MindoraCard>

      {followModal && (
        <FollowersModal
          userId={state.user.id}
          mode={followModal}
          onClose={() => setFollowModal(null)}
        />
      )}

      <DeleteAccountModal open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </div>
  );
};

export const PublicProfileView: React.FC<{ userId: string }> = ({ userId }) => {
  const {
    state,
    goBack,
    navigate,
    fetchPublicUserProfile,
    followUser,
    unfollowUser,
    unblockUser,
    startOrOpenDmConversation,
    createBattle,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [payload, setPayload] = useState<PublicProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [followModal, setFollowModal] = useState<"followers" | "following" | null>(null);
  const [busyFollow, setBusyFollow] = useState(false);
  const [reportUserOpen, setReportUserOpen] = useState(false);
  const [blockUserOpen, setBlockUserOpen] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const res = await fetchPublicUserProfile(userId);
      if (active) {
        setPayload(res);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchPublicUserProfile, userId]);

  if (loading) return <ProfileSkeleton />;
  if (!payload) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader
          title={isFr ? "Profil introuvable" : "Student profile not found"}
          onBack={goBack}
        />
        <EmptyState
          illustration="dashboard"
          title={isFr ? "Utilisateur introuvable" : "Profile unavailable"}
          description={
            isFr
              ? "Ce compte n'existe pas ou n'est plus accessible."
              : "This profile could not be found."
          }
        />
      </div>
    );
  }

  const { profile, isOwner, isFollowing, stats } = payload;
  const isPeerBlocked = !isOwner && (state.user.blockedUserIds || []).includes(profile.id);

  const handleFollowToggle = async () => {
    if (busyFollow) return;
    setBusyFollow(true);
    if (isFollowing) {
      const ok = await unfollowUser(profile.id);
      if (ok) {
        setPayload((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: false,
                stats: {
                  ...prev.stats,
                  followers_count: Math.max(0, prev.stats.followers_count - 1),
                },
              }
            : prev
        );
      }
    } else {
      const res = await followUser(profile.id);
      if (res) {
        setPayload((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: res.following,
                stats: { ...prev.stats, followers_count: res.followersCount },
              }
            : prev
        );
      }
    }
    setBusyFollow(false);
  };

  const handleMessage = async () => {
    const conv = await startOrOpenDmConversation(profile.id);
    if (conv) navigate(`/messages/${conv.id}`);
  };

  const handleChallenge = async () => {
    const subject =
      profile.subjects[0] || state.user.subjects[0] || "Mathematics";
    const battle = await createBattle(profile.id, subject);
    if (battle) navigate(`/battles/${battle.id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={profile.name} onBack={goBack} />

      {isPeerBlocked && (
        <MindoraCard className="border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Ban className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p className="text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
                {isFr
                  ? "Vous avez bloqué cet utilisateur. Ses messages et interactions sont masqués."
                  : "You blocked this user. Their messages and interactions are hidden."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => unblockUser(profile.id)}
              className="btn-interactive min-h-[38px] rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 dark:border-amber-700 dark:bg-[#131824] dark:text-amber-200"
            >
              {isFr ? "Débloquer" : "Unblock"}
            </button>
          </div>
        </MindoraCard>
      )}

      <MindoraCard className="overflow-hidden p-0">
        <div className="relative h-40 w-full bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-800 sm:h-48">
          {profile.coverUrl && (
            <img
              src={profile.coverUrl}
              alt={profile.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          )}
        </div>

        <div className="px-5 pb-6 sm:px-6">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-4">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-24 w-24 rounded-full border-4 border-white bg-white object-cover shadow-md dark:border-slate-900 dark:bg-slate-900"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-indigo-600 font-display text-2xl font-bold text-white shadow-md dark:border-slate-900">
                {profile.initials}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => navigate("/profile/edit")}
                  className="btn-interactive min-h-[42px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {s.profile.editProfile}
                </button>
              ) : (
                <>
                  {!isPeerBlocked && (
                    <>
                      <button
                        type="button"
                        disabled={busyFollow}
                        onClick={handleFollowToggle}
                        className={`btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isFollowing
                            ? "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                            : "bg-indigo-600 text-white hover:bg-indigo-700"
                        }`}
                      >
                        {isFollowing ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>{s.profile.followingStatus}</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>{s.profile.follow}</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleMessage}
                        className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Message</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleChallenge}
                        className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        <span>{isFr ? "Défier" : "Challenge"}</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setReportUserOpen(true)}
                    title={isFr ? "Signaler cet utilisateur" : "Report user"}
                    aria-label={isFr ? "Signaler cet utilisateur" : "Report user"}
                    className="btn-interactive inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-amber-600 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#94A3B8]"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      isPeerBlocked ? unblockUser(profile.id) : setBlockUserOpen(true)
                    }
                    title={
                      isPeerBlocked
                        ? isFr
                          ? "Débloquer"
                          : "Unblock"
                        : isFr
                          ? "Bloquer cet utilisateur"
                          : "Block user"
                    }
                    aria-label={
                      isPeerBlocked
                        ? isFr
                          ? "Débloquer"
                          : "Unblock"
                        : isFr
                          ? "Bloquer cet utilisateur"
                          : "Block user"
                    }
                    className="btn-interactive inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-[#131824] dark:text-rose-400"
                  >
                    <Ban className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {profile.name}
            </h2>
            {profile.bio && (
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {profile.bio}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              {(profile.city || profile.country) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                  {[profile.city, profile.country].filter(Boolean).join(", ")}
                </span>
              )}
              {profile.school && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-3.5 w-3.5 text-indigo-500" />
                  {profile.school}
                </span>
              )}
              <span className="font-medium text-indigo-600 dark:text-indigo-400">
                {profile.level}
                {profile.fieldOfStudy ? ` · ${profile.fieldOfStudy}` : ""}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs">
              <button
                type="button"
                onClick={() => setFollowModal("followers")}
                className="font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-200"
              >
                <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                  {stats.followers_count}
                </span>{" "}
                {s.profile.followers}
              </button>
              <button
                type="button"
                onClick={() => setFollowModal("following")}
                className="font-semibold text-slate-700 hover:text-indigo-600 dark:text-slate-200"
              >
                <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                  {stats.following_count}
                </span>{" "}
                {s.profile.following}
              </button>
              <span className="font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                {stats.xp} XP
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4 dark:border-slate-800">
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
              <p className="inline-flex items-center justify-center gap-1 font-display text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                <Flame className="h-4 w-4" />
                {stats.streak}d
              </p>
              <p className="text-[11px] text-slate-500">{s.home.streak}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
              <p className="font-display text-lg font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {stats.readiness}%
              </p>
              <p className="text-[11px] text-slate-500">{s.home.readiness}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
              <p className="font-display text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {stats.achievements_count}
              </p>
              <p className="text-[11px] text-slate-500">{s.social.achievements}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-center dark:bg-slate-800/60">
              <p className="font-display text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {stats.battles_won}
              </p>
              <p className="text-[11px] text-slate-500">
                {isFr ? "Duels gagnés" : "Battles Won"}
              </p>
            </div>
          </div>
        </div>
      </MindoraCard>

      {!profile.publicProfile && !isOwner ? (
        <MindoraCard className="flex items-center gap-3 p-5 text-xs text-slate-600 dark:text-slate-300">
          <ShieldCheck className="h-5 w-5 shrink-0 text-indigo-500" />
          <span>
            {isFr
              ? "Cet étudiant a choisi de garder son activité détaillée privée."
              : "This student keeps their detailed activity private."}
          </span>
        </MindoraCard>
      ) : (
        <ProfileRichTabs payload={payload} loading={false} isFr={isFr} />
      )}

      {followModal && (
        <FollowersModal
          userId={profile.id}
          mode={followModal}
          onClose={() => setFollowModal(null)}
        />
      )}

      {!isOwner && (
        <>
          <ReportContentSheet
            open={reportUserOpen}
            onClose={() => setReportUserOpen(false)}
            targetType="user"
            targetId={profile.id}
            previewText={profile.name}
          />
          <BlockUserConfirmSheet
            open={blockUserOpen}
            onClose={() => setBlockUserOpen(false)}
            userId={profile.id}
            userName={profile.name}
          />
        </>
      )}
    </div>
  );
};

export const EditProfileView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    updateProfile,
    verifyEmailChangeOtp,
    addCustomSubject,
    deleteCustomSubject,
    uploadAvatarFile,
    uploadCoverFile,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const catalog = state.settings;
  const user = state.user;

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const coverInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || "");
  const [bio, setBio] = useState(user.bio || "");
  const [dateOfBirth, setDateOfBirth] = useState(user.dateOfBirth || "");
  const [country, setCountry] = useState(user.country);
  const [city, setCity] = useState(user.city || "");
  const [school, setSchool] = useState(user.school || "");
  const [fieldOfStudy, setFieldOfStudy] = useState(user.fieldOfStudy || "");
  const [publicProfile, setPublicProfile] = useState(user.publicProfile !== false);
  const [educationSystem, setEducationSystem] = useState(user.educationSystem);
  const [level, setLevel] = useState(user.level);
  const [specialty, setSpecialty] = useState(user.specialty || "");
  const [subjects, setSubjects] = useState<string[]>(user.subjects);
  const [targetExamDate, setTargetExamDate] = useState(user.targetExamDate || "");
  const [datePickerTarget, setDatePickerTarget] = useState<"dob" | "exam" | null>(null);
  const [language, setLanguage] = useState<AppLanguage>(user.language);
  const [aiStyle, setAiStyle] = useState(user.aiStyle);

  const [subjectSearch, setSubjectSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [pendingEmailChange, setPendingEmailChange] = useState<string | null>(
    user.pendingNewEmail || null
  );
  const [emailOtpCode, setEmailOtpCode] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [confirmDeleteCustom, setConfirmDeleteCustom] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const levelOptions = catalog.educationLevels
    .filter((l) => l.systemId === educationSystem)
    .sort((a, b) => a.order - b.order);

  const toggleSubject = (subj: string) => {
    setSubjects((prev) =>
      prev.includes(subj) ? prev.filter((x) => x !== subj) : [...prev, subj]
    );
  };

  const filteredSubjects = catalog.mergedSubjects.filter((subj) =>
    subj.toLowerCase().includes(subjectSearch.trim().toLowerCase())
  );
  const exactMatch = catalog.mergedSubjects.some(
    (s) => s.toLowerCase() === subjectSearch.trim().toLowerCase()
  );

  const handleAddSubject = async () => {
    const clean = subjectSearch.trim();
    if (clean.length < 2) return;
    const ok = await addCustomSubject(clean, level);
    if (ok) {
      setSubjects((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
      setSubjectSearch("");
    }
  };

  const nameHasHtmlError = /[<>]/.test(name);
  const bioHasHtmlError = /[<>]/.test(bio);
  const cityHasHtmlError = /[<>]/.test(city);
  const schoolHasHtmlError = /[<>]/.test(school);
  const fieldHasHtmlError = /[<>]/.test(fieldOfStudy);
  const hasHtmlError =
    nameHasHtmlError ||
    bioHasHtmlError ||
    cityHasHtmlError ||
    schoolHasHtmlError ||
    fieldHasHtmlError;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || hasHtmlError) return;
    setSaving(true);
    const res = await updateProfile({
      name,
      email,
      phone,
      bio,
      dateOfBirth,
      country,
      city,
      school,
      fieldOfStudy,
      publicProfile,
      educationSystem,
      level,
      specialty,
      subjects,
      targetExamDate,
      language,
      aiStyle,
    });
    setSaving(false);
    if (res.ok && res.emailVerificationRequired && res.pendingEmail) {
      setPendingEmailChange(res.pendingEmail);
    } else if (res.ok) {
      navigate("/profile");
    }
  };

  const handleVerifyEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyingEmail) return;
    setVerifyingEmail(true);
    const res = await verifyEmailChangeOtp(emailOtpCode);
    setVerifyingEmail(false);
    if (res.ok) {
      setPendingEmailChange(null);
      setEmailOtpCode("");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={s.profile.editProfile}
        subtitle={
          isFr
            ? "Mettez à jour vos photos, établissement, filière et matières."
            : "Update your photos, school, field of study, academic level, and subjects."
        }
        onBack={goBack}
      />

      {/* Avatar & Cover Upload Preview Card */}
      <MindoraCard className="overflow-hidden p-0">
        <div className="relative h-32 w-full bg-gradient-to-r from-indigo-600 to-violet-700">
          {user.coverUrl && (
            <img
              src={user.coverUrl}
              alt={s.profile.coverPhoto}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          )}
          <input
            ref={coverInputRef}
            type="file"
            accept="image/png,image/jpeg"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setUploadingPhoto(true);
              await uploadCoverFile(file);
              setUploadingPhoto(false);
            }}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploadingPhoto}
            onClick={() => coverInputRef.current?.click()}
            className="absolute bottom-2.5 right-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-950"
          >
            <Camera className="h-3.5 w-3.5" />
            <span>{isFr ? "Changer couverture (5 Mo)" : "Change Cover (5 MB)"}</span>
          </button>
        </div>
        <div className="flex items-center gap-4 px-5 py-4">
          <div className="relative -mt-10">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover shadow-md dark:border-slate-900 dark:bg-slate-900"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-indigo-600 font-display text-lg font-bold text-white shadow-md dark:border-slate-900">
                {user.name.slice(0, 2).toUpperCase() || "ST"}
              </div>
            )}
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploadingPhoto(true);
                await uploadAvatarFile(file);
                setUploadingPhoto(false);
              }}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => avatarInputRef.current?.click()}
              className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-white shadow-xs dark:border-slate-900"
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <p className="font-semibold text-slate-900 dark:text-white">
              {s.profile.avatarPhoto}
            </p>
            <p>{isFr ? "JPG ou PNG · 2 Mo max" : "JPG or PNG · 2 MB max"}</p>
          </div>
        </div>
      </MindoraCard>

      {pendingEmailChange && (
        <MindoraCard className="border-indigo-300 bg-indigo-50/50 dark:border-indigo-800 dark:bg-indigo-950/30">
          <form onSubmit={handleVerifyEmailChange} className="space-y-3">
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {isFr
                ? `Vérification requise pour ${pendingEmailChange} — saisissez le code à 6 chiffres envoyé par e-mail :`
                : `Verify email change to ${pendingEmailChange} — enter the 6-digit code sent to that address:`}
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={emailOtpCode}
                onChange={(e) => setEmailOtpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="6-digit OTP"
                className="w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-sm font-bold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                type="submit"
                disabled={verifyingEmail || emailOtpCode.length !== 6}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                {verifyingEmail ? s.common.loading : isFr ? "Confirmer l'e-mail" : "Confirm Email"}
              </button>
            </div>
          </form>
        </MindoraCard>
      )}

      <MindoraCard>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.auth.fullName}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={nameHasHtmlError}
                className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm dark:bg-slate-950 dark:text-white ${
                  nameHasHtmlError
                    ? "border-rose-500 focus:border-rose-600"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              />
              {nameHasHtmlError && (
                <p role="alert" className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {s.profile.htmlInvalidError}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.auth.email}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Téléphone" : "Phone Number"}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+237 6XX XXX XXX"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Date de naissance" : "Date of Birth"}
              </label>
              <button
                type="button"
                onClick={() => setDatePickerTarget("dob")}
                className="mt-1.5 flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white dark:hover:bg-[#1E2433]"
              >
                <span className="font-mono tabular-nums">
                  {dateOfBirth || (isFr ? "Choisir une date..." : "Select date...")}
                </span>
                <Calendar className="h-4 w-4 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Biographie" : "Bio"}
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">{bio.length}/200</span>
            </div>
            <textarea
              rows={2}
              maxLength={200}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              aria-invalid={bioHasHtmlError}
              placeholder={
                isFr
                  ? "Votre objectif académique ou établissement..."
                  : "Share your exam target or academic focus..."
              }
              className={`mt-1.5 w-full rounded-xl border bg-white p-3 text-sm dark:bg-slate-950 dark:text-white ${
                bioHasHtmlError
                  ? "border-rose-500 focus:border-rose-600"
                  : "border-slate-300 dark:border-slate-700"
              }`}
            />
            {bioHasHtmlError && (
              <p role="alert" className="mt-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {s.profile.bioHtmlError}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <BottomSheetPicker
              label={isFr ? "Pays" : "Country"}
              sheetTitle={isFr ? "Choisir votre pays" : "Select Country"}
              value={country}
              options={catalog.countries.map((c) => ({
                value: c.name,
                label: isFr ? c.nameFr : c.name,
                subtitle: c.code,
              }))}
              searchable
              searchPlaceholder={isFr ? "Rechercher un pays..." : "Search country..."}
              icon={<Globe className="h-4 w-4" />}
              onSelect={setCountry}
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.profile.city}
              </label>
              <input
                type="text"
                list="cameroon-cities"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                aria-invalid={cityHasHtmlError}
                placeholder={isFr ? "Ex : Yaoundé, Douala..." : "e.g. Yaoundé, Douala..."}
                className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm dark:bg-slate-950 dark:text-white ${
                  cityHasHtmlError
                    ? "border-rose-500 focus:border-rose-600"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              />
              {cityHasHtmlError && (
                <p role="alert" className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {s.profile.htmlInvalidError}
                </p>
              )}
              <datalist id="cameroon-cities">
                {(catalog.cameroonCities || []).map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.profile.school}
              </label>
              <input
                type="text"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                aria-invalid={schoolHasHtmlError}
                placeholder={
                  isFr ? "Ex : Lycée Général Leclerc, UY1..." : "e.g. Lycée Leclerc, University of Buea..."
                }
                className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm dark:bg-slate-950 dark:text-white ${
                  schoolHasHtmlError
                    ? "border-rose-500 focus:border-rose-600"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              />
              {schoolHasHtmlError && (
                <p role="alert" className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {s.profile.htmlInvalidError}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.profile.fieldOfStudy}
              </label>
              <input
                type="text"
                value={fieldOfStudy}
                onChange={(e) => setFieldOfStudy(e.target.value)}
                aria-invalid={fieldHasHtmlError}
                placeholder={
                  isFr ? "Ex : Série C, Génie Logiciel, Médecine..." : "e.g. Pure Science, Computer Science..."
                }
                className={`mt-1.5 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm dark:bg-slate-950 dark:text-white ${
                  fieldHasHtmlError
                    ? "border-rose-500 focus:border-rose-600"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              />
              {fieldHasHtmlError && (
                <p role="alert" className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {s.profile.htmlInvalidError}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <BottomSheetPicker
              label={isFr ? "Système éducatif" : "Education System"}
              sheetTitle={isFr ? "Système éducatif" : "Education System"}
              value={educationSystem}
              options={catalog.educationSystems.map((sys) => ({
                value: sys.id,
                label: isFr ? sys.nameFr : sys.nameEn,
              }))}
              icon={<GraduationCap className="h-4 w-4" />}
              onSelect={(nextSys) => {
                setEducationSystem(nextSys);
                const first = catalog.educationLevels.find((l) => l.systemId === nextSys)?.name;
                if (first) setLevel(first);
              }}
            />
            <BottomSheetPicker
              label={isFr ? "Niveau / Classe" : "Level / Grade"}
              sheetTitle={isFr ? "Niveau / Classe" : "Level / Grade"}
              value={level}
              options={levelOptions.map((lvl) => ({
                value: lvl.name,
                label: isFr ? lvl.nameFr : lvl.name,
                subtitle: lvl.source,
              }))}
              searchable
              searchPlaceholder={isFr ? "Rechercher un niveau..." : "Search grade or level..."}
              onSelect={setLevel}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <BottomSheetPicker
              label={isFr ? "Spécialité" : "Specialty"}
              sheetTitle={isFr ? "Choisir une spécialité" : "Select Specialty"}
              value={specialty}
              options={catalog.specialties.map((sp) => {
                const lbl = isFr ? sp.nameFr : sp.nameEn;
                return { value: lbl, label: lbl };
              })}
              onSelect={setSpecialty}
            />
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {s.planner.examDate}
              </label>
              <button
                type="button"
                onClick={() => setDatePickerTarget("exam")}
                className="mt-1.5 flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white dark:hover:bg-[#1E2433]"
              >
                <span className="font-mono tabular-nums">
                  {targetExamDate || (isFr ? "Choisir une date..." : "Select exam date...")}
                </span>
                <Calendar className="h-4 w-4 shrink-0 text-indigo-600 dark:text-[#818CF8]" />
              </button>
            </div>
          </div>
          <DatePickerSheet
            open={datePickerTarget !== null}
            onClose={() => setDatePickerTarget(null)}
            title={
              datePickerTarget === "dob"
                ? isFr
                  ? "Date de naissance"
                  : "Date of Birth"
                : s.planner.examDate
            }
            value={datePickerTarget === "dob" ? dateOfBirth : targetExamDate}
            isFr={isFr}
            allowYearJump
            allowClear={datePickerTarget === "dob"}
            hideQuickChoices={datePickerTarget === "dob"}
            maxDate={datePickerTarget === "dob" ? new Date().toISOString().slice(0, 10) : undefined}
            onSelect={(iso) => {
              if (datePickerTarget === "dob") setDateOfBirth(iso);
              else setTargetExamDate(iso);
            }}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <BottomSheetPicker
              label={isFr ? "Langue préférée" : "Language"}
              sheetTitle={isFr ? "Langue préférée" : "Preferred Language"}
              value={language}
              options={[
                { value: AppLanguage.EN, label: "English" },
                { value: AppLanguage.FR, label: "Français" },
              ]}
              icon={<Languages className="h-4 w-4" />}
              onSelect={(val) => setLanguage(val as AppLanguage)}
            />
            <div className="min-w-0">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Style du Tuteur IA" : "AI Tutor Style"}
              </label>
              <AiStyleSelectorButton
                value={aiStyle}
                options={catalog.aiStyles}
                isFr={isFr}
                onSelect={setAiStyle}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-[#2D3748] dark:bg-[#1E2433]">
            <MindoraSwitch
              checked={publicProfile}
              onChange={setPublicProfile}
              label={s.profile.publicProfile}
              description={
                isFr
                  ? "Afficher votre activité, badges et groupes aux autres élèves (e-mail et téléphone restent privés)."
                  : "Share your activity, badges, and groups with classmates (email & phone always remain private)."
              }
            />
          </div>

          {/* Subjects & Custom Subjects */}
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Matières actives & personnalisées" : "Subjects & Custom Subjects"}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
                placeholder={
                  isFr
                    ? "Rechercher ou ajouter une matière..."
                    : "Filter or add custom subject..."
                }
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              {subjectSearch.trim().length >= 2 && !exactMatch && (
                <button
                  type="button"
                  onClick={handleAddSubject}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{isFr ? "Ajouter" : "Add"}</span>
                </button>
              )}
            </div>
            <div className="grid max-h-48 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredSubjects.map((subj) => {
                const selected = subjects.includes(subj);
                const customObj = catalog.customSubjects.find(
                  (cs) => cs.name.toLowerCase() === subj.toLowerCase()
                );
                return (
                  <div
                    key={subj}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium ${
                      selected
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSubject(subj)}
                      className="flex flex-1 items-center gap-2 text-left"
                    >
                      <span className="truncate">{subj}</span>
                      {customObj && (
                        <span className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-400">
                          {isFr ? "Perso" : "Custom"}
                        </span>
                      )}
                    </button>
                    <div className="flex items-center gap-1.5">
                      {selected && <Check className="h-3.5 w-3.5" />}
                      {customObj && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDeleteCustom({ id: customObj.id, name: customObj.name })
                          }
                          aria-label={isFr ? `Supprimer ${customObj.name}` : `Delete ${customObj.name}`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={goBack}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || bioHasHtmlError}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{s.common.save}</span>
            </button>
          </div>
        </form>
      </MindoraCard>

      <ConfirmActionModal
        open={Boolean(confirmDeleteCustom)}
        onClose={() => setConfirmDeleteCustom(null)}
        onConfirm={() => {
          if (confirmDeleteCustom) {
            deleteCustomSubject(confirmDeleteCustom.id);
            setSubjects((prev) => prev.filter((x) => x !== confirmDeleteCustom.name));
          }
          setConfirmDeleteCustom(null);
        }}
        title={isFr ? "Supprimer cette matière personnalisée ?" : "Delete custom subject?"}
        description={
          confirmDeleteCustom
            ? isFr
              ? `La matière « ${confirmDeleteCustom.name} » sera retirée de votre profil et de vos matières personnalisées.`
              : `Subject "${confirmDeleteCustom.name}" will be removed from your profile and custom subjects.`
            : ""
        }
        confirmLabel={s.common.delete}
        cancelLabel={s.common.cancel}
      />
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    setLanguage,
    setTheme,
    updateProfile,
    exportAccountData,
    logout,
    refreshSupportPublic,
    registerNotificationDevice,
    updateNotificationPrefs,
    localReminderMode,
    triggerStudyReminderTest,
    totalDueFlashcards,
    todaySessions,
    hasAiConsent,
    ensureAiConsent,
    revokeAiConsent,
    fetchBlockedUsers,
    unblockUser,
    fetchActiveSessions,
    revokeSession,
    revokeAllOtherSessions,
    changePassword,
    checkForUpdates,
    refreshOfflinePapersIndex,
    currentPath,
    storageQuotaWarning,
    dismissStorageQuotaWarning,
    showToast,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const dailyReminderEnabled = state.notificationPrefs.dailyStudyReminderEnabled !== false;
  const dailyReminderTime = normalizeReminderTime(state.notificationPrefs.dailyStudyReminderTime);
  const pendingMistakesCount = state.mistakes.filter((m) => m.status === "pending").length;
  const reminderCopy = buildStudyReminderCopy({
    dueFlashcards: totalDueFlashcards,
    pendingMistakes: pendingMistakesCount,
    todaySessions: todaySessions.length,
    isFr,
  });
  const [soundEnabled, setSoundState] = useState<boolean>(() => getSoundEnabled());
  const [exporting, setExporting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<{ title: string; body: string } | null>(null);
  const [crashLogs, setCrashLogs] = useState<LocalCrashEntry[]>([]);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [blockedSheetOpen, setBlockedSheetOpen] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState<PeerProfileSummary[]>([]);
  const [loadingBlocked, setLoadingBlocked] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [sessionsList, setSessionsList] = useState<UserSessionSummary[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [confirmRevokeTarget, setConfirmRevokeTarget] = useState<
    { kind: "single"; session: UserSessionSummary } | { kind: "all_others" } | null
  >(null);
  const [revokingBusy, setRevokingBusy] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState("");
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [confirmPasswordInput, setConfirmPasswordInput] = useState("");
  const [revokeOthersOnPassChange, setRevokeOthersOnPassChange] = useState(true);
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordErr, setPasswordErr] = useState<string | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updateResult, setUpdateResult] = useState<{
    latestVersion: string;
    updateAvailable: boolean;
    releaseNotes: string[];
    downloadUrl: string;
    checkedAt: string;
  } | null>(null);
  const [storageStats, setStorageStats] = useState<LocalStorageBreakdown | null>(null);
  const [loadingStorage, setLoadingStorage] = useState<boolean>(true);
  const [confirmPurgeOpen, setConfirmPurgeOpen] = useState<boolean>(false);
  const [purgingCache, setPurgingCache] = useState<boolean>(false);
  const [notifPermState, setNotifPermState] = useState<string>("prompt");
  const [notifGuideOpen, setNotifGuideOpen] = useState(false);
  const osNotifGuide = getOsNotificationSettingsGuide(isFr);
  const storageSectionRef = useRef<HTMLDivElement | null>(null);

  const reloadStorageStats = useCallback(async () => {
    setLoadingStorage(true);
    try {
      const stats = await computeLocalStorageStats();
      setStorageStats(stats);
    } catch {
      // Ignore measurement errors
    } finally {
      setLoadingStorage(false);
    }
  }, []);

  useEffect(() => {
    getLocalCrashLogs().then(setCrashLogs).catch(() => {});
    getNotificationPermissionState().then(setNotifPermState).catch(() => {});
    reloadStorageStats();
  }, [reloadStorageStats]);

  useEffect(() => {
    if (currentPath.includes("section=storage")) {
      setTimeout(() => {
        storageSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 160);
    }
  }, [currentPath]);

  useEffect(() => {
    if (!state.aboutMetadata) {
      refreshSupportPublic();
    }
  }, [refreshSupportPublic, state.aboutMetadata]);

  const handleOpenBlockedSheet = async () => {
    setBlockedSheetOpen(true);
    setLoadingBlocked(true);
    const list = await fetchBlockedUsers();
    setBlockedUsers(list);
    setLoadingBlocked(false);
  };

  const handleOpenSessionsSheet = async () => {
    setSessionsOpen(true);
    setLoadingSessions(true);
    const list = await fetchActiveSessions();
    setSessionsList(list);
    setLoadingSessions(false);
  };

  const handleConfirmRevokeSession = async () => {
    if (!confirmRevokeTarget || revokingBusy) return;
    setRevokingBusy(true);
    if (confirmRevokeTarget.kind === "single") {
      const res = await revokeSession(confirmRevokeTarget.session.id);
      if (res.ok && !res.revokedCurrent) {
        const refreshed = await fetchActiveSessions();
        setSessionsList(refreshed);
      }
    } else {
      const res = await revokeAllOtherSessions(false);
      if (res.ok) {
        const refreshed = await fetchActiveSessions();
        setSessionsList(refreshed);
      }
    }
    setRevokingBusy(false);
    setConfirmRevokeTarget(null);
  };

  const handleSubmitPasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordBusy) return;
    setPasswordErr(null);
    const policyErr = getPasswordPolicyError(newPasswordInput, state.language);
    if (policyErr) {
      setPasswordErr(policyErr);
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setPasswordErr(
        isFr ? "Les nouveaux mots de passe ne correspondent pas." : "New passwords do not match."
      );
      return;
    }
    setPasswordBusy(true);
    const res = await changePassword(
      currentPasswordInput,
      newPasswordInput,
      revokeOthersOnPassChange
    );
    setPasswordBusy(false);
    if (res.ok) {
      setPasswordOpen(false);
      setCurrentPasswordInput("");
      setNewPasswordInput("");
      setConfirmPasswordInput("");
      setPasswordErr(null);
    } else if (res.error) {
      setPasswordErr(res.error);
    }
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    await exportAccountData();
    setExporting(false);
  };

  const about = state.aboutMetadata;
  const blockedCount = (state.user.blockedUserIds || []).length;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={s.profile.settings}
        subtitle={
          isFr
            ? "Où suis-je ? Paramètres généraux · Que faire ? Gérer thème, langue, notifications, confidentialité et compte."
            : "Where am I? Settings · What can I do? Customize theme, language, reminders, privacy, and account data."
        }
        onBack={goBack}
      />

      {/* 1. Apparence & IA */}
      <MindoraCard className="space-y-4">
        <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
          {s.settings.groupAppearance}
        </h2>

        <div className="grid grid-cols-3 gap-2">
          {[
            { val: AppTheme.SYSTEM, label: isFr ? "Système" : "System", icon: Monitor },
            { val: AppTheme.LIGHT, label: isFr ? "Clair" : "Light", icon: Sun },
            { val: AppTheme.DARK, label: isFr ? "Sombre" : "Dark", icon: Moon },
          ].map((item) => {
            const Icon = item.icon;
            const active = state.theme === item.val;
            return (
              <button
                key={item.val}
                type="button"
                onClick={() => setTheme(item.val)}
                className={`btn-interactive flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-xs font-semibold ${
                  active
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-[#1E2433] dark:text-[#818CF8]"
                    : "border-slate-200 text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { val: AppLanguage.EN, label: "English" },
            { val: AppLanguage.FR, label: "Français" },
          ].map((item) => (
            <button
              key={item.val}
              type="button"
              onClick={() => setLanguage(item.val)}
              className={`btn-interactive min-h-[44px] rounded-xl border py-2.5 text-xs font-semibold ${
                state.language === item.val
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-[#1E2433] dark:text-[#818CF8]"
                  : "border-slate-200 text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="min-w-0">
          <label className="block text-xs font-semibold text-slate-600 dark:text-[#94A3B8]">
            {isFr ? "Style du Tuteur IA" : "AI Tutor Style"}
          </label>
          <AiStyleSelectorButton
            value={state.user.aiStyle}
            options={state.settings.aiStyles}
            isFr={isFr}
            onSelect={(nextStyle) => updateProfile({ aiStyle: nextStyle })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3.5 dark:border-[#2D3748]">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {isFr ? "Consentement IA (Google Gemini)" : "AI Data Consent (Google Gemini)"}
              </p>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                {hasAiConsent
                  ? isFr
                    ? "Autorisé · Questions & extraits de cours uniquement"
                    : "Granted · Study prompts & excerpts only"
                  : isFr
                    ? "Non autorisé · Confirmation avant le prochain envoi"
                    : "Not granted · Will ask before first AI request"}
              </p>
            </div>
          </div>
          {hasAiConsent ? (
            <button
              type="button"
              onClick={() => revokeAiConsent()}
              className="btn-interactive min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-rose-300 hover:text-rose-600 dark:border-[#2D3748] dark:text-[#E2E8F0]"
            >
              {isFr ? "Révoquer" : "Revoke"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => ensureAiConsent()}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {isFr ? "Vérifier" : "Review"}
            </button>
          )}
        </div>
      </MindoraCard>

      {/* 2. Notifications */}
      <MindoraCard className="overflow-hidden p-0 sm:p-0">
        <div className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {s.settings.groupNotifications}
          </h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-[#2D3748]">
          <div className="px-4 py-3 sm:px-5">
            <MindoraSwitch
              checked={soundEnabled}
              onChange={(next) => {
                setSoundState(next);
                setSoundEnabled(next);
                if (next) playSuccessSound();
              }}
              label={s.settings.soundEffects}
            />
          </div>

          <div className="space-y-3 px-4 py-3.5 sm:px-5">
            <MindoraSwitch
              checked={dailyReminderEnabled}
              onChange={(next) =>
                updateNotificationPrefs({
                  ...state.notificationPrefs,
                  dailyStudyReminderEnabled: next,
                  dailyStudyReminderTime: dailyReminderTime,
                })
              }
              label={isFr ? "Rappel quotidien de révision" : "Daily Study Reminder"}
              description={
                dailyReminderEnabled
                  ? isFr
                    ? `Planifié à ${dailyReminderTime} · ${localReminderMode === "native" ? (getNativePlatform() === "ios" ? "Notification locale iOS" : "Notification locale Android") : "Alerte interne MINDORA"}`
                    : `Scheduled at ${dailyReminderTime} · ${localReminderMode === "native" ? (getNativePlatform() === "ios" ? "Native iOS notification" : "Native Android notification") : "In-app fallback alert"}`
                  : isFr
                    ? "Désactivé — activez pour recevoir un rappel quotidien hors-ligne"
                    : "Disabled — enable for daily offline review reminders"
              }
            />

            {dailyReminderEnabled && (
              <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
                <p className="text-xs leading-relaxed text-slate-600 dark:text-[#CBD5E1]">
                  {reminderCopy.body}
                </p>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <BottomSheetPicker
                      label={isFr ? "Heure du rappel" : "Reminder Time"}
                      sheetTitle={isFr ? "Choisir l'heure du rappel" : "Select Reminder Time"}
                      value={dailyReminderTime}
                      options={REMINDER_TIME_OPTIONS.map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                        subtitle: isFr ? opt.subtitleFr : opt.subtitleEn,
                      }))}
                      icon={<Clock className="h-4 w-4" />}
                      onSelect={(nextTime) =>
                        updateNotificationPrefs({
                          ...state.notificationPrefs,
                          dailyStudyReminderEnabled: true,
                          dailyStudyReminderTime: nextTime,
                        })
                      }
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerStudyReminderTest()}
                    className="btn-interactive inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-[#131824] dark:text-[#818CF8]"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    <span>{isFr ? "Tester le rappel" : "Test Reminder"}</span>
                  </button>
                </div>
              </div>
            )}
            {notifPermState === "denied" && (
              <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-amber-300 bg-amber-50/80 p-3 sm:flex-row sm:items-center dark:border-amber-800 dark:bg-amber-950/35">
                <div className="flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                  <div>
                    <p className="font-bold">
                      {isFr ? "Notifications bloquées" : "Notifications blocked"}
                    </p>
                    <p className="mt-0.5 text-amber-900 dark:text-amber-200">
                      {osNotifGuide.summary}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifGuideOpen(true)}
                  className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-500 dark:text-[#0A0E1A]"
                >
                  {osNotifGuide.buttonLabel}
                </button>
              </div>
            )}

            <ResponsiveModal
              open={notifGuideOpen}
              onClose={() => setNotifGuideOpen(false)}
              title={osNotifGuide.title}
              subtitle={osNotifGuide.summary}
            >
              <div className="space-y-4">
                <ol className="space-y-2.5 text-sm text-slate-700 dark:text-[#E2E8F0]">
                  {osNotifGuide.steps.map((step, idx) => (
                    <li
                      key={step}
                      className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 font-mono text-xs font-bold text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]">
                        {idx + 1}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setNotifGuideOpen(false)}
                    className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                  >
                    {isFr ? "J'ai compris" : "Got it"}
                  </button>
                </div>
              </div>
            </ResponsiveModal>
          </div>

          <div className="px-4 py-3.5 sm:px-5">
            <MindoraSwitch
              checked={
                state.notificationPrefs.sessionRemindersEnabled !== false &&
                state.notificationPrefs.studyReminders !== false
              }
              onChange={(next) =>
                updateNotificationPrefs({
                  ...state.notificationPrefs,
                  studyReminders: next ? true : state.notificationPrefs.studyReminders,
                  sessionRemindersEnabled: next,
                })
              }
              label={
                isFr
                  ? "Rappels des séances du Planner"
                  : "Planner Session Reminders"
              }
              description={
                isFr
                  ? "Notification locale à l'heure exacte de chaque séance planifiée (7 prochains jours)"
                  : "Local notification at the exact start time of each scheduled session (next 7 days)"
              }
            />
          </div>

          <button
            type="button"
            onClick={() => registerNotificationDevice()}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                <Bell className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {isFr ? "Activer les rappels d'étude (Push)" : "Enable Study Reminders (Push)"}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Répétition espacée & séances planifiées" : "Spaced repetition & scheduled sessions"}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
          <button
            type="button"
            onClick={() => navigate("/notifications")}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                <Bell className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {s.settings.manageNotifications}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr ? "Consulter votre centre d'alertes" : "View alert center and unread messages"}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        </div>
      </MindoraCard>

      {/* 3. Confidentialité & Sécurité */}
      <MindoraCard className="overflow-hidden p-0 sm:p-0">
        <div className="flex items-center gap-2 px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
          <Lock className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {s.settings.groupPrivacy}
          </h2>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-[#2D3748]">
          <div className="px-4 py-3 sm:px-5">
            <MindoraSwitch
              checked={state.user.publicProfile !== false}
              onChange={(next) => updateProfile({ publicProfile: next })}
              label={s.profile.publicProfileToggle}
              description={
                isFr
                  ? "Votre e-mail et votre numéro restent strictement privés."
                  : "Your email and phone always remain strictly private."
              }
            />
          </div>

          <button
            type="button"
            onClick={handleOpenSessionsSheet}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                <Smartphone className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {isFr ? "Sessions actives" : "Active Sessions"}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr
                    ? "Consulter vos appareils connectés et révoquer l'accès à distance."
                    : "Inspect signed-in devices and revoke remote sessions."}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => {
              setPasswordErr(null);
              setPasswordOpen(true);
            }}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                <KeyRound className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {isFr ? "Changer le mot de passe" : "Change Password"}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                  {isFr
                    ? "Mettre à jour votre mot de passe avec contrôle de robustesse."
                    : "Update your password with real-time strength validation."}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={handleOpenBlockedSheet}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                <Ban className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {isFr ? "Utilisateurs bloqués" : "Blocked Users"}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                  {blockedCount === 0
                    ? isFr
                      ? "Aucun compte bloqué"
                      : "No blocked users"
                    : isFr
                      ? `${blockedCount} compte(s) masqué(s)`
                      : `${blockedCount} hidden user(s)`}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 disabled:opacity-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]">
                {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {s.profile.exportData}
                </span>
                <span className="block truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                  {s.profile.exportDataDesc}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        </div>
      </MindoraCard>

      {/* 4. Compte */}
      <MindoraCard className="overflow-hidden p-0 sm:p-0">
        <div className="px-4 pt-4 pb-2 sm:px-5 sm:pt-5">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {s.settings.groupAccount}
          </h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-[#2D3748]">
          <button
            type="button"
            onClick={() => navigate("/profile/edit")}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                <Settings className="h-4 w-4" />
              </span>
              <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {s.profile.editProfile}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
          <button
            type="button"
            onClick={() => navigate("/support")}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                <HelpCircle className="h-4 w-4" />
              </span>
              <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {s.profile.support}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
          <button
            type="button"
            onClick={() => navigate("/profile/feedback")}
            className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
          >
            <span className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]">
                <MessageSquare className="h-4 w-4" />
              </span>
              <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {s.profile.feedback}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
          {isAdminRole(state.user.role) && (
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 sm:px-5 dark:hover:bg-[#1E2433]/60"
            >
              <span className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                  <Shield className="h-4 w-4" />
                </span>
                <span className="truncate text-sm font-semibold text-indigo-600 dark:text-[#818CF8]">
                  {isFr ? "Console d'administration" : "Admin Console"}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          )}
        </div>
        <div className="grid gap-2 border-t border-slate-100 p-4 sm:grid-cols-2 sm:px-5 dark:border-[#2D3748]">
          <button
            type="button"
            onClick={() => logout()}
            className="btn-interactive inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
          >
            <LogOut className="h-4 w-4" />
            <span>{s.profile.signOut}</span>
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="btn-interactive inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-slate-900 px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-950/50 dark:bg-[#0A0E1A]"
          >
            <Trash2 className="h-4 w-4" />
            <span>{s.profile.deleteAccount}</span>
          </button>
        </div>
      </MindoraCard>

      {/* 5. À propos & Légal */}
      <MindoraCard className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {s.settings.groupAbout}
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-[#94A3B8]">
            v{about?.version || "1.0.0"}
          </span>
        </div>

        <button
          type="button"
          onClick={() => navigate("/about")}
          className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
        >
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
            <span>{s.profile.about}</span>
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => navigate("/support")}
          className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
        >
          <span className="flex items-center gap-2">
            <Heart className="h-4 w-4 text-rose-500" />
            <span>{isFr ? "Soutenir MINDORA (optionnel)" : "Support MINDORA (optional)"}</span>
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {isFr ? "Version installée & mises à jour" : "App Version & Updates"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
              {updateResult
                ? updateResult.updateAvailable
                  ? isFr
                    ? `Nouvelle version v${updateResult.latestVersion} disponible`
                    : `New version v${updateResult.latestVersion} available`
                  : isFr
                    ? `À jour (v${updateResult.latestVersion})`
                    : `Up to date (v${updateResult.latestVersion})`
                : isFr
                  ? "Vérifier si une mise à jour MINDORA est disponible"
                  : "Check whether a newer MINDORA release is available"}
            </p>
          </div>
          <button
            type="button"
            disabled={checkingUpdates}
            onClick={async () => {
              setCheckingUpdates(true);
              const res = await checkForUpdates(about?.version || "1.0.0");
              setCheckingUpdates(false);
              if (res) {
                setUpdateResult({
                  latestVersion: res.latestVersion,
                  updateAvailable: res.updateAvailable,
                  releaseNotes: isFr ? res.releaseNotesFr : res.releaseNotesEn,
                  downloadUrl: res.downloadUrl,
                  checkedAt: res.checkedAt,
                });
              }
            }}
            className="btn-interactive inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50 dark:border-indigo-900/60 dark:bg-[#131824] dark:text-[#818CF8]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdates ? "animate-spin" : ""}`} />
            <span>{isFr ? "Vérifier les mises à jour" : "Check for Updates"}</span>
          </button>
        </div>

        {updateResult && updateResult.releaseNotes.length > 0 && (
          <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/20">
            <ul className="list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-300">
              {updateResult.releaseNotes.slice(0, 3).map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
            {updateResult.updateAvailable && updateResult.downloadUrl && (
              <a
                href={updateResult.downloadUrl}
                download
                className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{isFr ? "Télécharger la mise à jour" : "Download Update"}</span>
              </a>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => navigate("/privacy")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-[#818CF8]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{s.settings.legalPrivacy}</span>
            <ExternalLink className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() =>
              setLegalModal({
                title: s.settings.legalPrivacy,
                body:
                  (isFr ? about?.legal.privacyPolicyFr : about?.legal.privacyPolicyEn) ||
                  siteStrings(state.language).legal.privacySections
                    .map((sec) => `${sec.heading}: ${sec.body}`)
                    .join("\n\n"),
              })
            }
            className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0]"
          >
            {isFr ? "Résumé confidentialité" : "Privacy Summary"}
          </button>
          <button
            type="button"
            onClick={() =>
              setLegalModal({
                title: s.settings.legalTerms,
                body:
                  (isFr ? about?.legal.termsOfServiceFr : about?.legal.termsOfServiceEn) ||
                  siteStrings(state.language).legal.termsSections
                    .map((sec) => `${sec.heading}: ${sec.body}`)
                    .join("\n\n"),
              })
            }
            className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0]"
          >
            {s.settings.legalTerms}
          </button>
          <button
            type="button"
            onClick={() =>
              setLegalModal({
                title: s.settings.legalCookies,
                body:
                  (isFr ? about?.legal.cookiesNoticeFr : about?.legal.cookiesNoticeEn) ||
                  siteStrings(state.language).legal.cookiesSections
                    .map((sec) => `${sec.heading}: ${sec.body}`)
                    .join("\n\n"),
              })
            }
            className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0]"
          >
            {s.settings.legalCookies}
          </button>
        </div>
      </MindoraCard>

      {/* 5b. Stockage local & Cache hors-ligne (Lot 3) */}
      <div id="settings-storage" ref={storageSectionRef}>
        <MindoraCard className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isFr ? "Stockage local & Cache hors-ligne" : "Local Storage & Offline Cache"}
              </h2>
            </div>
            <button
              type="button"
              disabled={loadingStorage}
              onClick={reloadStorageStats}
              aria-label={isFr ? "Actualiser le stockage" : "Refresh storage"}
              className="btn-interactive inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingStorage ? "animate-spin" : ""}`} />
              <span>{isFr ? "Actualiser" : "Refresh"}</span>
            </button>
          </div>

          <p className="text-xs leading-relaxed text-slate-500 dark:text-[#94A3B8]">
            {isFr
              ? "Consultez l'espace utilisé sur cet appareil par vos PDF hors-ligne, flashcards, journaux et préférences. Vider le cache libère de la place sans vous déconnecter ni effacer vos créations."
              : "Inspect space used on this device by offline PDFs, flashcards, logs, and preferences. Clearing the cache frees space without signing you out or removing your content."}
          </p>

          {storageQuotaWarning && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>
                {isFr
                  ? "Alerte quota détectée : libérez de l'espace cache pour éviter tout blocage d'enregistrement."
                  : "Storage quota warning active: clear cache space to avoid save failures."}
              </span>
            </div>
          )}

          {storageStats ? (
            <>
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
                    {isFr ? "Espace utilisé" : "Used Space"}:{" "}
                    <span className="font-mono font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
                      {formatStorageBytes(storageStats.totalUsedBytes, isFr)}
                    </span>
                  </span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-[#94A3B8]">
                    {storageStats.availableBytes !== null
                      ? `${isFr ? "Disponible" : "Available"}: ${formatStorageBytes(storageStats.availableBytes, isFr)}`
                      : ""}
                    {storageStats.quotaBytes
                      ? ` / ${formatStorageBytes(storageStats.quotaBytes, isFr)}`
                      : ""}
                  </span>
                </div>
                <ProgressBar
                  value={
                    storageStats.quotaBytes && storageStats.quotaBytes > 0
                      ? Math.min(
                          100,
                          Math.max(
                            storageStats.totalUsedBytes > 0 ? 2 : 0,
                            Math.round((storageStats.totalUsedBytes / storageStats.quotaBytes) * 100)
                          )
                        )
                      : 0
                  }
                />
                <div className="grid gap-2 pt-2 text-xs sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 dark:bg-[#131824]">
                    <span className="text-slate-600 dark:text-[#CBD5E1]">
                      {isFr
                        ? `Cache PDF (${storageStats.pdfFileCount} fichier${storageStats.pdfFileCount > 1 ? "s" : ""})`
                        : `PDF Cache (${storageStats.pdfFileCount} file${storageStats.pdfFileCount === 1 ? "" : "s"})`}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatStorageBytes(storageStats.pdfCacheBytes, isFr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 dark:bg-[#131824]">
                    <span className="text-slate-600 dark:text-[#CBD5E1]">
                      {isFr ? "Flashcards & Hors-ligne" : "Flashcards & Offline"}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatStorageBytes(storageStats.flashcardsAndOfflineBytes, isFr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 dark:bg-[#131824]">
                    <span className="text-slate-600 dark:text-[#CBD5E1]">
                      {isFr ? "Journaux d'erreurs" : "Crash Logs"}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatStorageBytes(storageStats.crashLogsBytes, isFr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 dark:bg-[#131824]">
                    <span className="text-slate-600 dark:text-[#CBD5E1]">
                      {isFr ? "Favoris & Préférences" : "Favorites & Preferences"}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {formatStorageBytes(
                        storageStats.favoritesBytes + storageStats.preferencesBytes,
                        isFr
                      )}
                    </span>
                  </div>
                </div>
                <p className="pt-1 text-[11px] text-slate-500 dark:text-[#94A3B8]">
                  {isFr
                    ? `Données protégées (compte, session, progression) : ${formatStorageBytes(storageStats.protectedAccountBytes, true)} · Cache purgeable : ${formatStorageBytes(storageStats.purgeableBytes, true)}`
                    : `Protected account/session data: ${formatStorageBytes(storageStats.protectedAccountBytes, false)} · Purgeable cache: ${formatStorageBytes(storageStats.purgeableBytes, false)}`}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  {isFr
                    ? "Vos favoris, flashcards créées et session restent intactes."
                    : "Your favorites, created flashcards, and session remain untouched."}
                </span>
                <button
                  type="button"
                  disabled={purgingCache}
                  onClick={() => setConfirmPurgeOpen(true)}
                  className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{isFr ? "Vider le cache" : "Clear Cache"}</span>
                </button>
              </div>
            </>
          ) : (
            <div className="py-3 text-xs text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Calcul de l'espace local..." : "Measuring local storage..."}
            </div>
          )}
        </MindoraCard>
      </div>

      {/* 6. Diagnostics & Journaux d'erreurs */}
      <MindoraCard className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bug className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {isFr ? "Diagnostics & Journaux d'erreurs" : "Diagnostics & Error Logs"}
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-[#94A3B8]">
            {crashLogs.length}
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-[#94A3B8]">
          {isFr
            ? "Les erreurs JS et crashs natifs Android/iOS sont enregistrés localement ici pour diagnostic hors-ligne."
            : "Local JS errors and native Android/iOS crash traces are saved here for offline troubleshooting."}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDiagnosticsOpen((v) => !v)}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>
              {diagnosticsOpen
                ? isFr
                  ? "Masquer les journaux"
                  : "Hide Logs"
                : isFr
                  ? "Voir la dernière erreur"
                  : "View Latest Logs"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              const report = formatCrashLogsReport(crashLogs);
              navigator.clipboard
                ?.writeText(report)
                .then(() =>
                  showToast(
                    isFr ? "Rapport de diagnostic copié !" : "Diagnostic report copied!",
                    "success"
                  )
                )
                .catch(() =>
                  showToast(
                    isFr ? "Copie impossible dans ce WebView." : "Clipboard unavailable.",
                    "info"
                  )
                );
            }}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
          >
            <span>{isFr ? "Copier le rapport" : "Copy Report"}</span>
          </button>
          {crashLogs.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                await clearLocalCrashLogs();
                setCrashLogs([]);
                showToast(
                  isFr ? "Journaux effacés." : "Diagnostic logs cleared.",
                  "info"
                );
              }}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isFr ? "Effacer" : "Clear"}</span>
            </button>
          )}
        </div>

        {diagnosticsOpen && (
          <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
            {crashLogs.length === 0 ? (
              <p className="py-2 text-xs text-slate-500 dark:text-[#94A3B8]">
                {isFr
                  ? "Aucune erreur capturée sur cet appareil."
                  : "No crashes or errors captured on this device."}
              </p>
            ) : (
              crashLogs.map((entry) => (
                <div
                  key={entry.id}
                  className="space-y-1 rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] dark:border-[#2D3748] dark:bg-[#131824]"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      {entry.source}
                    </span>
                    <span className="tabular-nums">{entry.timestamp}</span>
                  </div>
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {entry.message}
                  </p>
                  {entry.stack && (
                    <pre className="max-h-28 overflow-x-auto whitespace-pre-wrap break-all rounded bg-slate-100 p-2 font-mono text-[10px] text-slate-600 dark:bg-[#0A0E1A] dark:text-[#CBD5E1]">
                      {entry.stack}
                    </pre>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </MindoraCard>

      <ResponsiveModal
        open={blockedSheetOpen}
        onClose={() => setBlockedSheetOpen(false)}
        title={isFr ? "Utilisateurs bloqués" : "Blocked Users"}
        subtitle={
          isFr
            ? "Débloquez un compte pour réafficher ses messages et profil."
            : "Unblock a user to restore their messages and profile visibility."
        }
        closeLabel={s.common.close}
        maxWidthClass="max-w-md"
      >
        {loadingBlocked ? (
          <CardListSkeleton cards={2} />
        ) : blockedUsers.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
            {isFr
              ? "Vous n'avez bloqué aucun utilisateur."
              : "You haven't blocked any users."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 dark:divide-[#2D3748] dark:border-[#2D3748]">
            {blockedUsers.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between gap-3 bg-white px-4 py-3 dark:bg-[#131824]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {u.name}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                    {u.level} · {u.educationSystem}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await unblockUser(u.id);
                    if (ok) {
                      setBlockedUsers((prev) => prev.filter((item) => item.id !== u.id));
                    }
                  }}
                  className="btn-interactive min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-[#2D3748] dark:text-[#818CF8]"
                >
                  {isFr ? "Débloquer" : "Unblock"}
                </button>
              </div>
            ))}
          </div>
        )}
      </ResponsiveModal>

      <ResponsiveModal
        open={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={legalModal?.title || ""}
        closeLabel={s.common.close}
        maxWidthClass="max-w-lg"
      >
        {legalModal && (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
            {legalModal.body}
          </p>
        )}
      </ResponsiveModal>

      <ResponsiveModal
        open={sessionsOpen}
        onClose={() => setSessionsOpen(false)}
        title={isFr ? "Sessions actives" : "Active Sessions"}
        subtitle={
          isFr
            ? "Chaque connexion active sur téléphone, navigateur ou tablette est listée ici."
            : "Inspect all active sessions across phones, browsers, and tablets."
        }
        closeLabel={s.common.close}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          {loadingSessions ? (
            <CardListSkeleton cards={3} />
          ) : sessionsList.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Aucune session active trouvée." : "No active sessions found."}
            </p>
          ) : (
            <>
              <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100 dark:divide-[#2D3748] dark:border-[#2D3748]">
                {sessionsList.map((sess) => {
                  const isPhone = /android|iphone|ipad|ios/i.test(sess.deviceLabel);
                  return (
                    <div
                      key={sess.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 dark:bg-[#131824]"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]">
                          {isPhone ? (
                            <Smartphone className="h-4 w-4" />
                          ) : (
                            <Monitor className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {sess.deviceLabel}
                            </p>
                            {sess.isCurrent && (
                              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                {isFr ? "Cet appareil" : "This device"}
                              </span>
                            )}
                          </div>
                          <p className="truncate font-mono text-[11px] text-slate-500 dark:text-[#94A3B8]">
                            IP : {sess.ip || "—"}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">
                            {isFr ? "Dernière activité :" : "Last active:"}{" "}
                            {new Date(sess.lastActiveAt).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setConfirmRevokeTarget({ kind: "single", session: sess })}
                        className="btn-interactive min-h-[44px] shrink-0 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/30"
                      >
                        {sess.isCurrent
                          ? isFr
                            ? "Déconnecter"
                            : "Sign out"
                          : isFr
                            ? "Révoquer"
                            : "Revoke"}
                      </button>
                    </div>
                  );
                })}
              </div>

              {sessionsList.some((sess) => !sess.isCurrent) && (
                <button
                  type="button"
                  onClick={() => setConfirmRevokeTarget({ kind: "all_others" })}
                  className="btn-interactive inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                  <span>
                    {isFr
                      ? "Déconnecter tous les autres appareils"
                      : "Revoke all other sessions"}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </ResponsiveModal>

      <ResponsiveModal
        open={passwordOpen}
        onClose={() => setPasswordOpen(false)}
        title={isFr ? "Changer le mot de passe" : "Change Password"}
        subtitle={
          isFr
            ? "Utilisez au moins 8 caractères avec majuscule, minuscule et chiffre."
            : "Use at least 8 characters with uppercase, lowercase, and a digit."
        }
        closeLabel={s.common.close}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmitPasswordChange} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {isFr ? "Mot de passe actuel" : "Current password"}
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPasswordInput}
              onChange={(e) => setCurrentPasswordInput(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {isFr ? "Nouveau mot de passe" : "New password"}
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPasswordInput}
              onChange={(e) => setNewPasswordInput(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
            <PasswordStrengthMeter password={newPasswordInput} isFr={isFr} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
              {isFr ? "Confirmer le nouveau mot de passe" : "Confirm new password"}
            </label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPasswordInput}
              onChange={(e) => setConfirmPasswordInput(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <MindoraSwitch
            checked={revokeOthersOnPassChange}
            onChange={setRevokeOthersOnPassChange}
            label={isFr ? "Déconnecter les autres appareils" : "Sign out other devices"}
            description={
              isFr
                ? "Révoque automatiquement toutes vos autres sessions actives."
                : "Automatically revokes all your other active sessions."
            }
          />

          {passwordErr && (
            <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {passwordErr}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setPasswordOpen(false)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={passwordBusy}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {passwordBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isFr ? "Mettre à jour" : "Update Password"}</span>
            </button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmActionModal
        open={Boolean(confirmRevokeTarget)}
        onClose={() => setConfirmRevokeTarget(null)}
        onConfirm={handleConfirmRevokeSession}
        busy={revokingBusy}
        destructive
        title={
          confirmRevokeTarget?.kind === "all_others"
            ? isFr
              ? "Déconnecter tous les autres appareils"
              : "Revoke All Other Sessions"
            : isFr
              ? "Révoquer cette session"
              : "Revoke Session"
        }
        description={
          confirmRevokeTarget?.kind === "all_others"
            ? isFr
              ? "Tous vos autres navigateurs et appareils devront se reconnecter."
              : "All other signed-in browsers and devices will need to log in again."
            : confirmRevokeTarget?.kind === "single"
              ? confirmRevokeTarget.session.isCurrent
                ? isFr
                  ? "Vous serez immédiatement déconnecté de cet appareil."
                  : "You will be signed out of this current device immediately."
                : isFr
                  ? `Révoquer l'accès de « ${confirmRevokeTarget.session.deviceLabel} » (${confirmRevokeTarget.session.ip}) ?`
                  : `Revoke access for "${confirmRevokeTarget.session.deviceLabel}" (${confirmRevokeTarget.session.ip})?`
              : ""
        }
        confirmLabel={isFr ? "Révoquer" : "Revoke"}
      />

      <ConfirmActionModal
        open={confirmPurgeOpen}
        onClose={() => setConfirmPurgeOpen(false)}
        onConfirm={async () => {
          setPurgingCache(true);
          try {
            const result = await purgeNonEssentialCache();
            await refreshOfflinePapersIndex();
            await reloadStorageStats();
            const logsAfter = await getLocalCrashLogs();
            setCrashLogs(logsAfter);
            dismissStorageQuotaWarning();
            setConfirmPurgeOpen(false);
            showToast(
              isFr
                ? `Cache vidé : ${formatStorageBytes(result.freedBytes, true)} libérés (${result.clearedPdfs} fichier(s) PDF supprimé(s)). Votre compte reste connecté.`
                : `Cache cleared: ${formatStorageBytes(result.freedBytes, false)} freed (${result.clearedPdfs} PDF file(s) removed). Your account stays signed in.`,
              "success"
            );
          } catch (err) {
            showToast(
              err instanceof Error ? err.message : isFr ? "Échec de la purge." : "Cache clear failed.",
              "error"
            );
          } finally {
            setPurgingCache(false);
          }
        }}
        busy={purgingCache}
        destructive
        title={isFr ? "Vider le cache local ?" : "Clear Local Cache?"}
        description={
          isFr
            ? "Cette action supprime les PDF enregistrés hors-ligne, le cache temporaire des paquets et les journaux d'erreurs. Votre compte, progression, favoris et flashcards créées seront conservés."
            : "This deletes offline saved PDFs, temporary deck cache, and error logs. Your account, progress, favorites, and created flashcards will be preserved."
        }
        confirmLabel={isFr ? "Vider le cache" : "Clear Cache"}
      />

      <DeleteAccountModal open={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </div>
  );
};

export const ProgressAnalyticsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    examReadinessPercent,
    subjectReadinessList,
    averageExamScore,
    totalDueFlashcards,
    totalFlashcards,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const submittedExams = state.mockExams.filter((e) => e.status === ExamStatus.SUBMITTED);
  const completedSessions = state.studyPlans.reduce(
    (acc, p) => acc + p.sessions.filter((x) => x.status === SessionStatus.COMPLETED).length,
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader title={s.profile.progress} onBack={goBack} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MindoraCard className="flex items-center gap-4 p-4">
          <ReadinessRing percent={examReadinessPercent} size={74} strokeWidth={7} />
          <div>
            <p className="text-xs text-slate-500">{s.home.readiness}</p>
            <p className="font-display text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {examReadinessPercent}%
            </p>
          </div>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-xs text-slate-500">{isFr ? "Score moyen examens" : "Avg Mock Exam"}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {averageExamScore !== null ? `${averageExamScore}%` : "—"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {submittedExams.length} {isFr ? "épreuves notées" : "graded exams"}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-xs text-slate-500">{s.home.sessionsDone}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {completedSessions}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {(state.user.totalMinutesStudied / 60).toFixed(1)} {s.common.hours}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-xs text-slate-500">{s.learn.flashcards}</p>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {totalFlashcards - totalDueFlashcards}/{totalFlashcards}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalDueFlashcards} {isFr ? "dues aujourd'hui" : "due today"}
          </p>
        </MindoraCard>
      </div>

      {subjectReadinessList.length === 0 ? (
        <EmptyState
          illustration="dashboard"
          title={isFr ? "Aucune statistique par matière" : "No subject analytics yet"}
          description={
            isFr
              ? "Ajoutez des matières dans votre profil ou créez un planning de révision pour suivre votre progression."
              : "Add subjects in your profile or create a study plan to start tracking mastery."
          }
          action={
            <button
              type="button"
              onClick={() => navigate("/planner/create")}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {s.planner.newPlan}
            </button>
          }
        />
      ) : (
        <MindoraCard className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {s.home.subjectProgress}
          </h2>
          <div className="space-y-4">
            {subjectReadinessList.map((item) => (
              <div key={item.subject} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {item.subject}
                  </span>
                  <span className="font-mono font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                    {item.progressPercent}%
                  </span>
                </div>
                <ProgressBar value={item.progressPercent} />
              </div>
            ))}
          </div>
        </MindoraCard>
      )}
    </div>
  );
};

export const AboutView: React.FC = () => {
  const { state, goBack, navigate, refreshSupportPublic, checkForUpdates } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const about = state.aboutMetadata;
  const [legalModal, setLegalModal] = useState<{ title: string; body: string } | null>(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updateCheckInfo, setUpdateCheckInfo] = useState<{
    latestVersion: string;
    updateAvailable: boolean;
    downloadUrl: string;
  } | null>(null);

  useEffect(() => {
    if (!about) {
      refreshSupportPublic();
    }
  }, [about, refreshSupportPublic]);

  const socialItems = about
    ? ([
        { key: "whatsapp", label: "WhatsApp", href: about.socialLinks.whatsapp },
        { key: "instagram", label: "Instagram", href: about.socialLinks.instagram },
        { key: "youtube", label: "YouTube", href: about.socialLinks.youtube },
        { key: "facebook", label: "Facebook", href: about.socialLinks.facebook },
        { key: "tiktok", label: "TikTok", href: about.socialLinks.tiktok },
      ].filter((x) => Boolean(x.href)))
    : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={s.profile.about} onBack={goBack} />

      <MindoraCard className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="animate-[fadeIn_0.5s_ease-out]">
            <MindoraLogo size="md" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1 font-mono text-xs font-bold text-indigo-700 tabular-nums dark:bg-indigo-950/60 dark:text-indigo-300">
              v{about?.version || "1.0.0"}
            </span>
            <button
              type="button"
              disabled={checkingUpdates}
              onClick={async () => {
                setCheckingUpdates(true);
                const res = await checkForUpdates(about?.version || "1.0.0");
                setCheckingUpdates(false);
                if (res) {
                  setUpdateCheckInfo({
                    latestVersion: res.latestVersion,
                    updateAvailable: res.updateAvailable,
                    downloadUrl: res.downloadUrl,
                  });
                }
              }}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdates ? "animate-spin" : ""}`} />
              <span>{isFr ? "Vérifier mises à jour" : "Check Updates"}</span>
            </button>
          </div>
        </div>
        {updateCheckInfo && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
            <span>
              {updateCheckInfo.updateAvailable
                ? isFr
                  ? `Mise à jour v${updateCheckInfo.latestVersion} disponible.`
                  : `Update v${updateCheckInfo.latestVersion} is available.`
                : isFr
                  ? `Vous utilisez la dernière version (v${updateCheckInfo.latestVersion}).`
                  : `You are on the latest version (v${updateCheckInfo.latestVersion}).`}
            </span>
            {updateCheckInfo.updateAvailable && updateCheckInfo.downloadUrl && (
              <a
                href={updateCheckInfo.downloadUrl}
                download
                className="font-semibold text-indigo-700 underline dark:text-indigo-300"
              >
                {isFr ? "Télécharger" : "Download"}
              </a>
            )}
          </div>
        )}

        <p className="text-sm font-medium text-slate-900 dark:text-white">
          {about ? (isFr ? about.taglineFr : about.taglineEn) : s.tagline}
        </p>

        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {about
            ? isFr
              ? about.madeWithLoveFr
              : about.madeWithLoveEn
            : isFr
              ? "Conçu avec passion pour les étudiants du Cameroun et d'Afrique."
              : "Built for students across Cameroon & Africa."}
        </p>

        {socialItems.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {socialItems.map((item) => (
              <a
                key={item.key}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ExternalLink className="h-3.5 w-3.5 text-indigo-500" />
                <span>{item.label}</span>
              </a>
            ))}
          </div>
        )}
      </MindoraCard>

      {/* Dedicated Mission Section (W8) */}
      <MindoraCard className="space-y-3 border-indigo-200 bg-indigo-50/50 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
        <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
          <Target className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
          <span>{s.about.missionTitle}</span>
        </h2>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
          {s.about.missionBody}
        </p>
      </MindoraCard>

      {about && about.team.length > 0 && (
        <MindoraCard className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
            <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isFr ? "Équipe & Pédagogie" : "Team & Academic Contributors"}</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {about.team.map((member) => (
              <div
                key={member.id}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  {member.name}
                </p>
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {isFr ? member.roleFr : member.roleEn}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {member.location}
                </p>
              </div>
            ))}
          </div>
        </MindoraCard>
      )}

      {about && about.changelog.length > 0 && (
        <MindoraCard className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isFr ? "Historique des versions" : "Release Changelog"}</span>
          </h2>
          <div className="space-y-4">
            {about.changelog.map((rel) => (
              <div
                key={`${rel.version}-${rel.date}`}
                className="rounded-xl border border-slate-100 p-4 dark:border-slate-800"
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="font-mono text-indigo-600 dark:text-indigo-400">
                    v{rel.version}
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums">{rel.date}</span>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  {(isFr ? rel.notesFr : rel.notesEn).map((note, idx) => (
                    <li key={idx}>• {note}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </MindoraCard>
      )}

      {about && (
        <MindoraCard className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
            <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>{isFr ? "Informations légales & Support" : "Legal & Support"}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setLegalModal({
                  title: isFr ? "Politique de confidentialité" : "Privacy Policy",
                  body: isFr ? about.legal.privacyPolicyFr : about.legal.privacyPolicyEn,
                })
              }
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              {isFr ? "Confidentialité" : "Privacy Policy"}
            </button>
            <button
              type="button"
              onClick={() =>
                setLegalModal({
                  title: isFr ? "Conditions d'utilisation" : "Terms of Service",
                  body: isFr ? about.legal.termsOfServiceFr : about.legal.termsOfServiceEn,
                })
              }
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              {isFr ? "Conditions d'utilisation" : "Terms of Service"}
            </button>
            <button
              type="button"
              onClick={() =>
                setLegalModal({
                  title: isFr ? "Gestion des cookies" : "Cookies Notice",
                  body: isFr ? about.legal.cookiesNoticeFr : about.legal.cookiesNoticeEn,
                })
              }
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
            >
              {isFr ? "Cookies" : "Cookies Notice"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/support")}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              <span>{s.profile.support}</span>
            </button>
          </div>
        </MindoraCard>
      )}

      <ResponsiveModal
        open={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={legalModal?.title || "Legal"}
        closeLabel={s.common.close}
        maxWidthClass="max-w-lg"
      >
        {legalModal && (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
            {legalModal.body}
          </p>
        )}
      </ResponsiveModal>
    </div>
  );
};

function detectBetaDeviceInfo(appVersion: string, language: AppLanguage): BetaFeedbackDeviceInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return { platform: "Web", appVersion, language };
  }
  const ua = navigator.userAgent || "";
  const androidMatch = /Android\s+([0-9.]+)/i.exec(ua);
  const iosMatch = /OS\s+([0-9_]+)\s+like Mac OS X/i.exec(ua);
  const modelMatch = /Android\s+[^;)]+;\s*([^;)]+?)(?:\s+Build\/|[;)])/i.exec(ua);

  let osVersion = navigator.platform || "Web";
  let platform = "Web";
  let deviceModel = "Desktop Browser";

  if (androidMatch) {
    platform = "Android";
    osVersion = `Android ${androidMatch[1]}`;
    deviceModel = modelMatch ? modelMatch[1].trim() : "Android Device";
  } else if (iosMatch) {
    platform = "iOS";
    osVersion = `iOS ${iosMatch[1].replace(/_/g, ".")}`;
    deviceModel = /iPad/i.test(ua) ? "iPad" : "iPhone";
  } else if (/Mac/i.test(ua)) {
    osVersion = "macOS";
  } else if (/Windows/i.test(ua)) {
    osVersion = "Windows";
  } else if (/Linux/i.test(ua)) {
    osVersion = "Linux";
  }

  return {
    platform,
    osVersion,
    deviceModel,
    appVersion,
    language,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    userAgent: ua.slice(0, 220),
  };
}

export const FeedbackView: React.FC = () => {
  const {
    state,
    goBack,
    fetchMyFeedbacks,
    submitFeedback,
    uploadMediaFile,
    isOffline,
    backendOffline,
    retryBackendConnection,
    showToast,
  } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const networkUnavailable = isOffline || backendOffline;

  const [type, setType] = useState<BetaFeedbackType>("bug");
  const [message, setMessage] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState<string>("");
  const [uploadingShot, setUploadingShot] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<BetaFeedbackItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const shotInputRef = useRef<HTMLInputElement>(null);

  const deviceInfo = React.useMemo(
    () => detectBetaDeviceInfo(state.aboutMetadata?.version || "1.0.0", state.language),
    [state.aboutMetadata?.version, state.language]
  );

  const loadHistoryWithOfflineQueue = useCallback(async () => {
    setLoadingHistory(true);
    const [remoteList, outbox] = await Promise.all([
      fetchMyFeedbacks(),
      getOfflineOutbox(),
    ]);
    const queuedItems: BetaFeedbackItem[] = outbox
      .filter((m): m is FeedbackSubmitMutation => m.type === "feedback_submit")
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((m) => ({
        id: m.id,
        userId: state.user.id,
        userName: state.user.name,
        userEmail: state.user.email,
        type: m.feedbackType,
        message: m.message,
        deviceInfo: m.deviceInfo || {},
        status: "open" as const,
        createdAt: new Date(m.createdAt).toISOString(),
        updatedAt: new Date(m.createdAt).toISOString(),
        isLocalPending: true,
      }));
    const remoteMessages = new Set(remoteList.map((r) => r.message.trim()));
    const dedupedQueued = queuedItems.filter((q) => !remoteMessages.has(q.message.trim()));
    setHistory([...dedupedQueued, ...remoteList]);
    setLoadingHistory(false);
  }, [fetchMyFeedbacks, state.user.email, state.user.id, state.user.name]);

  useEffect(() => {
    loadHistoryWithOfflineQueue();
  }, [loadHistoryWithOfflineQueue]);

  const handleScreenshotChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (networkUnavailable) {
      showToast(
        isFr
          ? "Les captures d'écran nécessitent une connexion active."
          : "Uploading screenshots requires an internet connection.",
        "info"
      );
      e.target.value = "";
      return;
    }
    if (!file.type.startsWith("image/")) {
      showToast(
        isFr ? "Choisis une image PNG, JPG ou WebP." : "Please select a PNG, JPG, or WebP image.",
        "error"
      );
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      showToast(
        isFr ? "Capture trop lourde (max 8 Mo)." : "Screenshot must be under 8 MB.",
        "error"
      );
      return;
    }
    setUploadingShot(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const dataBase64 = typeof reader.result === "string" ? reader.result : "";
      if (!dataBase64) {
        setUploadingShot(false);
        return;
      }
      const uploaded = await uploadMediaFile({
        filename: file.name,
        mimeType: file.type,
        dataBase64,
      });
      setUploadingShot(false);
      if (uploaded?.url) {
        setScreenshotUrl(uploaded.url);
      }
    };
    reader.onerror = () => {
      setUploadingShot(false);
      showToast(isFr ? "Erreur de lecture du fichier." : "Could not read screenshot file.", "error");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || message.trim().length < 3) return;
    setSubmitting(true);
    const res = await submitFeedback({
      type,
      message: message.trim(),
      screenshotUrl: !networkUnavailable && screenshotUrl ? screenshotUrl : undefined,
      deviceInfo,
    });
    setSubmitting(false);
    if (res.ok && res.feedback) {
      setMessage("");
      setScreenshotUrl("");
      setHistory((prev) => [res.feedback!, ...prev]);
    }
  };

  const typeOptions: Array<{
    value: BetaFeedbackType;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      value: "bug",
      label: isFr ? "Bug" : "Bug",
      desc: isFr ? "Crash, affichage ou erreur" : "Crash, layout, or error",
      icon: Bug,
    },
    {
      value: "feature",
      label: isFr ? "Suggestion" : "Suggestion",
      desc: isFr ? "Idée ou amélioration" : "Idea or improvement",
      icon: Lightbulb,
    },
    {
      value: "general",
      label: isFr ? "Général" : "General",
      desc: isFr ? "Avis global sur la Beta" : "Overall Beta impression",
      icon: MessageSquare,
    },
  ];

  const getTypeLabel = (t: BetaFeedbackType) => {
    if (t === "bug") return "Bug";
    if (t === "feature") return isFr ? "Suggestion" : "Suggestion";
    return isFr ? "Général" : "General";
  };

  const getStatusBadge = (item: BetaFeedbackItem) => {
    if (item.isLocalPending) {
      return {
        label: isFr ? "En attente hors-ligne · Synchro auto" : "Queued offline · Auto-sync",
        cls: "text-amber-600 dark:text-amber-400",
      };
    }
    if (item.status === "resolved") {
      return {
        label: isFr ? "Traité" : "Resolved",
        cls: "text-emerald-600 dark:text-emerald-400",
      };
    }
    if (item.status === "reviewed") {
      return {
        label: isFr ? "En cours" : "Reviewed",
        cls: "text-indigo-600 dark:text-[#818CF8]",
      };
    }
    return {
      label: isFr ? "Envoyé" : "Open",
      cls: "text-slate-600 dark:text-[#94A3B8]",
    };
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={s.profile.feedback}
        subtitle={
          isFr
            ? "Aide-nous à améliorer MINDORA pendant la Beta : signale un bug ou propose une idée."
            : "Help us polish MINDORA during Beta: report a bug or share an improvement."
        }
        onBack={goBack}
      />

      {networkUnavailable && (
        <MindoraCard className="border-amber-200 bg-amber-50/70 p-4 dark:border-amber-800/70 dark:bg-amber-950/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {isFr ? "Mode hors-ligne actif" : "Offline mode active"}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-[#E2E8F0]">
                  {isFr
                    ? "Ton message sera enregistré localement et envoyé automatiquement dès le retour de la connexion."
                    : "Your feedback will be saved locally and sent automatically once reconnected."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => retryBackendConnection()}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 dark:border-amber-700 dark:bg-[#131824] dark:text-amber-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isFr ? "Réessayer" : "Retry"}</span>
            </button>
          </div>
        </MindoraCard>
      )}

      <MindoraCard className="p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Type de retour" : "Feedback Type"}
            </p>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3" role="radiogroup">
              {typeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = type === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                      active
                        ? "border-indigo-600 bg-indigo-50/80 text-indigo-900 dark:border-[#818CF8] dark:bg-indigo-950/40 dark:text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#1E2433]/60 dark:text-slate-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="feedbackType"
                      value={opt.value}
                      checked={active}
                      onChange={() => setType(opt.value)}
                      className="sr-only"
                    />
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        active
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-[#0A0E1A] dark:text-slate-300"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{opt.label}</span>
                      <span className="block truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                        {opt.desc}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="beta-feedback-message"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]"
            >
              {isFr ? "Ton message *" : "Your message *"}
            </label>
            <textarea
              id="beta-feedback-message"
              required
              minLength={3}
              maxLength={4000}
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                isFr
                  ? "Décris l'écran concerné, ce qui s'est passé et comment reproduire le bug..."
                  : "Describe the screen, what happened, and steps to reproduce..."
              }
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
            <p className="mt-1 text-right text-[11px] text-slate-400 tabular-nums">
              {message.trim().length} / 4000
            </p>
          </div>

          {/* Optional screenshot upload */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
              {isFr ? "Capture d'écran (optionnel)" : "Screenshot (optional)"}
            </p>
            <input
              ref={shotInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleScreenshotChange}
              className="hidden"
            />
            {screenshotUrl ? (
              <div className="mt-2 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-[#2D3748] dark:bg-[#1E2433]">
                <img
                  src={screenshotUrl}
                  alt="Screenshot preview"
                  className="h-16 w-16 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                    {isFr ? "Capture jointe" : "Screenshot attached"}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">{screenshotUrl}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setScreenshotUrl("")}
                  aria-label={s.common.delete}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploadingShot || networkUnavailable}
                onClick={() => shotInputRef.current?.click()}
                className="btn-interactive mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/40 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#1E2433]/50 dark:text-slate-200"
              >
                {uploadingShot ? (
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                ) : (
                  <Upload className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
                )}
                <span>
                  {networkUnavailable
                    ? isFr
                      ? "Capture indisponible hors-ligne"
                      : "Screenshots unavailable offline"
                    : uploadingShot
                      ? isFr
                        ? "Upload en cours..."
                        : "Uploading..."
                      : isFr
                        ? "Ajouter une capture d'écran"
                        : "Attach a screenshot"}
                </span>
              </button>
            )}
          </div>

          {/* Auto device metadata summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#2D3748] dark:bg-[#1E2433]/60">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <Smartphone className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />
              <span>{isFr ? "Infos appareil détectées automatiquement" : "Auto-detected Device Info"}</span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-[#94A3B8]">
              {[
                deviceInfo.deviceModel,
                deviceInfo.osVersion,
                `v${deviceInfo.appVersion}`,
                deviceInfo.viewport,
                deviceInfo.language,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting || uploadingShot || message.trim().length < 3}
              className="btn-interactive inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 sm:w-auto"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{isFr ? "Envoyer" : "Send Feedback"}</span>
            </button>
          </div>
        </form>
      </MindoraCard>

      {/* Personal Feedback History */}
      <MindoraCard className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {isFr ? "Historique de mes retours" : "My Feedback History"}
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">{history.length}</span>
        </div>

        {loadingHistory ? (
          <CardListSkeleton cards={2} />
        ) : history.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
            {isFr
              ? "Aucun feedback envoyé pour le moment."
              : "You haven't submitted any feedback yet."}
          </p>
        ) : (
          <div className="space-y-3">
            {history.map((item) => {
              const st = getStatusBadge(item);
              return (
                <div
                  key={item.id}
                  className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 dark:border-[#2D3748] dark:bg-[#1E2433]/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold">
                      <span className="text-slate-800 dark:text-slate-100">
                        {getTypeLabel(item.type)}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">·</span>
                      <span className={st.cls}>{st.label}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 tabular-nums">
                      <Clock className="h-3 w-3" />
                      {item.createdAt.slice(0, 10)}
                    </span>
                  </div>

                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                    {item.message}
                  </p>

                  {item.screenshotUrl && (
                    <a
                      href={item.screenshotUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block overflow-hidden rounded-lg border border-slate-200 dark:border-[#2D3748]"
                    >
                      <img
                        src={item.screenshotUrl}
                        alt="Feedback screenshot"
                        className="h-24 w-auto object-cover"
                      />
                    </a>
                  )}

                  {item.adminReply && (
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>
                          {isFr ? "Réponse de l'équipe" : "Team Reply"}
                          {item.adminRepliedBy ? ` · ${item.adminRepliedBy}` : ""}
                        </span>
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                        {item.adminReply}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </MindoraCard>
    </div>
  );
};

