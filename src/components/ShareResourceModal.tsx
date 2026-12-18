import React, { useMemo, useState } from "react";
import { Check, Globe, Loader2, Search, Send, Users, UserCheck, X } from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, CommunityResourceType } from "../types/mindora";
import { ModalContainer } from "./MindoraComponents";

export type ShareableResourceType = "document" | "past_paper" | "flashcard_deck";

interface ShareResourceModalProps {
  open: boolean;
  onClose: () => void;
  resourceType: ShareableResourceType;
  resourceId: string;
  resourceTitle: string;
  resourceSubtitle?: string;
}

export const ShareResourceModal: React.FC<ShareResourceModalProps> = ({
  open,
  onClose,
  resourceType,
  resourceId,
  resourceTitle,
  resourceSubtitle,
}) => {
  const { state, shareResourceToPeers, createCommunityPost } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const [publishingPublic, setPublishingPublic] = useState(false);

  const [tab, setTab] = useState<"friends" | "groups">("friends");
  const [query, setQuery] = useState("");
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);

  const friendsList = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.friends.filter((f) =>
      !q || f.name.toLowerCase().includes(q) || f.educationSystem.toLowerCase().includes(q)
    );
  }, [query, state.friends]);

  const joinedGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.studyGroups.filter(
      (g) =>
        g.joined &&
        !g.suspended &&
        (!q || g.name.toLowerCase().includes(q) || g.subject.toLowerCase().includes(q))
    );
  }, [query, state.studyGroups]);

  const toggleFriend = (id: string) => {
    setSelectedFriends((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleGroup = (id: string) => {
    setSelectedGroups((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const totalSelected = selectedFriends.length + selectedGroups.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalSelected === 0 || sending) return;
    setSending(true);
    const ok = await shareResourceToPeers({
      resourceType,
      resourceId,
      friendIds: selectedFriends,
      groupIds: selectedGroups,
      note: note.trim() || undefined,
    });
    setSending(false);
    if (ok) {
      setSelectedFriends([]);
      setSelectedGroups([]);
      setNote("");
      onClose();
    }
  };

  const typeBadge =
    resourceType === "past_paper"
      ? isFr
        ? "Annale PDF"
        : "Past Paper"
      : resourceType === "flashcard_deck"
        ? isFr
          ? "Paquet Flashcards"
          : "Flashcard Deck"
        : isFr
          ? "Document"
          : "Document";

  return (
    <ModalContainer
      open={open}
      onClose={onClose}
      title={isFr ? "Partager avec un ami ou groupe" : "Share with Friends or Groups"}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[82dvh] flex-col gap-4">
        <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-[#2D3748]">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-[#818CF8]">
              {typeBadge}
            </p>
            <h3 className="truncate font-display text-base font-bold text-slate-900 dark:text-white">
              {resourceTitle}
            </h3>
            {resourceSubtitle && (
              <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8]">
                {resourceSubtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? "Fermer" : "Close"}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Target Tab Selector (Zero <select>) */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab("friends")}
            className={`btn-interactive inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
              tab === "friends"
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-[#818CF8]"
                : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#CBD5E1]"
            }`}
          >
            <UserCheck className="h-4 w-4" />
            <span>
              {isFr ? "Amis" : "Friends"} ({selectedFriends.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab("groups")}
            className={`btn-interactive inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition ${
              tab === "groups"
                ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-[#818CF8]"
                : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#CBD5E1]"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>
              {isFr ? "Groupes" : "Groups"} ({selectedGroups.length})
            </span>
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === "friends"
                ? isFr
                  ? "Rechercher un ami..."
                  : "Search friends..."
                : isFr
                  ? "Rechercher un groupe rejoint..."
                  : "Search joined groups..."
            }
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
        </div>

        {/* Scrollable Selectable List */}
        <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
          {tab === "friends" ? (
            friendsList.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                {isFr
                  ? "Aucun ami accepté pour le moment. Ajoutez des camarades depuis Messages ou Classement."
                  : "No accepted friends yet. Add classmates from Messages or Leaderboard."}
              </p>
            ) : (
              friendsList.map((f) => {
                const picked = selectedFriends.includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => toggleFriend(f.id)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition ${
                      picked
                        ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                        : "border-slate-200 bg-white hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {f.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                        {f.level} · {f.educationSystem}
                      </p>
                    </div>
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
                        picked
                          ? "border-indigo-600 bg-indigo-600 text-white"
                          : "border-slate-300 dark:border-slate-600"
                      }`}
                    >
                      {picked && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })
            )
          ) : joinedGroups.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
              {isFr
                ? "Vous n'avez rejoint aucun groupe d'étude actif."
                : "You have not joined any active study groups yet."}
            </p>
          ) : (
            joinedGroups.map((g) => {
              const picked = selectedGroups.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => toggleGroup(g.id)}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition ${
                    picked
                      ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                      : "border-slate-200 bg-white hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824]"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {g.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-[#94A3B8]">
                      {g.subject} · {g.memberCount} {isFr ? "membres" : "members"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${
                      picked
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-300 dark:border-slate-600"
                    }`}
                  >
                    {picked && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Optional Note */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {isFr ? "Message d'accompagnement (optionnel)" : "Note (optional)"}
          </label>
          <input
            type="text"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              isFr
                ? "Ex: Regardez l'exercice 2 pour la révision de demain..."
                : "e.g. Check exercise 2 for tomorrow's revision..."
            }
            className="mt-1 min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
          <button
            type="button"
            disabled={publishingPublic || sending}
            onClick={async () => {
              setPublishingPublic(true);
              const mappedType: CommunityResourceType =
                resourceType === "flashcard_deck"
                  ? "deck"
                  : resourceType === "past_paper"
                    ? "paper"
                    : "document";
              const post = await createCommunityPost({
                resourceType: mappedType,
                resourceId,
                subject: resourceSubtitle?.split("·")[0]?.trim() || state.user.subjects[0] || "General",
                title: resourceTitle,
                summary:
                  note.trim() ||
                  (isFr
                    ? `Ressource partagée : ${resourceTitle}`
                    : `Shared resource: ${resourceTitle}`),
              });
              setPublishingPublic(false);
              if (post) onClose();
            }}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            {publishingPublic ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Globe className="h-3.5 w-3.5" />
            )}
            <span>{isFr ? "Publier à la communauté" : "Post to Community"}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
            >
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={totalSelected === 0 || sending}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>
                {isFr
                  ? `Envoyer (${totalSelected})`
                  : `Send (${totalSelected})`}
              </span>
            </button>
          </div>
        </div>
      </form>
    </ModalContainer>
  );
};
