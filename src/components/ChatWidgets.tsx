import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  Check,
  CheckCheck,
  Download,
  Edit3,
  FileText,
  Flag,
  ImagePlus,
  Loader2,
  Mic,
  Paperclip,
  Reply,
  Send,
  SmilePlus,
  Square,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import {
  AppLanguage,
  CHAT_REACTION_EMOJIS,
  ChatMessageType,
  MessageReactionEntry,
  ReplyQuote,
} from "../types/mindora";
import type { SendRichMessageInput } from "../store/MindoraContext";

export interface UnifiedChatMessage {
  id: string;
  senderId?: string;
  senderName: string;
  senderInitials: string;
  senderAvatarUrl?: string;
  content: string;
  messageType: ChatMessageType;
  mediaUrl?: string;
  mediaName?: string;
  mediaMime?: string;
  mediaDurationSec?: number;
  replyToId?: string;
  replyPreview?: ReplyQuote;
  editedAt?: string;
  deletedAt?: string;
  reactions?: MessageReactionEntry[];
  deliveredAt?: string;
  timestamp: string;
  isMe: boolean;
  isReadByPeer: boolean;
}

interface ChatMessageListProps {
  messages: UnifiedChatMessage[];
  language: AppLanguage;
  currentUserId?: string;
  typingUsers: string[];
  emptyText: string;
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  onReply: (msg: UnifiedChatMessage) => void;
  onEdit: (messageId: string, newContent: string) => Promise<void>;
  onDelete: (messageId: string) => Promise<void>;
  onReact?: (messageId: string, emoji: string) => Promise<void>;
  onReport?: (msg: UnifiedChatMessage) => void;
  onBlockUser?: (msg: UnifiedChatMessage) => void;
  canModerate?: boolean;
}

function groupReactions(reactions: MessageReactionEntry[] | undefined, myUserId?: string) {
  const map = new Map<string, { emoji: string; users: Array<{ userId: string; userName: string }>; reactedByMe: boolean }>();
  for (const r of reactions || []) {
    const existing = map.get(r.emoji) || { emoji: r.emoji, users: [], reactedByMe: false };
    existing.users.push({ userId: r.userId, userName: r.userName });
    if (myUserId && r.userId === myUserId) existing.reactedByMe = true;
    map.set(r.emoji, existing);
  }
  return Array.from(map.values());
}

