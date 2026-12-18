import React, { useEffect, useRef, useState } from "react";
import {
  Ban,
  Check,
  CheckCheck,
  Edit3,
  FileText,
  Flag,
  ImagePlus,
  Loader2,
  Mic,
  Paperclip,
  Reply,
  Send,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { AppLanguage, ChatMessageType, ReplyQuote } from "../types/mindora";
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
  timestamp: string;
  isMe: boolean;
  isReadByPeer: boolean;
}

interface ChatMessageListProps {
  messages: UnifiedChatMessage[];
  language: AppLanguage;
  typingUsers: string[];
  emptyText: string;
  onReply: (msg: UnifiedChatMessage) => void;
  onEdit: (messageId: string, newContent: string) => Promise<void>;
  onDelete: (messageId: string) => Promise<void>;
  onReport?: (msg: UnifiedChatMessage) => void;
  onBlockUser?: (msg: UnifiedChatMessage) => void;
  canModerate?: boolean;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  language,
  typingUsers,
  emptyText,
  onReply,
  onEdit,
  onDelete,
  onReport,
  onBlockUser,
  canModerate = false,
}) => {
  const isFr = language === AppLanguage.FR;
  const endRef = useRef<HTMLDivElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, typingUsers.length]);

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
    <div className="flex-1 space-y-3 overflow-y-auto p-4">
      {messages.length === 0 ? (
        <div className="flex h-full min-h-[200px] items-center justify-center text-center">
          <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">{emptyText}</p>
        </div>
      ) : (
        messages.map((m) => {
          const isDeleted = Boolean(m.deletedAt);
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

              <div className={`flex max-w-[85%] items-end gap-1.5 sm:max-w-[72%] ${m.isMe ? "flex-row-reverse" : "flex-row"}`}>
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
                      {m.messageType === "image" && m.mediaUrl && (
                        <a href={m.mediaUrl} target="_blank" rel="noreferrer" className="block">
                          <img
                            src={m.mediaUrl}
                            alt={m.mediaName || "Image attachment"}
                            className="max-h-60 rounded-xl object-cover"
                          />
                        </a>
                      )}
                      {m.messageType === "audio" && m.mediaUrl && (
                        <div className="flex flex-col gap-1">
                          <audio controls preload="metadata" src={m.mediaUrl} className="h-9 max-w-[230px]" />
                          {typeof m.mediaDurationSec === "number" && (
                            <span className="text-[11px] opacity-80 tabular-nums">
                              {isFr ? "Note vocale" : "Voice note"} · {m.mediaDurationSec}s
                            </span>
                          )}
                        </div>
                      )}
                      {m.messageType === "document" && m.mediaUrl && (
                        <a
                          href={m.mediaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
                            m.isMe
                              ? "border-indigo-400 bg-indigo-700/50 text-white"
                              : "border-slate-200 bg-white text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300"
                          }`}
                        >
                          <FileText className="h-4 w-4 shrink-0" />
                          <span className="truncate">{m.mediaName || "Document"}</span>
                        </a>
                      )}
                      {m.content && (
                        <p className="whitespace-pre-wrap break-words leading-relaxed">{m.content}</p>
                      )}
                    </div>
                  )}

                  {m.isMe && !isDeleted && (
                    <div className="mt-1 flex justify-end">
                      {m.isReadByPeer ? (
                        <CheckCheck className="h-3.5 w-3.5 text-emerald-300" aria-label="Read" />
                      ) : (
                        <Check className="h-3.5 w-3.5 text-indigo-200" aria-label="Sent" />
                      )}
                    </div>
                  )}
                </div>

                {/* Message quick actions */}
                {!isDeleted && (
                  <div className="flex items-center gap-1 opacity-100 md:opacity-0 transition md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                    <button
                      type="button"
                      onClick={() => onReply(m)}
                      title={isFr ? "Répondre" : "Reply"}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 active:scale-95 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
                    >
                      <Reply className="h-3.5 w-3.5" />
                    </button>
                    {m.isMe && m.messageType === "text" && (
                      <button
                        type="button"
                        onClick={() => startEdit(m)}
                        title={isFr ? "Modifier" : "Edit"}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 active:scale-95 hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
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
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 active:scale-95 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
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
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 active:scale-95 hover:bg-slate-100 hover:text-amber-600 dark:hover:bg-slate-800"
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
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 active:scale-95 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}

      {typingUsers.length > 0 && (
        <p className="text-xs font-medium italic text-indigo-600 dark:text-indigo-400">
          {typingUsers.join(", ")} {isFr ? "est en train d'écrire..." : "is typing..."}
        </p>
      )}
      <div ref={endRef} />
    </div>
  );
};

interface ChatComposerProps {
  language: AppLanguage;
  placeholder: string;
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
    };
  }, []);

  const handleTextChange = (val: string) => {
    setText(val);
    if (!onTypingChange) return;
    onTypingChange(true);
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      onTypingChange(false);
    }, 1500);
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || sending) return;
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

  const handleFileUpload = async (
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

    setUploading(true);
    setUploadProgress(5);
    setUploadingName(file.name);
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === "string") {
        const uploaded = await onUploadMedia(
          {
            filename: file.name,
            mimeType: file.type || (kind === "image" ? "image/png" : "application/pdf"),
            dataBase64: reader.result,
          },
          (pct) => setUploadProgress(pct)
        );
        if (uploaded) {
          await onSend({
            content: text.trim(),
            messageType: kind,
            mediaUrl: uploaded.url,
            mediaName: uploaded.mediaName,
            mediaMime: uploaded.mediaMime,
            replyToId: replyTo?.id,
          });
          setText("");
          onCancelReply();
        } else {
          setUploadError(
            isFr ? "Échec de l'envoi du fichier. Réessayez." : "Failed to upload file. Please retry."
          );
        }
      }
      setUploading(false);
      setUploadProgress(0);
      setUploadingName("");
    };
    reader.onerror = () => {
      setUploading(false);
      setUploadProgress(0);
      setUploadingName("");
      setUploadError(isFr ? "Impossible de lire le fichier sélectionné." : "Unable to read selected file.");
    };
    reader.readAsDataURL(file);
  };

  const toggleVoiceRecording = async () => {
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

  return (
    <div className="border-t border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900">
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
        onSubmit={handleSendText}
        className="flex items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <input
          ref={imgInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleFileUpload(e, "image")}
          className="hidden"
        />
        <input
          ref={docInputRef}
          type="file"
          accept=".pdf,.txt,application/pdf,text/plain"
          onChange={(e) => handleFileUpload(e, "document")}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => imgInputRef.current?.click()}
          title={isFr ? "Envoyer une image" : "Send Image"}
          aria-label={isFr ? "Envoyer une image" : "Send Image"}
          className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <ImagePlus className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={uploading}
          onClick={() => docInputRef.current?.click()}
          title={isFr ? "Joindre un document PDF/TXT" : "Attach PDF/Text Document"}
          aria-label={isFr ? "Joindre un document PDF/TXT" : "Attach PDF/Text Document"}
          className="inline-flex h-10 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <Paperclip className="h-4 w-4" />
        </button>

        <button
          type="button"
          disabled={uploading}
          onClick={toggleVoiceRecording}
          title={isFr ? "Note vocale" : "Voice Note"}
          aria-label={isFr ? "Note vocale" : "Voice Note"}
          className={`inline-flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition ${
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
          placeholder={recording ? (isFr ? "Enregistrement vocal..." : "Recording voice note...") : placeholder}
          className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />

        <button
          type="submit"
          disabled={sending || uploading || !text.trim()}
          aria-label={isFr ? "Envoyer" : "Send"}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          {sending || uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </button>
      </form>
    </div>
  );
};
