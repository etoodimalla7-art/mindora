import React, { useCallback, useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  Ban,
  Bell,
  BellOff,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Flag,
  Globe,
  Info,
  KeyRound,
  Lock,
  MessageSquare,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserMinus,
  Users,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, GroupMessage, StudyGroup, isAdminRole } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  ModalContainer,
  PageHeader,
  PaginationBar,
  PullToRefresh,
} from "../components/MindoraComponents";
import { CardListSkeleton, ChatSkeleton, GroupsSkeleton } from "../components/Skeletons";
import { ChatComposer, ChatMessageList, UnifiedChatMessage } from "../components/ChatWidgets";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { BlockUserConfirmSheet, ReportContentSheet } from "../components/ReportAndBlockModals";
import { PresenceDot, formatPresenceLabel } from "../components/PresenceBadge";
import { getAccessToken } from "../utils/authStorage";
import { getShareBaseUrl, resolveWsUrl } from "../utils/apiBase";
import { createReconnectingSocket } from "../utils/useReconnectingWebSocket";

type GroupTab = "all" | "official" | "recommended" | "joined";

function mapGroupMessages(messages: GroupMessage[], myUserId: string): UnifiedChatMessage[] {
  return messages.map((m) => ({
    id: m.id,
    senderId: m.senderId,
    senderName: m.senderName,
    senderInitials: m.senderInitials,
    senderAvatarUrl: m.senderAvatarUrl,
    content: m.content,
    messageType: m.messageType || "text",
    mediaUrl: m.mediaUrl,
    mediaName: m.mediaName,
    mediaMime: m.mediaMime,
    mediaDurationSec: m.mediaDurationSec,
    replyToId: m.replyToId,
    replyPreview: m.replyPreview,
    editedAt: m.editedAt,
    deletedAt: m.deletedAt,
    reactions: m.reactions,
    timestamp: m.timestamp,
    isMe: m.isMe || m.senderId === myUserId,
    isReadByPeer: (m.readBy || []).some((uid) => uid !== (m.senderId || myUserId)),
  }));
}