function isSafeMediaUrl(url: string | undefined): boolean {
  if (!url) return false;
  return url.startsWith("/api/uploads/") || url.startsWith("/api/past-papers/") || url.startsWith("https://");
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  language,
  currentUserId,
  typingUsers,
  emptyText,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onReply,
  onEdit,
  onDelete,
  onReact,
  onReport,
  onBlockUser,
  canModerate = false,
}) => {
  const isFr = language === AppLanguage.FR;
  const endRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [reactionPickerFor, setReactionPickerFor] = useState<string | null>(null);
  const [reactionDetail, setReactionDetail] = useState<{
    emoji: string;
    users: Array<{ userId: string; userName: string }>;
  } | null>(null);

  useEffect(() => {
    // Auto-scroll when appending new messages at bottom, not when prepending older page
    if (messages.length > prevCountRef.current && !loadingMore) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevCountRef.current = messages.length;
  }, [loadingMore, messages.length, typingUsers.length]);

  const startEdit = (m: UnifiedChatMessage) => {
    setEditingId(m.id);
    setEditDraft(m.content);
  };

  const commitEdit = async () => {
    if (!editingId || !editDraft.trim() || savingEdit) return;
    setSavingEdit(true);
    await onEdit(editingId, editDraft.trim());
    setSavingEdit(false);
    setEditingId(null);
    setEditDraft("");
  };

  return (
    <div className="relative flex-1 space-y-3 overflow-y-auto p-4">
      {hasMore && onLoadMore && (
        <div className="flex justify-center pb-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
          >
            {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>
              {loadingMore
                ? isFr
                  ? "Chargement..."
                  : "Loading..."
                : isFr
                  ? "Charger les messages plus anciens"
                  : "Load older messages"}
            </span>
          </button>
        </div>
      )}

      {messages.length === 0 ? (
        <div className="flex h-full min-h-[200px] items-center justify-center text-center">
          <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">{emptyText}</p>
        </div>
      ) : (
        messages.map((m) => {
          const isDeleted = Boolean(m.deletedAt);
          const grouped = groupReactions(m.reactions, currentUserId);
          const safeUrl = isSafeMediaUrl(m.mediaUrl) ? m.mediaUrl : undefined;

          return (
            <div
              key={m.id}
              className={`group flex flex-col ${m.isMe ? "items-end" : "items-start"}`}
            >
              <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span>
                  {m.senderName} · <span className="tabular-nums">{m.timestamp}</span>
                </span>
                {m.editedAt && !isDeleted && (
                  <span className="italic opacity-80">({isFr ? "modifié" : "edited"})</span>
                )}
              </div>

              <div
                className={`flex max-w-[88%] items-end gap-1.5 sm:max-w-[74%] ${
                  m.isMe ? "flex-row-reverse" : "flex-row"
                }`}
              >
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-sm ${
                    isDeleted
                      ? "border border-slate-200 bg-slate-50 italic text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-500"
                      : m.isMe
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                  }`}
                >
                  {/* Reply Quote */}
                  {m.replyPreview && !isDeleted && (
                    <div
                      className={`mb-2 rounded-lg border-l-2 px-2.5 py-1 text-xs ${
                        m.isMe
                          ? "border-indigo-200 bg-indigo-700/60 text-indigo-100"
                          : "border-indigo-500 bg-white/80 text-slate-600 dark:bg-slate-900/70 dark:text-slate-300"
                      }`}
                    >
                      <p className="font-semibold">{m.replyPreview.senderName}</p>
                      <p className="line-clamp-1 opacity-90">{m.replyPreview.content}</p>
                    </div>
                  )}

                  {isDeleted ? (
                    <span>{isFr ? "Message supprimé" : "Message deleted"}</span>
                  ) : editingId === m.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        enterKeyHint="done"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            commitEdit();
                          }
                        }}
                        className="w-full rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-xs text-slate-900 outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded px-2 py-0.5 text-[11px] font-semibold text-indigo-100 hover:underline"
                        >
                          {isFr ? "Annuler" : "Cancel"}
                        </button>
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
                        >
                          {isFr ? "Valider" : "Save"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {m.messageType === "image" && safeUrl && (
                        <div className="space-y-1">
                          <a href={safeUrl} target="_blank" rel="noreferrer" className="block">
                            <img
                              src={safeUrl}
                              alt={m.mediaName || "Image attachment"}
                              className="max-h-60 rounded-xl object-cover"
                            />
                          </a>
                          <a
                            href={safeUrl}
                            download={m.mediaName || "image"}
                            className={`inline-flex items-center gap-1 text-[10px] font-semibold underline-offset-2 hover:underline ${
                              m.isMe ? "text-indigo-100" : "text-indigo-600 dark:text-[#818CF8]"
                            }`}
                          >
                            <Download className="h-3 w-3" />
                            <span>{isFr ? "Télécharger" : "Download"}</span>
                          </a>
                        </div>
                      )}
                      {m.messageType === "audio" && safeUrl && (
                        <div className="flex flex-col gap-1">
                          <audio
                            controls
                            preload="metadata"
                            src={safeUrl}
                            className="h-9 max-w-[230px]"
                          />
                          {typeof m.mediaDurationSec === "number" && (
                            <span className="text-[11px] opacity-80 tabular-nums">
                              {isFr ? "Note vocale" : "Voice note"} · {m.mediaDurationSec}s
                            </span>
                          )}
                        </div>
                      )}
                      {m.messageType === "document" && safeUrl && (
                        <a
                          href={safeUrl}
                          download={m.mediaName || "document"}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                            m.isMe
                              ? "border-indigo-400 bg-indigo-700/50 text-white"
                              : "border-slate-200 bg-white text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0" />
                            <span className="truncate">{m.mediaName || "Document"}</span>
                          </span>
                          <Download className="h-3.5 w-3.5 shrink-0 opacity-80" />
                        </a>
                      )}
                      {m.content && (
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{m.content}</p>
                      )}
                    </div>
                  )}

                  {/* 3-state DM/Group ticks: Sent / Delivered / Read */}
                  {m.isMe && !isDeleted && (
                    <div className="mt-1 flex items-center justify-end gap-1">
                      {m.isReadByPeer ? (
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] text-emerald-300"
                          title={isFr ? "Lu" : "Read"}
                        >
                          <CheckCheck className="h-3.5 w-3.5" aria-label={isFr ? "Lu" : "Read"} />
                        </span>
                      ) : m.deliveredAt ? (
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] text-indigo-200"
                          title={isFr ? "Livré" : "Delivered"}
                        >
                          <CheckCheck
                            className="h-3.5 w-3.5"
                            aria-label={isFr ? "Livré" : "Delivered"}
                          />
                        </span>
                      ) : (
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] text-indigo-200/80"
                          title={isFr ? "Envoyé" : "Sent"}
                        >
                          <Check className="h-3.5 w-3.5" aria-label={isFr ? "Envoyé" : "Sent"} />
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Message quick actions */}
                {!isDeleted && (
                  <div className="flex flex-wrap items-center gap-0.5 opacity-100 transition md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                    {onReact && (
                      <button
                        type="button"
                        onClick={() =>
                          setReactionPickerFor((prev) => (prev === m.id ? null : m.id))
                        }
                        title={isFr ? "Réagir" : "React"}
                        aria-label={isFr ? "Réagir" : "React"}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 active:scale-95 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-slate-800"
                      >
                        <SmilePlus className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onReply(m)}
                      title={isFr ? "Répondre" : "Reply"}
                      aria-label={isFr ? "Répondre" : "Reply"}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 active:scale-95 hover:bg-slate-100 hover:text-indigo-600 dark:text-[#94A3B8] dark:hover:bg-slate-800"
                    >
                      <Reply className="h-3.5 w-3.5" />
                    </button>
                    {m.isMe && m.messageType === "text" && (
                      <button
                        type="button"
                        onClick={() => startEdit(m)}
                        title={isFr ? "Modifier" : "Edit"}
                        aria-label={isFr ? "Modifier" : "Edit"}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 active:scale-95 hover:bg-slate-100 hover:text-indigo-600 dark:text-[#94A3B8] dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {(m.isMe || canModerate) && (
                      <button
                        type="button"
                        onClick={() => onDelete(m.id)}
                        title={isFr ? "Supprimer" : "Delete"}
                        aria-label={isFr ? "Supprimer" : "Delete"}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 active:scale-95 hover:bg-slate-100 hover:text-rose-600 dark:text-[#94A3B8] dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!m.isMe && onReport && (
                      <button
                        type="button"
                        onClick={() => onReport(m)}
                        title={isFr ? "Signaler ce message" : "Report message"}
                        aria-label={isFr ? "Signaler ce message" : "Report message"}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 active:scale-95 hover:bg-slate-100 hover:text-amber-600 dark:text-[#94A3B8] dark:hover:bg-slate-800"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!m.isMe && m.senderId && onBlockUser && (
                      <button
                        type="button"
                        onClick={() => onBlockUser(m)}
                        title={isFr ? "Bloquer cet utilisateur" : "Block user"}
                        aria-label={isFr ? "Bloquer cet utilisateur" : "Block user"}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 active:scale-95 hover:bg-slate-100 hover:text-rose-600 dark:text-[#94A3B8] dark:hover:bg-slate-800"
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Emoji Picker */}
              {reactionPickerFor === m.id && onReact && !isDeleted && (
                <div className="mt-1 flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1 shadow-md dark:border-[#2D3748] dark:bg-[#1E2433]">
                  {CHAT_REACTION_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      aria-label={isFr ? `Réagir avec ${emoji}` : `React with ${emoji}`}
                      onClick={async () => {
                        setReactionPickerFor(null);
                        await onReact(m.id, emoji);
                      }}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-base hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {emoji}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label={isFr ? "Fermer" : "Close"}
                    onClick={() => setReactionPickerFor(null)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {/* Grouped Reactions Pills */}
              {grouped.length > 0 && !isDeleted && (
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {grouped.map((g) => (
                    <div key={g.emoji} className="inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => onReact?.(m.id, g.emoji)}
                        title={g.users.map((u) => u.userName).join(", ")}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold tabular-nums transition ${
                          g.reactedByMe
                            ? "border-indigo-400 bg-indigo-50 text-indigo-700 dark:border-[#818CF8] dark:bg-indigo-950/60 dark:text-[#818CF8]"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]"
                        }`}
                      >
                        <span>{g.emoji}</span>
                        <span>{g.users.length}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={isFr ? "Voir qui a réagi" : "See who reacted"}
                        onClick={() => setReactionDetail({ emoji: g.emoji, users: g.users })}
                        className="ml-0.5 text-[10px] font-medium text-slate-400 hover:text-indigo-600 dark:hover:text-[#818CF8]"
                      >
                        ?
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}

      {typingUsers.length > 0 && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-medium italic text-indigo-600 dark:text-indigo-400"
        >
          {typingUsers.join(", ")}{" "}
          {typingUsers.length > 1
            ? isFr
              ? "sont en train d'écrire..."
              : "are typing..."
            : isFr
              ? "est en train d'écrire..."
              : "is typing..."}
        </p>
      )}
      <div ref={endRef} />

      {/* Who Reacted Popover */}
      {reactionDetail && (
        <div
          role="dialog"
          aria-modal="false"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          onClick={() => setReactionDetail(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl dark:border-[#2D3748] dark:bg-[#131824]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {reactionDetail.emoji}{" "}
                {isFr ? "Réactions" : "Reactions"} ({reactionDetail.users.length})
              </p>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setReactionDetail(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-[#94A3B8] dark:hover:bg-[#1E2433]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="max-h-52 space-y-1.5 overflow-y-auto text-xs text-slate-700 dark:text-[#E2E8F0]">
              {reactionDetail.users.map((u) => (
                <li
                  key={u.userId}
                  className="rounded-xl bg-slate-50 px-3 py-2 font-medium dark:bg-[#1E2433]"
                >
                  {u.userName}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

interface PendingAttachment {
  kind: "image" | "document";
  file: File;
  previewUrl?: string;
}

interface ChatComposerProps {
  language: AppLanguage;
  placeholder: string;
  isOffline?: boolean;
  replyTo: UnifiedChatMessage | null;
  onCancelReply: () => void;
  onUploadMedia: (
    input: {
      filename: string;
      mimeType: string;
      dataBase64: string;
    },
    onProgress?: (percent: number) => void
  ) => Promise<{ url: string; mediaName: string; mediaMime: string } | null>;
  onSend: (input: SendRichMessageInput) => Promise<void>;
  onTypingChange?: (isTyping: boolean) => void;
}

const MAX_CHAT_MEDIA_BYTES = 8 * 1024 * 1024; // 8 MB

export const ChatComposer: React.FC<ChatComposerProps> = ({
  language,
  placeholder,
  isOffline = false,
  replyTo,
  onCancelReply,
  onUploadMedia,
  onSend,
  onTypingChange,
}) => {
  const isFr = language === AppLanguage.FR;
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadingName, setUploadingName] = useState<string>("");
  const [uploadError, setUploadError] = useState<string>("");
  const [pendingAttachment, setPendingAttachment] = useState<PendingAttachment | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
      if (recorderRef.current && recorderRef.current.state === "recording") {
        recorderRef.current.stop();
      }
      if (pendingAttachment?.previewUrl) {
        URL.revokeObjectURL(pendingAttachment.previewUrl);
      }
    };
  }, [pendingAttachment]);

  const clearPendingAttachment = () => {
    if (pendingAttachment?.previewUrl) {
      URL.revokeObjectURL(pendingAttachment.previewUrl);
    }
    setPendingAttachment(null);
  };

  const handleTextChange = (val: string) => {
    setText(val);
    if (!onTypingChange || isOffline) return;
    onTypingChange(true);
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      onTypingChange(false);
    }, 1500);
  };

  const uploadAndSendAttachment = async (att: PendingAttachment) => {
    setUploading(true);
    setUploadProgress(5);
    setUploadingName(att.file.name);
    await new Promise<void>((resolve) => {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result === "string") {
          const uploaded = await onUploadMedia(
            {
              filename: att.file.name,
              mimeType: att.file.type || (att.kind === "image" ? "image/png" : "application/pdf"),
              dataBase64: reader.result,
            },
            (pct) => setUploadProgress(pct)
          );
          if (uploaded) {
            await onSend({
              content: text.trim(),
              messageType: att.kind,
              mediaUrl: uploaded.url,
              mediaName: uploaded.mediaName,
              mediaMime: uploaded.mediaMime,
              replyToId: replyTo?.id,
            });
            setText("");
            onCancelReply();
            clearPendingAttachment();
          } else {
            setUploadError(
              isFr
                ? "Échec de l'envoi du fichier. Réessayez."
                : "Failed to upload file. Please retry."
            );
          }
        }
        setUploading(false);
        setUploadProgress(0);
        setUploadingName("");
        resolve();
      };
      reader.onerror = () => {
        setUploading(false);
        setUploadProgress(0);
        setUploadingName("");
        setUploadError(
          isFr ? "Impossible de lire le fichier sélectionné." : "Unable to read selected file."
        );
        resolve();
      };
      reader.readAsDataURL(att.file);
    });
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline) {
      setUploadError(
        isFr
          ? "Hors-ligne : reconnectez-vous pour envoyer un message ou un fichier."
          : "Offline: reconnect to send messages or attachments."
      );
      return;
    }
    if (sending || uploading) return;
    if (pendingAttachment) {
      await uploadAndSendAttachment(pendingAttachment);
      return;
    }
    const clean = text.trim();
    if (!clean) return;
    setSending(true);
    if (onTypingChange) onTypingChange(false);
    await onSend({
      content: clean,
      messageType: "text",
      replyToId: replyTo?.id,
    });
    setText("");
    onCancelReply();
    setSending(false);
  };

  const handleSelectFile = (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "image" | "document"
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || uploading) return;

    setUploadError("");
    const mimeLower = (file.type || "").toLowerCase();
    const isValidType =
      kind === "image"
        ? mimeLower.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(file.name)
        : mimeLower === "application/pdf" ||
          mimeLower === "text/plain" ||
          /\.(pdf|txt)$/i.test(file.name);

    if (!isValidType) {
      setUploadError(
        kind === "image"
          ? isFr
            ? "Format image non supporté (PNG, JPG, WebP)."
            : "Unsupported image format (PNG, JPG, WebP)."
          : isFr
            ? "Seuls les fichiers PDF et TXT sont autorisés."
            : "Only PDF and TXT files are allowed."
      );
      return;
    }

    if (file.size === 0 || file.size > MAX_CHAT_MEDIA_BYTES) {
      setUploadError(
        isFr
          ? "Le fichier doit être compris entre 1 octet et 8 Mo maximum."
          : "File must be non-empty and 8 MB maximum."
      );
      return;
    }

    clearPendingAttachment();
    const previewUrl = kind === "image" ? URL.createObjectURL(file) : undefined;
    setPendingAttachment({ kind, file, previewUrl });
  };

  const toggleVoiceRecording = async () => {
    if (isOffline) return;
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      return;
    }
    try {
      setUploadError("");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      let sec = 0;
      setRecordSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        sec += 1;
        setRecordSeconds(sec);
      }, 1000);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        if (timerRef.current) window.clearInterval(timerRef.current);
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size === 0) return;
        if (blob.size > MAX_CHAT_MEDIA_BYTES) {
          setUploadError(
            isFr ? "Note vocale trop volumineuse (8 Mo max)." : "Voice note too large (8 MB max)."
          );
          return;
        }
        setUploading(true);
        setUploadProgress(10);
        setUploadingName(isFr ? "Note vocale" : "Voice note");
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result === "string") {
            const uploaded = await onUploadMedia(
              {
                filename: `voice-note-${Date.now()}.webm`,
                mimeType: blob.type || "audio/webm",
                dataBase64: reader.result,
              },
              (pct) => setUploadProgress(pct)
            );
            if (uploaded) {
              await onSend({
                content: "",
                messageType: "audio",
                mediaUrl: uploaded.url,
                mediaName: uploaded.mediaName,
                mediaMime: uploaded.mediaMime,
                mediaDurationSec: Math.max(1, sec),
                replyToId: replyTo?.id,
              });
              onCancelReply();
            }
          }
          setUploading(false);
          setUploadProgress(0);
          setUploadingName("");
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
    } catch {
      setRecording(false);
    }
  };

  const formattedFileSize = useMemo(() => {
    if (!pendingAttachment) return "";
    const kb = pendingAttachment.file.size / 1024;
    if (kb < 1024) return `${Math.round(kb)} Ko`;
    return `${(kb / 1024).toFixed(1)} Mo`;
  }, [pendingAttachment]);

  return (
    <div className="border-t border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900">
      {isOffline && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>
            {isFr
              ? "Mode hors-ligne : vous pouvez consulter l'historique chargé, l'envoi reprendra dès le retour du réseau."
              : "Offline mode: cached history remains readable; sending resumes when online."}
          </span>
        </div>
      )}

      {uploadError && (
        <div className="flex items-center justify-between gap-2 border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          <span className="truncate">{uploadError}</span>
          <button
            type="button"
            onClick={() => setUploadError("")}
            aria-label={isFr ? "Fermer" : "Dismiss"}
            className="rounded p-1 text-rose-500 hover:bg-rose-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Attachment Preview Before Send */}
      {pendingAttachment && !uploading && (
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-[#1E2433]">
          <div className="flex min-w-0 items-center gap-3">
            {pendingAttachment.kind === "image" && pendingAttachment.previewUrl ? (
              <img
                src={pendingAttachment.previewUrl}
                alt={pendingAttachment.file.name}
                className="h-12 w-12 shrink-0 rounded-xl object-cover border border-slate-200 dark:border-[#2D3748]"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-[#818CF8]">
                <FileText className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {pendingAttachment.file.name}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums dark:text-[#94A3B8]">
                {isFr ? "Aperçu prêt à envoyer" : "Ready to send"} · {formattedFileSize}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearPendingAttachment}
            aria-label={isFr ? "Retirer la pièce jointe" : "Remove attachment"}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 hover:text-slate-700 dark:text-[#94A3B8] dark:hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {uploading && (
        <div className="space-y-1 border-b border-slate-100 bg-indigo-50/50 px-4 py-2 text-xs dark:border-slate-800 dark:bg-indigo-950/20">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium text-indigo-700 dark:text-indigo-300">
              {isFr ? "Envoi en cours :" : "Uploading:"} {uploadingName}
            </span>
            <span className="font-mono font-bold text-indigo-700 tabular-nums dark:text-indigo-300">
              {uploadProgress}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-150 dark:bg-indigo-400"
              style={{ width: `${Math.max(5, uploadProgress)}%` }}
            />
          </div>
        </div>
      )}

      {replyTo && (
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-indigo-50/70 px-4 py-2 text-xs dark:border-slate-800 dark:bg-indigo-950/30">
          <div className="min-w-0 flex-1 border-l-2 border-indigo-600 pl-2">
            <p className="font-semibold text-indigo-700 dark:text-indigo-300">
              {isFr ? "Réponse à" : "Replying to"} {replyTo.senderName}
            </p>
            <p className="truncate text-slate-600 dark:text-slate-300">
              {replyTo.content || replyTo.mediaName || replyTo.messageType}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            className="rounded p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form
        onSubmit={handleSendSubmit}
        className="flex items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <input
          ref={imgInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleSelectFile(e, "image")}
          className="hidden"
        />
        <input
          ref={docInputRef}
          type="file"
          accept=".pdf,.txt,application/pdf,text/plain"
          onChange={(e) => handleSelectFile(e, "document")}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading || isOffline}
          onClick={() => imgInputRef.current?.click()}
          title={isFr ? "Envoyer une image" : "Send Image"}
          aria-label={isFr ? "Envoyer une image" : "Send Image"}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ImagePlus className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={uploading || isOffline}
          onClick={() => docInputRef.current?.click()}
          title={isFr ? "Joindre un document PDF/TXT" : "Attach PDF/Text Document"}
          aria-label={isFr ? "Joindre un document PDF/TXT" : "Attach PDF/Text Document"}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={uploading || isOffline}
          onClick={toggleVoiceRecording}
          title={isFr ? "Note vocale" : "Voice Note"}
          aria-label={isFr ? "Note vocale" : "Voice Note"}
          className={`inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition disabled:opacity-40 ${
            recording
              ? "border-rose-500 bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300"
              : "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          {recording ? (
            <>
              <Square className="h-3.5 w-3.5" />
              <span className="tabular-nums">{recordSeconds}s</span>
            </>
          ) : (
            <Mic className="h-4 w-4" />
          )}
        </button>

        <input
          type="text"
          enterKeyHint="send"
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder={
            pendingAttachment
              ? isFr
                ? "Ajouter une légende (optionnel)..."
                : "Add a caption (optional)..."
              : recording
                ? isFr
                  ? "Enregistrement vocal..."
                  : "Recording voice note..."
                : placeholder
          }
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        <button
          type="submit"
          disabled={sending || uploading || isOffline || (!text.trim() && !pendingAttachment)}
          aria-label={isFr ? "Envoyer" : "Send"}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          {sending || uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </button>
      </form>
    </div>
  );
};
