import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Ban,
  Flag,
  MessageCircle,
  Search,
  ShieldCheck,
  Swords,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AppLanguage,
  DirectConversation,
  DirectMessage,
  PeerProfileSummary,
} from "../types/mindora";
import { tStrings } from "../i18n/translations";
import {
  EmptyState,
  MindoraCard,
  PageHeader,
  PaginationBar,
  PullToRefresh,
} from "../components/MindoraComponents";
import { ChatSkeleton, DmSkeleton } from "../components/Skeletons";
import { ChatComposer, ChatMessageList, UnifiedChatMessage } from "../components/ChatWidgets";
import { BlockUserConfirmSheet, ReportContentSheet } from "../components/ReportAndBlockModals";
import { getAccessToken } from "../utils/authStorage";
import { resolveWsUrl } from "../utils/apiBase";
import { createReconnectingSocket } from "../utils/useReconnectingWebSocket";

function mapDirectMessages(messages: DirectMessage[], myUserId: string): UnifiedChatMessage[] {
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
    timestamp: m.timestamp,
    isMe: m.isMe || m.senderId === myUserId,
    isReadByPeer: Boolean(m.readAt),
  }));
}

export const MessagesHubView: React.FC = () => {
  const {
    state,
    navigate,
    searchPeers,
    toggleFriendPeer,
    startOrOpenDmConversation,
    refreshDirectConversations,
    createBattle,
  } = useMindora();

  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [tab, setTab] = useState<"chats" | "peers">("chats");
  const [peerQuery, setPeerQuery] = useState("");
  const [peers, setPeers] = useState<PeerProfileSummary[]>([]);
  const [loadingPeers, setLoadingPeers] = useState(false);
  const [chatsPage, setChatsPage] = useState(1);
  const CHATS_PAGE_SIZE = 15;

  useEffect(() => {
    refreshDirectConversations();
  }, [refreshDirectConversations]);

  const loadPeers = useCallback(
    async (q: string) => {
      setLoadingPeers(true);
      const list = await searchPeers(q);
      setPeers(list);
      setLoadingPeers(false);
    },
    [searchPeers]
  );

  useEffect(() => {
    if (tab === "peers") {
      loadPeers(peerQuery);
    }
  }, [loadPeers, peerQuery, tab]);

  const handleOpenChat = async (peerId: string) => {
    const conv = await startOrOpenDmConversation(peerId);
    if (conv) navigate(`/messages/${conv.id}`);
  };

  const handleToggleFriend = async (peerId: string) => {
    const nowFriend = await toggleFriendPeer(peerId);
    setPeers((prev) =>
      prev.map((p) => (p.id === peerId ? { ...p, isFriend: nowFriend } : p))
    );
  };

  const blockedSet = new Set(state.user.blockedUserIds || []);
  const visibleConversations = state.directConversations.filter(
    (c) => !blockedSet.has(c.peer.id)
  );
  const paginatedConversations = visibleConversations.slice(
    (chatsPage - 1) * CHATS_PAGE_SIZE,
    chatsPage * CHATS_PAGE_SIZE
  );
  const visiblePeers = peers.filter((p) => !blockedSet.has(p.id));

  const handleChallengePeer = async (peerId: string) => {
    const defaultSubject = state.user.subjects[0] || "Mathematics";
    const battle = await createBattle(peerId, defaultSubject);
    if (battle) navigate(`/battles/${battle.id}`);
  };

  return (
    <PullToRefresh onRefresh={refreshDirectConversations} className="space-y-6">
      <PageHeader
        title={s.social.messagesTitle}
        subtitle={s.social.messagesSub}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/groups")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
            >
              <Users className="h-3.5 w-3.5" />
              <span>{s.learn.studyGroups}</span>
            </button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-[#2D3748] dark:bg-[#131824]">
          <button
            type="button"
            onClick={() => setTab("chats")}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              tab === "chats"
                ? "bg-white text-slate-900 shadow-xs dark:bg-[#1E2433] dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white"
            }`}
          >
            {isFr ? "Discussions" : "Chats"}
          </button>
          <button
            type="button"
            onClick={() => setTab("peers")}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              tab === "peers"
                ? "bg-white text-slate-900 shadow-xs dark:bg-[#1E2433] dark:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-[#94A3B8] dark:hover:text-white"
            }`}
          >
            {s.social.findPeers}
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>
            {isFr
              ? "Numéros & e-mails masqués"
              : "Phone & email hidden by default"}
          </span>
        </span>
      </div>

      {tab === "chats" ? (
        visibleConversations.length === 0 ? (
          <EmptyState
            illustration="dm"
            title={s.social.noConversations}
            description={s.social.noConversationsSub}
            action={
              <button
                type="button"
                onClick={() => setTab("peers")}
                className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {s.social.findPeers}
              </button>
            }
          />
        ) : (
          <div className="space-y-3">
            {paginatedConversations.map((conv) => (
              <MindoraCard
                key={conv.id}
                onClick={() => navigate(`/messages/${conv.id}`)}
                className="flex items-center justify-between gap-4"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/users/${conv.peer.id}`);
                    }}
                    className="shrink-0 rounded-2xl focus:outline-none"
                    title={isFr ? "Voir le profil" : "View profile"}
                  >
                    {conv.peer.avatarUrl ? (
                      <img
                        src={conv.peer.avatarUrl}
                        alt={conv.peer.name}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-sm font-bold text-white">
                        {conv.peer.initials}
                      </div>
                    )}
                  </button>
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/users/${conv.peer.id}`);
                      }}
                      className="block max-w-full truncate text-left font-display text-sm font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                    >
                      {conv.peer.name}
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {conv.peer.level} · {conv.peer.educationSystem}
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300">
                      {conv.lastMessage
                        ? conv.lastMessage.deletedAt
                          ? isFr
                            ? "Message supprimé"
                            : "Message deleted"
                          : conv.lastMessage.content ||
                            conv.lastMessage.mediaName ||
                            `[${conv.lastMessage.messageType}]`
                        : isFr
                          ? "Démarrez la discussion..."
                          : "Start the conversation..."}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                    {conv.lastMessage?.timestamp || conv.lastMessageAt.slice(0, 10)}
                  </span>
                  {conv.unreadCount > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold text-white tabular-nums">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
              </MindoraCard>
            ))}
            <PaginationBar
              page={chatsPage}
              pageSize={CHATS_PAGE_SIZE}
              totalItems={visibleConversations.length}
              onPageChange={setChatsPage}
            />
          </div>
        )
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              enterKeyHint="search"
              value={peerQuery}
              onChange={(e) => setPeerQuery(e.target.value)}
              placeholder={s.social.searchPeersPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {loadingPeers ? (
            <DmSkeleton />
          ) : visiblePeers.length === 0 ? (
            <EmptyState
              illustration="groups"
              title={isFr ? "Aucun pair trouvé" : "No classmates found"}
              description={
                isFr
                  ? "Aucun autre élève vérifié ne correspond à votre recherche pour le moment."
                  : "No verified peer accounts match your search yet."
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visiblePeers.map((peer) => (
                <MindoraCard key={peer.id} className="flex flex-col justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => navigate(`/users/${peer.id}`)}
                    className="flex items-start gap-3 text-left"
                  >
                    {peer.avatarUrl ? (
                      <img
                        src={peer.avatarUrl}
                        alt={peer.name}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 shrink-0 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {peer.initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display text-base font-bold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400">
                        {peer.name}
                      </h3>
                      <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        {peer.level} · {peer.educationSystem} · {peer.country}
                      </p>
                      {peer.bio && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                          {peer.bio}
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleToggleFriend(peer.id)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                        peer.isFriend
                          ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      {peer.isFriend ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>{isFr ? "Ami(e)" : "Friend"}</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>{isFr ? "Ajouter" : "Add Friend"}</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleChallengePeer(peer.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                      >
                        <Swords className="h-3.5 w-3.5" />
                        <span>{isFr ? "Défier" : "Challenge"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenChat(peer.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>{isFr ? "Écrire" : "Chat"}</span>
                      </button>
                    </div>
                  </div>
                </MindoraCard>
              ))}
            </div>
          )}
        </div>
      )}
    </PullToRefresh>
  );
};

export const DmChatView: React.FC<{ conversationId: string }> = ({ conversationId }) => {
  const {
    state,
    goBack,
    navigate,
    fetchDmMessages,
    sendDmMessage,
    editDmMessage,
    deleteDmMessage,
    markDmConversationRead,
    uploadMediaFile,
    createBattle,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const [conversation, setConversation] = useState<DirectConversation | null>(
    () => state.directConversations.find((c) => c.id === conversationId) || null
  );
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyTo, setReplyTo] = useState<UnifiedChatMessage | null>(null);
  const [peerTyping, setPeerTyping] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    targetType: "dm_message" | "user";
    targetId: string;
    previewText?: string;
  } | null>(null);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const res = await fetchDmMessages(conversationId);
      if (active && res) {
        setConversation(res.conversation);
        setMessages(res.messages);
        markDmConversationRead(conversationId);
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [conversationId, fetchDmMessages, markDmConversationRead]);

  useEffect(() => {
    const tok = getAccessToken();
    const qs = tok ? `?token=${encodeURIComponent(tok)}` : "";
    const handle = createReconnectingSocket({
      url: resolveWsUrl(`/api/dm/${conversationId}/ws${qs}`),
      onOpen: (ws) => {
        wsRef.current = ws;
      },
      onReconnect: async () => {
        const res = await fetchDmMessages(conversationId);
        if (res) {
          setConversation(res.conversation);
          setMessages(res.messages);
          markDmConversationRead(conversationId);
        }
      },
      onMessage: (ev) => {
        try {
          const packet = JSON.parse(String(ev.data)) as {
            event: string;
            payload: Record<string, unknown>;
          };
          if (packet.event === "dm:created" && packet.payload?.message) {
            const incoming = packet.payload.message as DirectMessage;
            const normalized = { ...incoming, isMe: incoming.senderId === state.user.id };
            setMessages((prev) =>
              prev.some((m) => m.id === normalized.id)
                ? prev.map((m) => (m.id === normalized.id ? normalized : m))
                : [...prev, normalized]
            );
            if (incoming.senderId !== state.user.id) {
              markDmConversationRead(conversationId);
            }
          } else if (packet.event === "dm:updated" && packet.payload?.message) {
            const updated = packet.payload.message as DirectMessage;
            const normalized = { ...updated, isMe: updated.senderId === state.user.id };
            setMessages((prev) => prev.map((m) => (m.id === normalized.id ? normalized : m)));
          } else if (packet.event === "dm:deleted" && packet.payload?.messageId) {
            const msgId = String(packet.payload.messageId);
            const deletedAt = String(packet.payload.deletedAt || new Date().toISOString());
            setMessages((prev) =>
              prev.map((m) => (m.id === msgId ? { ...m, content: "", deletedAt } : m))
            );
          } else if (packet.event === "dm:read" && packet.payload?.readAt) {
            const readerId = String(packet.payload.readerId || "");
            const readAt = String(packet.payload.readAt);
            if (readerId !== state.user.id) {
              setMessages((prev) =>
                prev.map((m) => (m.senderId === state.user.id ? { ...m, readAt } : m))
              );
            }
          } else if (packet.event === "typing:start") {
            const uid = String(packet.payload?.userId || "");
            const uname = String(packet.payload?.userName || "");
            if (uid && uid !== state.user.id) setPeerTyping(uname || "Peer");
          } else if (packet.event === "typing:stop") {
            const uid = String(packet.payload?.userId || "");
            if (uid && uid !== state.user.id) setPeerTyping(null);
          }
        } catch {
          // Ignore malformed WS frame
        }
      },
    });

    return () => {
      handle.close();
      wsRef.current = null;
    };
  }, [conversationId, fetchDmMessages, markDmConversationRead, state.user.id]);

  if (loading) return <ChatSkeleton />;
  if (!conversation) {
    return (
      <PageHeader
        title={isFr ? "Conversation introuvable" : "Conversation not found"}
        onBack={goBack}
      />
    );
  }

  const blockedSet = new Set(state.user.blockedUserIds || []);
  const visibleMessages = messages.filter(
    (m) => m.senderId === state.user.id || !blockedSet.has(m.senderId)
  );
  const unified = mapDirectMessages(visibleMessages, state.user.id);

  const handleTypingChange = (isTyping: boolean) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ event: isTyping ? "typing:start" : "typing:stop" }));
  };

  const handleChallenge = async () => {
    const subject = state.user.subjects[0] || "Mathematics";
    const battle = await createBattle(conversation.peer.id, subject);
    if (battle) navigate(`/battles/${battle.id}`);
  };

  return (
    <div className="flex h-[calc(100dvh-9rem)] flex-col md:h-[calc(100dvh-4rem)]">
      <PageHeader
        title={conversation.peer.name}
        subtitle={`${conversation.peer.level} · ${conversation.peer.educationSystem} · ${conversation.peer.country}`}
        onBack={goBack}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate(`/users/${conversation.peer.id}`)}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <span>{isFr ? "Profil" : "Profile"}</span>
            </button>
            <button
              type="button"
              onClick={handleChallenge}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <Swords className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isFr ? "Défier au Quiz" : "Quiz Battle"}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setReportTarget({
                  targetType: "user",
                  targetId: conversation.peer.id,
                  previewText: conversation.peer.name,
                })
              }
              title={isFr ? "Signaler cet utilisateur" : "Report user"}
              aria-label={isFr ? "Signaler cet utilisateur" : "Report user"}
              className="btn-interactive inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-amber-600 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#94A3B8]"
            >
              <Flag className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setBlockModalOpen(true)}
              title={isFr ? "Bloquer cet utilisateur" : "Block user"}
              aria-label={isFr ? "Bloquer cet utilisateur" : "Block user"}
              className="btn-interactive inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:bg-[#131824] dark:text-rose-400"
            >
              <Ban className="h-4 w-4" />
            </button>
          </div>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-[#2D3748] dark:bg-[#131824]">
        <ChatMessageList
          messages={unified}
          language={state.language}
          typingUsers={peerTyping ? [peerTyping] : []}
          emptyText={
            isFr
              ? `Dites bonjour à ${conversation.peer.name} pour réviser ensemble !`
              : `Say hello to ${conversation.peer.name} and start revising together!`
          }
          onReply={(m) => setReplyTo(m)}
          onEdit={async (msgId, nextContent) => {
            const updated = await editDmMessage(conversationId, msgId, nextContent);
            if (updated) {
              setMessages((prev) => prev.map((m) => (m.id === msgId ? updated : m)));
            }
          }}
          onDelete={async (msgId) => {
            const ok = await deleteDmMessage(conversationId, msgId);
            if (ok) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === msgId ? { ...m, content: "", deletedAt: new Date().toISOString() } : m
                )
              );
            }
          }}
          onReport={(m) =>
            setReportTarget({
              targetType: "dm_message",
              targetId: m.id,
              previewText: m.content || m.mediaName || m.senderName,
            })
          }
          onBlockUser={() => setBlockModalOpen(true)}
        />

        <ChatComposer
          language={state.language}
          placeholder={
            isFr ? "Écrire un message privé..." : "Send a direct study message..."
          }
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onUploadMedia={uploadMediaFile}
          onSend={async (input) => {
            const sent = await sendDmMessage(conversationId, input);
            if (sent) {
              setMessages((prev) =>
                prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
              );
            }
          }}
          onTypingChange={handleTypingChange}
        />
      </div>

      <ReportContentSheet
        open={Boolean(reportTarget)}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.targetType || "dm_message"}
        targetId={reportTarget?.targetId || ""}
        parentId={reportTarget?.targetType === "dm_message" ? conversationId : undefined}
        previewText={reportTarget?.previewText}
      />

      <BlockUserConfirmSheet
        open={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        userId={conversation.peer.id}
        userName={conversation.peer.name}
        onBlocked={() => navigate("/messages")}
      />
    </div>
  );
};