export const StudyGroupsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    fetchStudyGroups,
    fetchRecommendedGroups,
    createStudyGroup,
    toggleJoinGroup,
    joinGroupByCode,
  } = useMindora();

  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;
  const isSiteAdmin = isAdminRole(state.user.role);

  const [tab, setTab] = useState<GroupTab>("all");
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [levelFilter, setLevelFilter] = useState("ALL");
  const [languageFilter, setLanguageFilter] = useState("ALL");
  const [recommendedGroups, setRecommendedGroups] = useState<StudyGroup[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [groupPage, setGroupPage] = useState(1);
  const GROUPS_PAGE_SIZE = 12;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [inviteCodeInput, setInviteCodeInput] = useState("");
  const [joiningByCode, setJoiningByCode] = useState(false);

  const [name, setName] = useState("");
  const [subject, setSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [level, setLevel] = useState(state.user.level || "Upper Sixth");
  const [language, setLanguage] = useState<AppLanguage>(state.language);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState("");
  const [createAsOfficial, setCreateAsOfficial] = useState(isSiteAdmin);
  const [submitting, setSubmitting] = useState(false);

  const ownStudentGroupCount = useMemo(
    () =>
      state.studyGroups.filter(
        (g) => !g.isOfficial && g.createdBy === state.user.id
      ).length,
    [state.studyGroups, state.user.id]
  );

  const refreshData = useCallback(async () => {
    setLoadingList(true);
    if (tab === "recommended") {
      const rec = await fetchRecommendedGroups();
      setRecommendedGroups(rec);
    } else {
      await fetchStudyGroups();
    }
    setLoadingList(false);
  }, [fetchRecommendedGroups, fetchStudyGroups, tab]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Support deep link #/groups?code=MIND-XXXXXX
  useEffect(() => {
    const hash = window.location.hash;
    const match = /[?&]code=([^&]+)/.exec(hash);
    if (match?.[1]) {
      setInviteCodeInput(decodeURIComponent(match[1]));
      setShowCodeModal(true);
    }
  }, []);

  const availableSubjects = useMemo(() => {
    const set = new Set<string>(state.settings.mergedSubjects);
    state.studyGroups.forEach((g) => set.add(g.subject));
    return ["ALL", ...Array.from(set)];
  }, [state.settings.mergedSubjects, state.studyGroups]);

  const availableLevels = useMemo(() => {
    const set = new Set<string>();
    if (state.user.level) set.add(state.user.level);
    state.studyGroups.forEach((g) => {
      if (g.level) set.add(g.level);
    });
    return ["ALL", ...Array.from(set)];
  }, [state.studyGroups, state.user.level]);

  const displayedGroups = useMemo(() => {
    const base =
      tab === "recommended"
        ? recommendedGroups
        : state.studyGroups.filter((g) => {
            if (tab === "official") return Boolean(g.isOfficial);
            if (tab === "joined") return g.joined;
            return true;
          });

    return base.filter((g) => {
      if (subjectFilter !== "ALL" && g.subject !== subjectFilter) return false;
      if (levelFilter !== "ALL" && g.level !== levelFilter) return false;
      if (languageFilter !== "ALL" && g.language !== languageFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${g.name} ${g.subject} ${g.level} ${g.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [levelFilter, languageFilter, query, recommendedGroups, state.studyGroups, subjectFilter, tab]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    const created = await createStudyGroup({
      name: name.trim(),
      subject,
      level: level.trim() || "General",
      language,
      visibility,
      description: description.trim(),
      rules: rules.trim() || undefined,
      isOfficial: isSiteAdmin ? createAsOfficial : false,
    });
    setSubmitting(false);
    if (created) {
      setName("");
      setDescription("");
      setRules("");
      setShowCreateModal(false);
    }
  };

  const handleJoinCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim() || joiningByCode) return;
    setJoiningByCode(true);
    const grp = await joinGroupByCode(inviteCodeInput.trim());
    setJoiningByCode(false);
    if (grp) {
      setInviteCodeInput("");
      setShowCodeModal(false);
      navigate(`/groups/${grp.id}`);
    }
  };

  const groupTotalPages = Math.max(1, Math.ceil(displayedGroups.length / GROUPS_PAGE_SIZE));
  const safeGroupPage = Math.min(groupPage, groupTotalPages);
  const pagedGroups = displayedGroups.slice(
    (safeGroupPage - 1) * GROUPS_PAGE_SIZE,
    safeGroupPage * GROUPS_PAGE_SIZE
  );

  useEffect(() => {
    setGroupPage(1);
  }, [tab, query, subjectFilter, levelFilter, languageFilter]);

  return (
    <PullToRefresh onRefresh={refreshData} className="space-y-6">
      <PageHeader
        title={s.learn.studyGroups}
        subtitle={s.learn.studyGroupsDesc}
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/community")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              <Globe className="h-3.5 w-3.5 text-indigo-600 dark:text-[#818CF8]" />
              <span>{isFr ? "Communauté" : "Community"}</span>
            </button>
            {isSiteAdmin && (
              <button
                type="button"
                onClick={() => navigate("/admin/study-groups")}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Shield className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{isFr ? "Console Admin" : "Admin Console"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCodeModal(true)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{s.social.joinByCode}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{s.social.createGroup}</span>
            </button>
          </div>
        }
      />

      {/* Tabs + Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900">
            {(
              [
                { id: "all", label: s.common.all },
                { id: "official", label: s.social.official },
                { id: "recommended", label: s.social.recommended },
                { id: "joined", label: isFr ? "Mes groupes" : "Joined" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {!isSiteAdmin && (
            <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
              {isFr ? "Groupes créés :" : "Created:"} {ownStudentGroupCount}/5
            </span>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isFr ? "Rechercher un groupe..." : "Search groups..."}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <BottomSheetPicker
            value={subjectFilter}
            sheetTitle={isFr ? "Filtrer par matière" : "Filter by Subject"}
            searchable
            searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
            options={availableSubjects.map((sub) => ({
              value: sub,
              label: sub === "ALL" ? (isFr ? "Toutes les matières" : "All subjects") : sub,
            }))}
            onSelect={(val) => setSubjectFilter(val)}
            buttonClassName="mt-0 min-h-[44px] rounded-xl text-xs font-semibold dark:bg-slate-900"
          />

          <BottomSheetPicker
            value={levelFilter}
            sheetTitle={isFr ? "Filtrer par niveau" : "Filter by Level"}
            searchable
            searchPlaceholder={isFr ? "Rechercher un niveau..." : "Search level..."}
            options={availableLevels.map((lvl) => ({
              value: lvl,
              label: lvl === "ALL" ? (isFr ? "Tous les niveaux" : "All levels") : lvl,
            }))}
            onSelect={(val) => setLevelFilter(val)}
            buttonClassName="mt-0 min-h-[44px] rounded-xl text-xs font-semibold dark:bg-slate-900"
          />

          <BottomSheetPicker
            value={languageFilter}
            sheetTitle={isFr ? "Filtrer par langue" : "Filter by Language"}
            options={[
              { value: "ALL", label: isFr ? "Toutes les langues" : "All languages" },
              { value: "EN", label: "English" },
              { value: "FR", label: "Français" },
            ]}
            onSelect={(val) => setLanguageFilter(val)}
            buttonClassName="mt-0 min-h-[44px] rounded-xl text-xs font-semibold dark:bg-slate-900"
          />
        </div>
      </div>

      {/* Content */}
      {loadingList ? (
        <GroupsSkeleton />
      ) : displayedGroups.length === 0 ? (
        <EmptyState
          illustration="groups"
          title={s.social.groupsEmptyAdmin}
          description={
            isFr
              ? "Créez votre propre groupe d'étude ou rejoignez un groupe existant avec un code d'invitation."
              : "Start a study group with your classmates or enter an invite code to join a private room."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setShowCodeModal(true)}
                className="btn-interactive min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              >
                {s.social.joinByCode}
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {s.social.createGroup}
              </button>
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {pagedGroups.map((group) => (
              <MindoraCard key={group.id} className="flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
                      {group.isOfficial && (
                        <>
                          <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                            <Shield className="h-3.5 w-3.5" />
                            {s.social.official}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      {group.visibility === "private" && (
                        <>
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            <Lock className="h-3 w-3" />
                            {isFr ? "Privé" : "Private"}
                          </span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="truncate text-indigo-600 dark:text-indigo-400">
                        {group.subject}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{group.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{group.language}</span>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">
                      <Users className="h-3.5 w-3.5" />
                      {group.memberCount}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {group.name}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {group.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleJoinGroup(group.id)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                        group.joined
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      {group.joined ? (isFr ? "Membre" : "Joined") : isFr ? "Rejoindre" : "Join"}
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/groups/${group.id}/info`)}
                      title={s.social.groupInfo}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Info className="h-3.5 w-3.5" />
                      <span>{isFr ? "Infos" : "Info"}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/groups/${group.id}`)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>{isFr ? "Ouvrir le salon" : "Open Chat"}</span>
                    {(group.unreadCount || 0) > 0 && (
                      <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-indigo-700 tabular-nums">
                        {group.unreadCount}
                      </span>
                    )}
                  </button>
                </div>
              </MindoraCard>
            ))}
          </div>
          <PaginationBar
            page={safeGroupPage}
            totalItems={displayedGroups.length}
            pageSize={GROUPS_PAGE_SIZE}
            onPageChange={setGroupPage}
          />
        </div>
      )}

      {/* Create Group Modal */}
      <ModalContainer
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title={s.social.createGroup}
        maxWidthClass="max-w-lg"
      >
        <div className="max-h-[82vh] overflow-y-auto pr-1">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {s.social.createGroup}
            </h2>
            <button
              type="button"
              aria-label={isFr ? "Fermer" : "Close"}
              onClick={() => setShowCreateModal(false)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {isFr ? "Nom du groupe" : "Group Name"}
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isFr ? "Ex : Entraide Maths Terminale C" : "e.g. Upper Sixth Physics Prep"}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <BottomSheetPicker
                  label={isFr ? "Matière" : "Subject"}
                  sheetTitle={isFr ? "Choisir une matière" : "Select Subject"}
                  searchable
                  searchPlaceholder={isFr ? "Rechercher..." : "Search..."}
                  value={subject}
                  options={state.settings.mergedSubjects.map((sub) => ({
                    value: sub,
                    label: sub,
                  }))}
                  onSelect={(val) => setSubject(val)}
                />

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {isFr ? "Niveau" : "Level"}
                  </label>
                  <input
                    type="text"
                    enterKeyHint="next"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <BottomSheetPicker
                  label={isFr ? "Langue" : "Language"}
                  sheetTitle={isFr ? "Langue du groupe" : "Group Language"}
                  value={language}
                  options={[
                    { value: AppLanguage.EN, label: "English" },
                    { value: AppLanguage.FR, label: "Français" },
                  ]}
                  onSelect={(val) => setLanguage(val as AppLanguage)}
                />

                <BottomSheetPicker
                  label={isFr ? "Visibilité" : "Visibility"}
                  sheetTitle={isFr ? "Visibilité du groupe" : "Group Visibility"}
                  value={visibility}
                  options={[
                    { value: "public", label: isFr ? "Public (ouvert)" : "Public (open)" },
                    {
                      value: "private",
                      label: isFr ? "Privé (code d'invitation)" : "Private (invite code)",
                    },
                  ]}
                  onSelect={(val) => setVisibility(val as "public" | "private")}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {isFr ? "Description" : "Description"}
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={isFr ? "Objectif du groupe..." : "What will members revise together?"}
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {s.social.rules}
                </label>
                <textarea
                  rows={2}
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  placeholder={
                    isFr
                      ? "Respect mutuel, entraide active, pas de spam..."
                      : "Stay respectful, share clear working steps, no spam..."
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {isSiteAdmin && (
                <label className="flex items-center gap-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  <input
                    type="checkbox"
                    checked={createAsOfficial}
                    onChange={(e) => setCreateAsOfficial(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>
                    {isFr ? "Publier comme groupe officiel MINDORA" : "Publish as Official MINDORA Group"}
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
                >
                  {s.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting || name.trim().length < 3}
                  className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  {submitting ? s.common.loading : s.common.create}
                </button>
              </div>
            </form>
          </div>
      </ModalContainer>

      {/* Join by Code Modal */}
      <ModalContainer
        open={showCodeModal}
        onClose={() => setShowCodeModal(false)}
        title={s.social.joinByCode}
        maxWidthClass="max-w-md"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {s.social.joinByCode}
          </h2>
          <button
            type="button"
            aria-label={isFr ? "Fermer" : "Close"}
            onClick={() => setShowCodeModal(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
          {isFr
            ? "Entrez le code d'invitation partagé par un administrateur ou camarade (ex : MIND-A1B2C3)."
            : "Enter the invite code shared by a group owner or classmate (e.g. MIND-A1B2C3)."}
        </p>
        <form onSubmit={handleJoinCode} className="mt-4 space-y-4">
          <input
            type="text"
            required
            value={inviteCodeInput}
            onChange={(e) => setInviteCodeInput(e.target.value.toUpperCase())}
            placeholder="MIND-XXXXXX"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCodeModal(false)}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={joiningByCode || !inviteCodeInput.trim()}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {joiningByCode ? s.common.loading : isFr ? "Rejoindre" : "Join Group"}
            </button>
          </div>
        </form>
      </ModalContainer>
    </PullToRefresh>
  );
};

export const GroupChatView: React.FC<{ groupId: string }> = ({ groupId }) => {
  const {
    state,
    isOffline,
    presenceMap,
    goBack,
    navigate,
    fetchStudyGroupDetail,
    fetchGroupMessagesPage,
    markGroupReadAll,
    applyRealtimeGroupMessage,
    sendGroupMessage,
    editGroupMessage,
    deleteGroupMessage,
    toggleGroupReaction,
    updatePresenceEntry,
    refreshPresence,
    uploadMediaFile,
    updateGroupPreference,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const group = state.studyGroups.find((g) => g.id === groupId);

  const [loading, setLoading] = useState(!group);
  const [pagedMessages, setPagedMessages] = useState<GroupMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [nextBefore, setNextBefore] = useState<string | undefined>(undefined);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [searchSender, setSearchSender] = useState("");
  const [searchFilter, setSearchFilter] = useState<"all" | "unread" | "media">("all");
  const [replyTo, setReplyTo] = useState<UnifiedChatMessage | null>(null);
  const [typingMap, setTypingMap] = useState<Record<string, string>>({});
  const [reportTarget, setReportTarget] = useState<UnifiedChatMessage | null>(null);
  const [blockTarget, setBlockTarget] = useState<{ userId: string; userName: string } | null>(
    null
  );
  const wsRef = React.useRef<WebSocket | null>(null);

  const loadMessagesPage = useCallback(
    async (opts?: { q?: string; sender?: string; filter?: "all" | "unread" | "media" }) => {
      const res = await fetchGroupMessagesPage(groupId, {
        limit: 50,
        q: opts?.q || undefined,
        sender: opts?.sender || undefined,
        filter: opts?.filter && opts.filter !== "all" ? opts.filter : undefined,
      });
      if (res) {
        setPagedMessages(res.messages);
        setHasMore(Boolean(res.hasMore));
        setNextBefore(res.nextBefore);
      }
    },
    [fetchGroupMessagesPage, groupId]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      await fetchStudyGroupDetail(groupId);
      await loadMessagesPage();
      if (active) {
        setLoading(false);
        markGroupReadAll(groupId);
      }
    })();
    return () => {
      active = false;
    };
  }, [fetchStudyGroupDetail, groupId, loadMessagesPage, markGroupReadAll]);

  // Keep member presence updated
  const memberIdsKey = useMemo(
    () =>
      (group?.members || [])
        .map((m) => m.userId)
        .sort()
        .join(","),
    [group?.members]
  );

  useEffect(() => {
    if (!memberIdsKey || isOffline) return;
    refreshPresence(memberIdsKey.split(","));
  }, [isOffline, memberIdsKey, refreshPresence]);

  // Sync live updates from context when not filtering
  useEffect(() => {
    if (searchOpen || !group?.messages) return;
    setPagedMessages((prev) => {
      if (prev.length === 0) return group.messages || [];
      const map = new Map(prev.map((m) => [m.id, m]));
      for (const m of group.messages || []) {
        map.set(m.id, m);
      }
      return Array.from(map.values());
    });
  }, [group?.messages, searchOpen]);

  // Debounced search fetch
  useEffect(() => {
    if (loading || !searchOpen) return;
    const timer = window.setTimeout(() => {
      loadMessagesPage({
        q: searchQ.trim(),
        sender: searchSender.trim(),
        filter: searchFilter,
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [loadMessagesPage, loading, searchFilter, searchOpen, searchQ, searchSender]);

  useEffect(() => {
    const tok = getAccessToken();
    const qs = tok ? `?token=${encodeURIComponent(tok)}` : "";
    const handle = createReconnectingSocket({
      url: resolveWsUrl(`/api/study-groups/${groupId}/ws${qs}`),
      onOpen: (ws) => {
        wsRef.current = ws;
      },
      onReconnect: () => {
        fetchStudyGroupDetail(groupId);
        loadMessagesPage({
          q: searchOpen ? searchQ.trim() : undefined,
          sender: searchOpen ? searchSender.trim() : undefined,
          filter: searchOpen ? searchFilter : "all",
        });
      },
      onMessage: (ev) => {
        try {
          const packet = JSON.parse(String(ev.data)) as {
            event: string;
            payload: Record<string, unknown>;
          };
          if (packet.event === "message:created" && packet.payload?.message) {
            const msg = packet.payload.message as GroupMessage;
            applyRealtimeGroupMessage(groupId, msg, "created");
            if (!searchOpen) {
              setPagedMessages((prev) =>
                prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
              );
            }
            markGroupReadAll(groupId);
          } else if (packet.event === "message:updated" && packet.payload?.message) {
            const msg = packet.payload.message as GroupMessage;
            applyRealtimeGroupMessage(groupId, msg, "updated");
            setPagedMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
          } else if (packet.event === "message:deleted") {
            const messageId = String(packet.payload?.messageId || "");
            applyRealtimeGroupMessage(groupId, {} as GroupMessage, "deleted", { messageId });
            setPagedMessages((prev) =>
              prev.map((m) =>
                m.id === messageId
                  ? { ...m, content: "", deletedAt: new Date().toISOString() }
                  : m
              )
            );
          } else if (packet.event === "message:reaction" && packet.payload?.messageId) {
            const messageId = String(packet.payload.messageId);
            const reactions = (packet.payload.reactions as GroupMessage["reactions"]) || [];
            applyRealtimeGroupMessage(groupId, {} as GroupMessage, "reaction", {
              messageId,
              reactions,
            });
            setPagedMessages((prev) =>
              prev.map((m) => (m.id === messageId ? { ...m, reactions } : m))
            );
          } else if (packet.event === "message:read" && packet.payload?.userId) {
            const readByUserId = String(packet.payload.userId);
            applyRealtimeGroupMessage(groupId, {} as GroupMessage, "read", { readByUserId });
            setPagedMessages((prev) =>
              prev.map((m) =>
                (m.readBy || []).includes(readByUserId)
                  ? m
                  : { ...m, readBy: [...(m.readBy || []), readByUserId] }
              )
            );
          } else if (packet.event === "group:read_all" && packet.payload?.userId) {
            const readByUserId = String(packet.payload.userId);
            applyRealtimeGroupMessage(groupId, {} as GroupMessage, "read", { readByUserId });
            setPagedMessages((prev) =>
              prev.map((m) =>
                (m.readBy || []).includes(readByUserId)
                  ? m
                  : { ...m, readBy: [...(m.readBy || []), readByUserId] }
              )
            );
          } else if (packet.event === "presence:update" && packet.payload?.userId) {
            updatePresenceEntry(String(packet.payload.userId), {
              isOnline: Boolean(packet.payload.isOnline),
              lastSeenAt: packet.payload.lastSeenAt ? String(packet.payload.lastSeenAt) : undefined,
            });
          } else if (packet.event === "typing:start") {
            const uid = String(packet.payload?.userId || "");
            const uname = String(packet.payload?.userName || "");
            if (uid && uid !== state.user.id && uname) {
              setTypingMap((prev) => ({ ...prev, [uid]: uname }));
            }
          } else if (packet.event === "typing:stop") {
            const uid = String(packet.payload?.userId || "");
            if (uid) {
              setTypingMap((prev) => {
                const next = { ...prev };
                delete next[uid];
                return next;
              });
            }
          }
        } catch {
          // Ignore malformed WS message
        }
      },
    });

    return () => {
      handle.close();
      wsRef.current = null;
    };
  }, [
    applyRealtimeGroupMessage,
    fetchStudyGroupDetail,
    groupId,
    loadMessagesPage,
    markGroupReadAll,
    searchFilter,
    searchOpen,
    searchQ,
    searchSender,
    state.user.id,
    updatePresenceEntry,
  ]);

  if (loading) {
    return <ChatSkeleton />;
  }

  if (!group) {
    return (
      <PageHeader
        title={isFr ? "Groupe introuvable" : "Study group not found"}
        onBack={goBack}
      />
    );
  }

  const blockedSet = new Set(state.user.blockedUserIds || []);
  const sourceMessages = searchOpen ? pagedMessages : pagedMessages.length > 0 ? pagedMessages : group.messages || [];
  const visibleGroupMessages = sourceMessages.filter(
    (m) => !m.senderId || m.senderId === state.user.id || !blockedSet.has(m.senderId)
  );
  const unifiedMessages = mapGroupMessages(visibleGroupMessages, state.user.id);
  const canModerate =
    isAdminRole(state.user.role) ||
    group.myRole === "owner" ||
    group.myRole === "admin";
  const isMuted = group.myNotificationPref === "muted";

  const onlineMembersCount = (group.members || []).filter((m) => {
    const live = presenceMap[m.userId];
    return live ? live.isOnline : Boolean(m.isOnline);
  }).length;

  const handleLoadMore = async () => {
    if (!hasMore || !nextBefore || loadingMore) return;
    setLoadingMore(true);
    const res = await fetchGroupMessagesPage(groupId, {
      limit: 50,
      before: nextBefore,
      q: searchOpen ? searchQ.trim() || undefined : undefined,
      sender: searchOpen ? searchSender.trim() || undefined : undefined,
      filter: searchOpen && searchFilter !== "all" ? searchFilter : undefined,
    });
    if (res) {
      setPagedMessages((prev) => {
        const seen = new Set(prev.map((m) => m.id));
        const older = res.messages.filter((m) => !seen.has(m.id));
        return [...older, ...prev];
      });
      setHasMore(Boolean(res.hasMore));
      setNextBefore(res.nextBefore);
    }
    setLoadingMore(false);
  };

  const handleTypingChange = (isTyping: boolean) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ event: isTyping ? "typing:start" : "typing:stop" }));
  };

  const handleCloseSearch = () => {
    setSearchOpen(false);
    setSearchQ("");
    setSearchSender("");
    setSearchFilter("all");
    loadMessagesPage();
  };

  return (
    <div className="flex h-[calc(100dvh-9rem)] flex-col md:h-[calc(100dvh-4rem)]">
      <PageHeader
        title={group.name}
        subtitle={`${group.subject} · ${group.memberCount} ${
          isFr ? "membres" : "members"
        }${onlineMembersCount > 0 ? ` · ${onlineMembersCount} ${isFr ? "en ligne" : "online"}` : ""}`}
        onBack={goBack}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => (searchOpen ? handleCloseSearch() : setSearchOpen(true))}
              title={isFr ? "Rechercher dans le groupe" : "Search in group"}
              aria-label={isFr ? "Rechercher dans le groupe" : "Search in group"}
              className={`btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border ${
                searchOpen
                  ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
            {group.joined && (
              <button
                type="button"
                onClick={() => updateGroupPreference(group.id, isMuted ? "all" : "muted")}
                aria-label={isMuted ? (isFr ? "Réactiver les alertes" : "Unmute notifications") : isFr ? "Couper les notifications" : "Mute notifications"}
                title={isMuted ? (isFr ? "Réactiver les alertes" : "Unmute notifications") : isFr ? "Couper les notifications" : "Mute notifications"}
                className="btn-interactive inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              >
                {isMuted ? <BellOff className="h-4 w-4 text-amber-500" /> : <Bell className="h-4 w-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate(`/groups/${group.id}/info`)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              <Info className="h-3.5 w-3.5" />
              <span>{isFr ? "Infos & Membres" : "Info & Members"}</span>
            </button>
          </div>
        }
      />

      {searchOpen && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-[#2D3748] dark:bg-[#131824]">
          <div className="relative min-w-[160px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              placeholder={isFr ? "Mot-clé ou fichier..." : "Keyword or filename..."}
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <input
            type="text"
            value={searchSender}
            onChange={(e) => setSearchSender(e.target.value)}
            placeholder={isFr ? "Expéditeur..." : "Sender..."}
            className="min-h-[38px] w-36 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
            {(
              [
                { id: "all" as const, label: isFr ? "Tous" : "All" },
                { id: "unread" as const, label: isFr ? "Non lus" : "Unread" },
                { id: "media" as const, label: isFr ? "Fichiers" : "Files" },
              ]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSearchFilter(opt.id)}
                className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  searchFilter === opt.id
                    ? "bg-white text-indigo-600 shadow-xs dark:bg-[#1E2433] dark:text-[#818CF8]"
                    : "text-slate-600 dark:text-[#94A3B8]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleCloseSearch}
            aria-label={isFr ? "Fermer la recherche" : "Close search"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#1E2433]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#2D3748] dark:bg-[#131824]">
        <ChatMessageList
          messages={unifiedMessages}
          language={state.language}
          currentUserId={state.user.id}
          typingUsers={Object.values(typingMap)}
          hasMore={hasMore}
          loadingMore={loadingMore}
          onLoadMore={handleLoadMore}
          emptyText={
            searchOpen && (searchQ.trim() || searchSender.trim() || searchFilter !== "all")
              ? isFr
                ? "Aucun message ne correspond à votre recherche."
                : "No messages match your search."
              : isFr
                ? "Aucun message pour l'instant. Partagez un cours, une note vocale ou une question !"
                : "No messages yet. Share a study question, image, document, or voice note!"
          }
          onReply={(m) => setReplyTo(m)}
          onEdit={(msgId, next) => editGroupMessage(group.id, msgId, next)}
          onDelete={(msgId) => deleteGroupMessage(group.id, msgId)}
          onReact={async (msgId, emoji) => {
            const reactions = await toggleGroupReaction(group.id, msgId, emoji);
            if (reactions) {
              setPagedMessages((prev) =>
                prev.map((m) => (m.id === msgId ? { ...m, reactions } : m))
              );
            }
          }}
          onReport={(m) => setReportTarget(m)}
          onBlockUser={(m) => {
            if (m.senderId) {
              setBlockTarget({ userId: m.senderId, userName: m.senderName });
            }
          }}
          canModerate={canModerate}
        />

        <ChatComposer
          language={state.language}
          isOffline={isOffline}
          placeholder={
            isFr ? "Écrire un message ou coller un exercice..." : "Write a message or question..."
          }
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onUploadMedia={uploadMediaFile}
          onSend={(input) => sendGroupMessage(group.id, input)}
          onTypingChange={handleTypingChange}
        />
      </div>

      <ReportContentSheet
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType="group_message"
        targetId={reportTarget?.id || ""}
        parentId={group.id}
        previewText={reportTarget?.content || reportTarget?.mediaName || reportTarget?.senderName}
      />

      <BlockUserConfirmSheet
        open={Boolean(blockTarget)}
        onClose={() => setBlockTarget(null)}
        userId={blockTarget?.userId || ""}
        userName={blockTarget?.userName || ""}
      />
    </div>
  );
};

export const GroupDetailInfoView: React.FC<{ groupId: string }> = ({ groupId }) => {
  const {
    state,
    isOffline,
    presenceMap,
    goBack,
    navigate,
    fetchStudyGroupDetail,
    refreshPresence,
    toggleJoinGroup,
    generateGroupInvite,
    updateGroupPreference,
    promoteGroupMember,
    banGroupMember,
    deleteStudyGroup,
    showToast,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const s = tStrings(state.language);
  const group = state.studyGroups.find((g) => g.id === groupId);

  const [loading, setLoading] = useState(!group || !group.members);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedCode, setCopiedCode] = useState(false);
  const [reportGroupOpen, setReportGroupOpen] = useState(false);
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState(false);
  const [blockMemberTarget, setBlockMemberTarget] = useState<{
    userId: string;
    userName: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      await fetchStudyGroupDetail(groupId);
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [fetchStudyGroupDetail, groupId]);

  const infoMemberIdsKey = useMemo(
    () =>
      (group?.members || [])
        .map((m) => m.userId)
        .sort()
        .join(","),
    [group?.members]
  );

  useEffect(() => {
    if (!infoMemberIdsKey || isOffline) return;
    refreshPresence(infoMemberIdsKey.split(","));
  }, [infoMemberIdsKey, isOffline, refreshPresence]);

  const inviteUrl = group?.inviteCode
    ? `${getShareBaseUrl()}/#/groups?code=${group.inviteCode}`
    : "";

  useEffect(() => {
    if (!inviteUrl) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(inviteUrl, { width: 220, margin: 1 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(""));
  }, [inviteUrl]);

  if (loading) return <CardListSkeleton cards={3} />;
  if (!group) {
    return (
      <PageHeader
        title={isFr ? "Groupe introuvable" : "Study group not found"}
        onBack={goBack}
      />
    );
  }

  const canManage =
    isAdminRole(state.user.role) ||
    group.myRole === "owner" ||
    group.myRole === "admin";
  const canDelete =
    isAdminRole(state.user.role) || group.myRole === "owner";

  const copyCode = () => {
    if (!group.inviteCode) return;
    navigator.clipboard
      ?.writeText(group.inviteCode)
      .then(() => {
        setCopiedCode(true);
        showToast(isFr ? "Code d'invitation copié !" : "Invite code copied!", "success");
        window.setTimeout(() => setCopiedCode(false), 2000);
      })
      .catch(() => {});
  };

  const whatsappShareUrl = group.inviteCode
    ? `https://wa.me/?text=${encodeURIComponent(
        isFr
          ? `Rejoins notre groupe d'étude "${group.name}" sur MINDORA avec le code ${group.inviteCode} : ${inviteUrl}`
          : `Join our MINDORA study group "${group.name}" using code ${group.inviteCode}: ${inviteUrl}`
      )}`
    : "";

  const handleDelete = async () => {
    setDeletingGroup(true);
    const ok = await deleteStudyGroup(group.id);
    setDeletingGroup(false);
    setConfirmDeleteGroup(false);
    if (ok) navigate("/groups");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={group.name}
        subtitle={`${group.subject} · ${group.level} · ${group.language} · ${group.memberCount} ${
          isFr ? "membres" : "members"
        }`}
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => navigate(`/groups/${group.id}`)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{isFr ? "Ouvrir le salon" : "Open Chat"}</span>
          </button>
        }
      />

      {group.coverImageUrl && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-800">
          <img
            src={group.coverImageUrl}
            alt={group.name}
            referrerPolicy="no-referrer"
            className="h-44 w-full object-cover"
          />
        </div>
      )}

      {/* Overview & Rules */}
      <MindoraCard className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          {group.isOfficial && (
            <>
              <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                <Shield className="h-3.5 w-3.5" />
                {s.social.official}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{group.visibility === "private" ? (isFr ? "Groupe privé" : "Private Group") : isFr ? "Groupe public" : "Public Group"}</span>
          {group.createdByName && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {isFr ? "Créé par" : "Created by"} {group.createdByName}
              </span>
            </>
          )}
        </div>

        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          {group.description}
        </p>

        {group.rules && (
          <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
            <h2 className="text-xs font-bold text-slate-700 dark:text-slate-200">
              {s.social.rules}
            </h2>
            <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {group.rules}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleJoinGroup(group.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
                group.joined
                  ? "border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  : "border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              {group.joined ? (
                <>
                  <UserMinus className="h-3.5 w-3.5" />
                  <span>{isFr ? "Quitter le groupe" : "Leave Group"}</span>
                </>
              ) : (
                <span>{isFr ? "Rejoindre le groupe" : "Join Group"}</span>
              )}
            </button>

            {canDelete && (
              <button
                type="button"
                onClick={() => setConfirmDeleteGroup(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{s.common.delete}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setReportGroupOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-amber-300 hover:text-amber-700 dark:border-[#2D3748] dark:text-[#94A3B8]"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>{isFr ? "Signaler le groupe" : "Report Group"}</span>
            </button>
          </div>

          {group.joined && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {isFr ? "Alertes :" : "Alerts:"}
              </span>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
                {(
                  [
                    { id: "all" as const, label: isFr ? "Toutes" : "All" },
                    { id: "mentions" as const, label: "Mentions" },
                    { id: "muted" as const, label: isFr ? "Muet" : "Muted" },
                  ]
                ).map((pref) => {
                  const active = (group.myNotificationPref || "all") === pref.id;
                  return (
                    <button
                      key={pref.id}
                      type="button"
                      onClick={() => updateGroupPreference(group.id, pref.id)}
                      className={`min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        active
                          ? "bg-white text-indigo-600 shadow-xs dark:bg-[#1E2433] dark:text-[#818CF8]"
                          : "text-slate-600 dark:text-[#94A3B8]"
                      }`}
                    >
                      {pref.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </MindoraCard>

      {/* Invite Code & QR Card */}
      {(group.joined || canManage) && (
        <MindoraCard className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
                <QrCode className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>{s.social.inviteFriends}</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {isFr
                  ? "Partagez ce code ou ce QR code pour inviter vos camarades."
                  : "Share this invite code or QR code to bring classmates into the group."}
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => generateGroupInvite(group.id, true)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{isFr ? "Nouveau code" : "Regenerate"}</span>
              </button>
            )}
          </div>

          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            {qrDataUrl && (
              <div className="rounded-xl border border-slate-200 bg-white p-2 dark:border-slate-700">
                <img src={qrDataUrl} alt="Group QR Code" className="h-32 w-32" />
              </div>
            )}

            <div className="flex-1 space-y-3">
              {group.inviteCode ? (
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
                  <span className="flex-1 font-mono text-sm font-bold tracking-wider text-slate-900 dark:text-white">
                    {group.inviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={copyCode}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-600 shadow-xs hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-400"
                  >
                    {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedCode ? (isFr ? "Copié" : "Copied") : isFr ? "Copier" : "Copy"}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => generateGroupInvite(group.id)}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {isFr ? "Générer un code d'invitation" : "Generate Invite Code"}
                </button>
              )}

              {whatsappShareUrl && (
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{isFr ? "Partager sur WhatsApp" : "Share via WhatsApp"}</span>
                </a>
              )}
            </div>
          </div>
        </MindoraCard>
      )}

      {/* Members Directory & Moderation */}
      <MindoraCard className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {s.social.members} (<span className="tabular-nums">{group.members?.length ?? group.memberCount}</span>)
          </h2>
        </div>

        {!group.members || group.members.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isFr ? "Aucun membre répertorié pour l'instant." : "No members listed yet."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {group.members.map((member) => {
              const isOwner = member.role === "owner";
              const isGroupAdmin = member.role === "admin";
              const isMe = member.userId === state.user.id;
              const live = presenceMap[member.userId];
              const isOnline = live ? live.isOnline : member.isOnline;
              const lastSeenAt = live?.lastSeenAt ?? member.lastSeenAt;

              return (
                <div
                  key={member.userId}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/users/${member.userId}`)}
                    className="flex items-center gap-3 text-left hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    <div className="relative shrink-0">
                      {member.avatarUrl ? (
                        <img
                          src={member.avatarUrl}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {member.initials}
                        </div>
                      )}
                      <PresenceDot
                        isOnline={isOnline}
                        className="absolute -bottom-0.5 -right-0.5"
                      />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {member.name} {isMe ? (isFr ? "(Vous)" : "(You)") : ""}
                        </p>
                        <span
                          className={`text-[11px] font-medium ${
                            isOnline
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          {formatPresenceLabel(isOnline, lastSeenAt, isFr)}
                        </span>
                      </div>
                      <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                            <Crown className="h-3 w-3" />
                            {isFr ? "Fondateur" : "Owner"}
                          </span>
                        ) : isGroupAdmin ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                            <Shield className="h-3 w-3" />
                            Admin
                          </span>
                        ) : (
                          <span>{isFr ? "Membre" : "Member"}</span>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{member.joinedAt}</span>
                      </p>
                    </div>
                  </button>

                  {!isMe && (
                    <div className="flex flex-wrap items-center gap-2">
                      {!(state.user.blockedUserIds || []).includes(member.userId) && (
                        <button
                          type="button"
                          onClick={() =>
                            setBlockMemberTarget({
                              userId: member.userId,
                              userName: member.name,
                            })
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-rose-300 hover:text-rose-600 dark:border-[#2D3748] dark:text-[#94A3B8]"
                        >
                          <Ban className="h-3 w-3" />
                          <span>{isFr ? "Bloquer" : "Block"}</span>
                        </button>
                      )}
                      {canManage && !isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              promoteGroupMember(
                                group.id,
                                member.userId,
                                isGroupAdmin ? "member" : "admin"
                              )
                            }
                            className="min-h-[34px] rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            {isGroupAdmin
                              ? isFr
                                ? "Rétrograder"
                                : "Demote"
                              : isFr
                                ? "Nommer admin"
                                : "Make Admin"}
                          </button>
                          <button
                            type="button"
                            onClick={() => banGroupMember(group.id, member.userId)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          >
                            <Ban className="h-3 w-3" />
                            <span>{isFr ? "Exclure" : "Ban"}</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </MindoraCard>

      <ReportContentSheet
        open={reportGroupOpen}
        onClose={() => setReportGroupOpen(false)}
        targetType="group"
        targetId={group.id}
        previewText={group.name}
      />

      <BlockUserConfirmSheet
        open={Boolean(blockMemberTarget)}
        onClose={() => setBlockMemberTarget(null)}
        userId={blockMemberTarget?.userId || ""}
        userName={blockMemberTarget?.userName || ""}
      />

      <ConfirmActionModal
        open={confirmDeleteGroup}
        onClose={() => {
          if (!deletingGroup) setConfirmDeleteGroup(false);
        }}
        onConfirm={handleDelete}
        busy={deletingGroup}
        title={isFr ? "Supprimer ce groupe d'étude ?" : "Delete this study group?"}
        description={
          isFr
            ? `Le groupe « ${group.name} », son historique de messages et les accès associés seront supprimés.`
            : `Study group "${group.name}", its message history, and member access will be permanently deleted.`
        }
        confirmLabel={s.common.delete}
        cancelLabel={s.common.cancel}
      />
    </div>
  );
};

export const AdminStudyGroupsView: React.FC = () => {
  const {
    state,
    goBack,
    navigate,
    fetchStudyGroups,
    createStudyGroup,
    updateStudyGroup,
    deleteStudyGroup,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const s = tStrings(state.language);

  const [name, setName] = useState("");
  const [subject, setSubject] = useState(
    state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [level, setLevel] = useState("Terminale");
  const [language, setLanguage] = useState<AppLanguage>(state.language);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const [editingGroup, setEditingGroup] = useState<StudyGroup | null>(null);
  const [confirmDeleteAdminGroup, setConfirmDeleteAdminGroup] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deletingAdminGroup, setDeletingAdminGroup] = useState(false);

  useEffect(() => {
    fetchStudyGroups();
  }, [fetchStudyGroups]);

  if (!isAdminRole(state.user.role)) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={isFr ? "Accès restreint" : "Admin Access Required"}
          onBack={goBack}
        />
        <EmptyState
          illustration="groups"
          title={isFr ? "Réservé aux administrateurs" : "Administrators Only"}
          description={
            isFr
              ? "Seuls les comptes administrateurs peuvent gérer les groupes officiels MINDORA."
              : "Only administrator accounts can manage official MINDORA study groups."
          }
          action={
            <button
              type="button"
              onClick={() => navigate("/groups")}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {isFr ? "Retour aux groupes" : "Back to Groups"}
            </button>
          }
        />
      </div>
    );
  }

  const handleSubmitOfficial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    const created = await createStudyGroup({
      name: name.trim(),
      subject,
      level: level.trim() || "General",
      language,
      visibility,
      description: description.trim(),
      rules: rules.trim() || undefined,
      coverImageUrl: coverImageUrl.trim() || undefined,
      isOfficial: true,
    });
    setSaving(false);
    if (created) {
      setName("");
      setDescription("");
      setRules("");
      setCoverImageUrl("");
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup) return;
    await updateStudyGroup(editingGroup.id, {
      name: editingGroup.name,
      description: editingGroup.description,
      rules: editingGroup.rules,
      visibility: editingGroup.visibility,
    });
    setEditingGroup(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isFr ? "Console Groupes Officiels" : "Official Study Groups Console"}
        subtitle={
          isFr
            ? "Créez, modérez et organisez les communautés officielles MINDORA."
            : "Create, edit, and moderate official MINDORA communities."
        }
        onBack={goBack}
      />

      <MindoraCard>
        <form onSubmit={handleSubmitOfficial} className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-slate-900 dark:text-white">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>
              {isFr ? "Nouveau groupe officiel" : "Create Official Study Group"}
            </span>
          </h2>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              enterKeyHint="next"
              required
              minLength={3}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isFr ? "Nom officiel du groupe" : "Official group name"}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
            <BottomSheetPicker
              sheetTitle={isFr ? "Matière" : "Subject"}
              searchable
              searchPlaceholder={isFr ? "Rechercher..." : "Search..."}
              value={subject}
              options={state.settings.mergedSubjects.map((sub) => ({
                value: sub,
                label: sub,
              }))}
              onSelect={(val) => setSubject(val)}
              buttonClassName="mt-0 min-h-[44px]"
            />
            <input
              type="text"
              enterKeyHint="next"
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              placeholder={isFr ? "Niveau" : "Level"}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
            <BottomSheetPicker
              sheetTitle={isFr ? "Langue" : "Language"}
              value={language}
              options={[
                { value: AppLanguage.EN, label: "English" },
                { value: AppLanguage.FR, label: "Français" },
              ]}
              onSelect={(val) => setLanguage(val as AppLanguage)}
              buttonClassName="mt-0 min-h-[44px]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              enterKeyHint="next"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={isFr ? "Description du programme..." : "Curriculum description..."}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
            <input
              type="text"
              enterKeyHint="done"
              value={rules}
              onChange={(e) => setRules(e.target.value)}
              placeholder={isFr ? "Règles du groupe (optionnel)" : "Community rules (optional)"}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="w-44">
              <BottomSheetPicker
                sheetTitle={isFr ? "Visibilité" : "Visibility"}
                value={visibility}
                options={[
                  { value: "public", label: isFr ? "Public" : "Public" },
                  { value: "private", label: isFr ? "Privé" : "Private" },
                ]}
                onSelect={(val) => setVisibility(val as "public" | "private")}
                buttonClassName="mt-0 min-h-[44px] text-xs font-semibold"
              />
            </div>
            <button
              type="submit"
              disabled={saving || name.trim().length < 3}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>{saving ? s.common.loading : isFr ? "Créer groupe officiel" : "Create Official Group"}</span>
            </button>
          </div>
        </form>
      </MindoraCard>

      <div className="space-y-3">
        {state.studyGroups.length === 0 ? (
          <EmptyState
            illustration="groups"
            title={s.social.groupsEmptyAdmin}
            description={
              isFr
                ? "Utilisez le formulaire ci-dessus pour créer le premier groupe officiel."
                : "Use the form above to publish the first official group."
            }
          />
        ) : (
          state.studyGroups.map((g) => (
            <MindoraCard
              key={g.id}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {g.isOfficial && (
                    <>
                      <span className="text-indigo-600 dark:text-indigo-400">
                        {s.social.official}
                      </span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>{g.subject}</span>
                  <span aria-hidden="true">·</span>
                  <span>{g.level}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {g.memberCount} {isFr ? "membres" : "members"}
                  </span>
                </div>
                <p className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                  {g.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{g.description}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingGroup(g)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {isFr ? "Modifier" : "Edit"}
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/groups/${g.id}`)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400"
                >
                  {isFr ? "Ouvrir" : "Open"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAdminGroup({ id: g.id, name: g.name })}
                  className="min-h-[44px] rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
                >
                  {s.common.delete}
                </button>
              </div>
            </MindoraCard>
          ))
        )}
      </div>

      <ModalContainer
        open={Boolean(editingGroup)}
        onClose={() => setEditingGroup(null)}
        title={isFr ? "Modifier le groupe" : "Edit Study Group"}
        maxWidthClass="max-w-md"
      >
        {editingGroup && (
          <>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {isFr ? "Modifier le groupe" : "Edit Study Group"}
              </h3>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setEditingGroup(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={editingGroup.name}
                onChange={(e) =>
                  setEditingGroup({ ...editingGroup, name: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <textarea
                rows={2}
                value={editingGroup.description}
                onChange={(e) =>
                  setEditingGroup({ ...editingGroup, description: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <textarea
                rows={2}
                value={editingGroup.rules || ""}
                onChange={(e) =>
                  setEditingGroup({ ...editingGroup, rules: e.target.value })
                }
                placeholder={s.social.rules}
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingGroup(null)}
                  className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
                >
                  {s.common.cancel}
                </button>
                <button
                  type="submit"
                  className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  {s.common.save}
                </button>
              </div>
            </form>
          </>
        )}
      </ModalContainer>

      <ConfirmActionModal
        open={Boolean(confirmDeleteAdminGroup)}
        onClose={() => {
          if (!deletingAdminGroup) setConfirmDeleteAdminGroup(null);
        }}
        onConfirm={async () => {
          if (!confirmDeleteAdminGroup) return;
          setDeletingAdminGroup(true);
          await deleteStudyGroup(confirmDeleteAdminGroup.id);
          setDeletingAdminGroup(false);
          setConfirmDeleteAdminGroup(null);
        }}
        busy={deletingAdminGroup}
        title={isFr ? "Supprimer ce groupe ?" : "Delete this group?"}
        description={
          confirmDeleteAdminGroup
            ? isFr
              ? `Le groupe « ${confirmDeleteAdminGroup.name} » sera supprimé définitivement.`
              : `Group "${confirmDeleteAdminGroup.name}" will be permanently deleted.`
            : ""
        }
        confirmLabel={s.common.delete}
        cancelLabel={s.common.cancel}
      />
    </div>
  );
};
