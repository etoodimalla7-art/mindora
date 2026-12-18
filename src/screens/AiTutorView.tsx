import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  Calculator,
  Check,
  ExternalLink,
  FileText,
  Flag,
  History,
  ImagePlus,
  Link2,
  Loader2,
  MessageSquarePlus,
  Mic,
  MicOff,
  Paperclip,
  RotateCcw,
  Search,
  Send,
  Share2,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import {
  AiCitationDoc,
  AiTutorMode,
  AppLanguage,
  SharedChatSnapshot,
} from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { getSmartAiPrompts } from "../data/seedCatalog";
import {
  ConfirmActionModal,
  ErrorRetryCard,
  MindoraCard,
  ModalContainer,
  PageHeader,
} from "../components/MindoraComponents";
import { EmptyIllustration } from "../components/EmptyIllustrations";
import { ChatSkeleton } from "../components/Skeletons";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { evaluateMathExpression } from "../utils/mathEvaluator";
import { getShareBaseUrl, isCapacitorNative, resolveApiUrl } from "../utils/apiBase";
import { Browser } from "@capacitor/browser";
import { SpeechRecognition } from "@capacitor-community/speech-recognition";
import { TextToSpeech } from "@capacitor-community/text-to-speech";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const AiTutorView: React.FC = () => {
  const {
    state,
    navigate,
    createConversation,
    selectConversation,
    deleteConversation,
    clearAllConversations,
    submitAiFeedback,
    shareConversation,
    revokeSharedConversation,
    sendAiMessage,
    reportAiMessage,
    ensureAiConsent,
    quotaAlert,
    dismissQuotaAlert,
    isOffline,
    backendOffline,
    uploadContribution,
    showToast,
  } = useMindora();

  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const activeConv =
    state.conversations.find((c) => c.id === state.activeConversationId) ||
    state.conversations[0];

  const [subject, setSubject] = useState(
    activeConv?.subject || state.user.subjects[0] || "Mathematics"
  );
  const [mode, setMode] = useState<AiTutorMode>(activeConv?.mode || "standard");
  const [attachedDocId, setAttachedDocId] = useState<string | undefined>(
    activeConv?.attachedDocumentId
  );
  const [showDocPicker, setShowDocPicker] = useState(false);
  const [citedDocPreview, setCitedDocPreview] = useState<AiCitationDoc | null>(null);
  const [shareModal, setShareModal] = useState<{ shareHashUrl: string; shareId: string } | null>(
    null
  );
  const [copiedShare, setCopiedShare] = useState(false);

  const [inputText, setInputText] = useState("");
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [isSending, setIsSending] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [confirmDeleteConv, setConfirmDeleteConv] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyVisibleCount, setHistoryVisibleCount] = useState(10);
  const [downCommentMsgId, setDownCommentMsgId] = useState<string | null>(null);
  const [downCommentDraft, setDownCommentDraft] = useState("");

  const [docUploadProgress, setDocUploadProgress] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ragDocFileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    if (activeConv?.subject) setSubject(activeConv.subject);
    if (activeConv?.mode) setMode(activeConv.mode);
    setAttachedDocId(activeConv?.attachedDocumentId);
  }, [activeConv?.id, activeConv?.subject, activeConv?.mode, activeConv?.attachedDocumentId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.messages.length, isSending]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  const attachedDoc = attachedDocId
    ? state.documents.find((d) => d.id === attachedDocId)
    : undefined;

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputText).trim();
    if ((!text && !imageDataUrl) || isSending) return;
    const mathProbe =
      !imageDataUrl && !attachedDocId && text ? evaluateMathExpression(text) : { ok: false as const };
    if (!isOffline && !backendOffline && !mathProbe.ok) {
      const accepted = await ensureAiConsent();
      if (!accepted) return;
    }
    setIsSending(true);
    const attachedImg = imageDataUrl;
    if (!overrideText) setInputText("");
    setImageDataUrl(undefined);
    await sendAiMessage({
      conversationId: activeConv?.id,
      text,
      subject,
      mode: attachedDocId ? "rag_document" : mode,
      attachedDocumentId: attachedDocId,
      imageDataUrl: attachedImg,
    });
    setIsSending(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") && !/\.(png|jpe?g|webp|gif)$/i.test(file.name)) {
      showToast(
        isFr ? "Format image non supporté (PNG, JPG, WebP)." : "Unsupported image format (PNG, JPG, WebP).",
        "error"
      );
      return;
    }
    if (file.size === 0 || file.size > 8 * 1024 * 1024) {
      showToast(
        isFr ? "Image trop volumineuse (8 Mo max)." : "Image too large (8 MB max).",
        "error"
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleQuickDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || docUploadProgress !== null) return;
    const allowed = ["application/pdf", "image/png", "image/jpeg", "text/plain"];
    if (!allowed.includes(file.type) && !/\.(pdf|png|jpe?g|txt)$/i.test(file.name)) {
      showToast(
        isFr
          ? "Formats acceptés : PDF, TXT, JPG ou PNG."
          : "Supported formats: PDF, TXT, JPG, or PNG.",
        "error"
      );
      return;
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      showToast(
        isFr ? "Fichier trop volumineux (10 Mo max)." : "File too large (10 MB max).",
        "error"
      );
      return;
    }

    const fd = new FormData();
    fd.append("file", file);
    fd.append("title", file.name.replace(/\.[^.]+$/, "").slice(0, 120) || "Study Document");
    fd.append("subject", subject);
    fd.append("level", state.user.level || "Upper Sixth");
    fd.append("country", state.user.country || "Cameroon");
    setDocUploadProgress(5);
    const created = await uploadContribution(fd, (pct) => setDocUploadProgress(pct));
    setDocUploadProgress(null);
    if (created) {
      setAttachedDocId(created.id);
      setMode("rag_document");
      setShowDocPicker(false);
    }
  };

  const handleShare = async () => {
    if (!activeConv || activeConv.messages.length === 0) {
      showToast(
        isFr ? "Commencez d'abord une conversation." : "Start a conversation before sharing.",
        "info"
      );
      return;
    }
    const res = await shareConversation(activeConv.id);
    if (res) {
      setShareModal({ shareId: res.shareId, shareHashUrl: res.shareHashUrl });
      const fullUrl = `${getShareBaseUrl()}/${res.shareHashUrl}`;
      navigator.clipboard?.writeText(fullUrl).then(() => setCopiedShare(true)).catch(() => {});
    }
  };

  const toggleVoiceInput = async () => {
    if (listening) {
      if (isCapacitorNative()) {
        await SpeechRecognition.stop().catch(() => {});
        await SpeechRecognition.removeAllListeners().catch(() => {});
      } else {
        recognitionRef.current?.stop();
      }
      setListening(false);
      return;
    }

    if (isCapacitorNative()) {
      try {
        const avail = await SpeechRecognition.available();
        if (!avail.available) {
          showToast(
            isFr
              ? "La dictée vocale n'est pas disponible sur cet appareil."
              : "Speech recognition is unavailable on this device.",
            "info"
          );
          return;
        }
        const perm = await SpeechRecognition.requestPermissions();
        if (perm.speechRecognition !== "granted") {
          showToast(
            isFr
              ? "Permission micro refusée."
              : "Microphone permission denied.",
            "error"
          );
          return;
        }
        setListening(true);
        await SpeechRecognition.removeAllListeners().catch(() => {});
        await SpeechRecognition.addListener("partialResults", (data) => {
          const text = data.matches?.[0];
          if (text) {
            setInputText((prev) => (prev ? `${prev} ${text}` : text));
          }
        });
        await SpeechRecognition.addListener("listeningState", (stateEvt) => {
          if (stateEvt.status === "stopped") {
            setListening(false);
          }
        });
        const result = await SpeechRecognition.start({
          language: isFr ? "fr-FR" : "en-US",
          maxResults: 3,
          prompt: isFr ? "Parlez maintenant..." : "Speak now...",
          partialResults: false,
          popup: false,
        });
        const match = result?.matches?.[0];
        if (match) {
          setInputText((prev) => (prev ? `${prev} ${match}` : match));
        }
      } catch {
        showToast(
          isFr
            ? "La dictée vocale a été interrompue."
            : "Voice dictation stopped.",
          "info"
        );
      } finally {
        setListening(false);
      }
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast(
        isFr
          ? "La dictée vocale n'est pas prise en charge par ce navigateur."
          : "Voice dictation is not supported in this browser.",
        "info"
      );
      return;
    }
    const rec = new SpeechRec();
    rec.lang = isFr ? "fr-FR" : "en-US";
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const toggleSpeak = async (msgId: string, content: string) => {
    if (speakingMsgId === msgId) {
      if (isCapacitorNative()) {
        await TextToSpeech.stop().catch(() => {});
      } else if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setSpeakingMsgId(null);
      return;
    }
    const clean = content.replace(/\*\*/g, "").trim();
    if (!clean) return;
    if (isCapacitorNative()) {
      setSpeakingMsgId(msgId);
      try {
        await TextToSpeech.speak({
          text: clean,
          lang: isFr ? "fr-FR" : "en-US",
          rate: 0.96,
        });
      } catch {
        // Ignore TTS engine failure
      } finally {
        setSpeakingMsgId(null);
      }
      return;
    }
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = isFr ? "fr-FR" : "en-US";
    utter.onend = () => setSpeakingMsgId(null);
    utter.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utter);
  };

  const firstName = state.user.name.split(" ")[0] || (isFr ? "Étudiant" : "Scholar");
  const samplePrompts = getSmartAiPrompts(
    state.language === AppLanguage.FR ? "FR" : "EN",
    state.user.level,
    subject
  );

  const aiUsed = state.user.quotaSummary?.aiPromptsUsed ?? 0;
  const aiLimit = state.user.quotaSummary?.aiPromptsLimit ?? 15;
  const aiRemaining = Math.max(0, aiLimit - aiUsed);
  const networkUnavailable = isOffline || backendOffline;

  const filteredConversations = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return state.conversations;
    return state.conversations.filter((conv) => {
      if (`${conv.title} ${conv.subject} ${conv.lastMessagePreview || ""}`.toLowerCase().includes(q)) {
        return true;
      }
      return conv.messages.some((m) => m.content.toLowerCase().includes(q));
    });
  }, [historyQuery, state.conversations]);

  const pagedConversations = filteredConversations.slice(0, historyVisibleCount);
  const hasMoreHistory = filteredConversations.length > historyVisibleCount;

  const handleClearAllHistory = async () => {
    setClearingAll(true);
    await clearAllConversations();
    setClearingAll(false);
    setConfirmClearAll(false);
    setHistoryQuery("");
    setShowHistoryDrawer(false);
  };

  return (
    <div className="flex min-w-0 h-[calc(100dvh-8.5rem)] flex-col md:h-[calc(100dvh-4rem)]">
      <PageHeader
        title={s.ai.title}
        subtitle={`${s.ai.subtitle} · ${state.documents.length} ${isFr ? "cours" : "docs"} · ${aiRemaining}/${aiLimit} ${isFr ? "messages IA" : "AI prompts"}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/express-revision")}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <Zap className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isFr ? "Express 5 min" : "5m Express"}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/subscriptions")}
              className={`btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                aiRemaining === 0 && state.user.credits === 0
                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-[#818CF8]" />
              <span className="font-mono tabular-nums">
                {aiRemaining}/{aiLimit} · {state.user.credits} cr
              </span>
            </button>
            {activeConv && activeConv.messages.length > 0 && (
              <button
                type="button"
                onClick={handleShare}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{s.ai.shareChat}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowHistoryDrawer(true)}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0] lg:hidden"
            >
              <History className="h-3.5 w-3.5" />
              <span>{s.ai.history}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAttachedDocId(undefined);
                setMode("standard");
                createConversation(subject, "standard");
              }}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span>{s.ai.newChat}</span>
            </button>
          </div>
        }
      />

      <div className="flex min-h-0 flex-1 gap-4">
        {/* Desktop Conversation Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col rounded-2xl border border-slate-200 bg-white p-3 dark:border-[#2D3748] dark:bg-[#131824] lg:flex">
          <div className="mb-2 flex items-center justify-between px-1">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              {s.ai.history} ({filteredConversations.length})
            </p>
            {state.conversations.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                title={isFr ? "Tout effacer (RGPD)" : "Clear all (GDPR)"}
                aria-label={isFr ? "Tout effacer (RGPD)" : "Clear all (GDPR)"}
                className="inline-flex h-7 items-center gap-1 rounded-lg px-1.5 text-[10px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3 w-3" />
                <span>{isFr ? "Purger" : "Clear"}</span>
              </button>
            )}
          </div>
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={historyQuery}
              onChange={(e) => {
                setHistoryQuery(e.target.value);
                setHistoryVisibleCount(10);
              }}
              placeholder={isFr ? "Chercher (titre, matière)..." : "Search history..."}
              className="min-h-[34px] w-full rounded-xl border border-slate-200 bg-slate-50 py-1 pl-8 pr-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
            />
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto">
            {pagedConversations.length === 0 ? (
              <p className="px-2 py-4 text-xs text-slate-400">
                {historyQuery.trim()
                  ? isFr
                    ? "Aucun résultat."
                    : "No matching chats."
                  : isFr
                    ? "Vos discussions apparaîtront ici."
                    : "Your conversations will appear here."}
              </p>
            ) : (
              <>
                {pagedConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`group flex items-center justify-between rounded-xl px-3 py-2 text-xs transition ${
                      conv.id === activeConv?.id
                        ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                        : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectConversation(conv.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-semibold">{conv.title}</p>
                        <span className="shrink-0 font-mono text-[10px] opacity-60 tabular-nums">
                          {conv.updatedAt}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[10px] font-medium text-indigo-600/80 dark:text-indigo-300/80">
                        {conv.subject}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] opacity-75">
                        {conv.lastMessagePreview || ""}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteConv({ id: conv.id, title: conv.title })}
                      aria-label={isFr ? "Supprimer la discussion" : "Delete conversation"}
                      className="ml-1 inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1.5 text-slate-400 opacity-80 transition active:scale-95 hover:text-rose-500 md:opacity-0 md:group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                {hasMoreHistory && (
                  <button
                    type="button"
                    onClick={() => setHistoryVisibleCount((n) => n + 10)}
                    className="mt-1 w-full rounded-xl border border-slate-200 py-1.5 text-[11px] font-semibold text-indigo-600 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#818CF8] dark:hover:bg-[#1E2433]"
                  >
                    {isFr
                      ? `Charger plus (${filteredConversations.length - historyVisibleCount})`
                      : `Load more (${filteredConversations.length - historyVisibleCount})`}
                  </button>
                )}
              </>
            )}
          </div>
        </aside>

        {/* Chat Area */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl border border-slate-200 bg-white dark:border-[#2D3748] dark:bg-[#131824]">
          {/* Subject & Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-[#2D3748]">
            <div className="flex flex-wrap items-center gap-2">
              <BottomSheetPicker
                value={subject}
                options={state.settings.mergedSubjects.map((subj) => ({
                  value: subj,
                  label: subj,
                }))}
                sheetTitle={isFr ? "Matière du Tuteur IA" : "AI Tutor Subject"}
                searchable
                searchPlaceholder={isFr ? "Rechercher une matière..." : "Search subject..."}
                onSelect={(val) => setSubject(val)}
                buttonClassName="mt-0 min-h-[38px] rounded-lg border-slate-200 bg-slate-50 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
              />

              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800">
                {(
                  [
                    { id: "standard", label: "Standard" },
                    { id: "socratic", label: isFr ? "Socratique" : "Socratic" },
                    { id: "rag_document", label: "Doc RAG" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMode(m.id);
                      if (m.id === "rag_document" && !attachedDocId) {
                        setShowDocPicker(true);
                      } else if (m.id !== "rag_document") {
                        setAttachedDocId(undefined);
                      }
                    }}
                    className={`rounded-md px-2.5 py-1 transition ${
                      mode === m.id
                        ? "bg-indigo-600 text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => setShowDocPicker(true)}
                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <BookMarked className="h-3.5 w-3.5" />
                <span>{s.ai.attachDoc}</span>
              </button>
              <span className="hidden items-center gap-1 sm:inline-flex">
                <Calculator className="h-3.5 w-3.5 text-amber-500" />
                {s.ai.mathTool}
              </span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {(!activeConv || activeConv.messages.length === 0) && (
              <div className="mx-auto max-w-xl py-8 text-center">
                <EmptyIllustration type="chat" className="mx-auto mb-3 h-24 w-32" />
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {isFr
                    ? `Salut ${firstName} ! On révise quoi en ${subject} ?`
                    : `Hey ${firstName}! What should we tackle in ${subject}?`}
                </h2>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                  {isFr
                    ? `Pose n'importe quelle question, résous une équation étape par étape ou attache un cours pour travailler dessus.`
                    : `Ask any concept naturally, solve equations step by step, or attach a study document for strict RAG answers.`}
                </p>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {samplePrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:border-indigo-700"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeConv?.messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[78%] ${
                      isUser
                        ? "bg-indigo-600 text-white"
                        : msg.isError
                          ? "border border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
                          : "border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-100"
                    }`}
                  >
                    {msg.imageDataUrl && (
                      <img
                        src={msg.imageDataUrl}
                        alt="Attached exercise"
                        className="mb-2 max-h-48 rounded-xl object-contain"
                      />
                    )}
                    {!isUser && msg.toolUsed && (
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        {msg.isError && <AlertTriangle className="h-3 w-3 text-rose-500" />}
                        <span>{msg.toolUsed}</span>
                      </p>
                    )}
                    <div className="whitespace-pre-wrap break-words">
                      {msg.content || (msg.isStreaming ? s.common.loading : "")}
                    </div>

                    {/* Clickable Cited Documents */}
                    {!isUser && msg.citationDocs && msg.citationDocs.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/70 pt-2.5 dark:border-slate-700/70">
                        {msg.citationDocs.map((doc) => (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => setCitedDocPreview(doc)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300"
                          >
                            <FileText className="h-3 w-3" />
                            <span>{doc.title}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {!isUser && !msg.isStreaming && msg.isError && msg.retryPrompt && (
                    <div className="mt-1.5 flex items-center gap-2 px-1">
                      <button
                        type="button"
                        disabled={isSending}
                        onClick={() => handleSend(msg.retryPrompt)}
                        className="btn-interactive inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-800 dark:bg-[#131824] dark:text-rose-300"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{isFr ? "Réessayer" : "Retry"}</span>
                      </button>
                    </div>
                  )}

                  {!isUser && !msg.isStreaming && !msg.isError && (
                    <div className="mt-1 space-y-1.5 px-1">
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>{msg.timestamp}</span>
                        <button
                          type="button"
                          onClick={() => toggleSpeak(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400"
                        >
                          {speakingMsgId === msg.id ? (
                            <>
                              <Square className="h-3 w-3" />
                              <span>{s.ai.stopAudio}</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3 w-3" />
                              <span>{s.ai.listen}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          aria-label={isFr ? "Bonne réponse" : "Helpful response"}
                          onClick={() => {
                            if (activeConv) {
                              setDownCommentMsgId(null);
                              submitAiFeedback(activeConv.id, msg.id, "up");
                            }
                          }}
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition ${
                            msg.feedback === "up"
                              ? "bg-emerald-50 font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "hover:text-emerald-600"
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={isFr ? "Réponse à améliorer" : "Needs improvement"}
                          onClick={() => {
                            if (activeConv) {
                              setDownCommentMsgId(downCommentMsgId === msg.id ? null : msg.id);
                              setDownCommentDraft(msg.feedbackComment || "");
                            }
                          }}
                          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 transition ${
                            msg.feedback === "down"
                              ? "bg-rose-50 font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                              : "hover:text-rose-600"
                          }`}
                        >
                          <ThumbsDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReportTarget(msg.content);
                            setReportReason("");
                          }}
                          className="inline-flex items-center gap-1 hover:text-rose-600"
                        >
                          <Flag className="h-3 w-3" />
                          <span>{s.ai.report}</span>
                        </button>
                      </div>

                      {downCommentMsgId === msg.id && activeConv && (
                        <div className="flex max-w-md items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
                          <input
                            type="text"
                            maxLength={400}
                            value={downCommentDraft}
                            onChange={(e) => setDownCommentDraft(e.target.value)}
                            placeholder={
                              isFr
                                ? "Pourquoi cette réponse n'était-elle pas idéale ? (optionnel)"
                                : "What could be better? (optional)"
                            }
                            className="min-h-[34px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#131824] dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              submitAiFeedback(activeConv.id, msg.id, "down", downCommentDraft);
                              setDownCommentMsgId(null);
                              setDownCommentDraft("");
                            }}
                            className="min-h-[34px] rounded-lg bg-rose-600 px-2.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                          >
                            {isFr ? "Envoyer" : "Send"}
                          </button>
                          <button
                            type="button"
                            aria-label={isFr ? "Annuler" : "Cancel"}
                            onClick={() => setDownCommentMsgId(null)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 dark:hover:bg-[#1E2433]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Offline Math Engine Fallback Banner */}
          {networkUnavailable && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-amber-200 bg-amber-50/90 px-4 py-2 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <WifiOff className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isFr
                    ? "Hors-ligne — le moteur mathématique local reste actif."
                    : "Offline — local math engine remains active."}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {["(12*5)+8", "sqrt(144)+2^5", "sin(pi/2)"].map((expr) => (
                  <button
                    key={expr}
                    type="button"
                    onClick={() => handleSend(expr)}
                    className="rounded-lg border border-amber-300 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-[#131824] dark:text-amber-200"
                  >
                    {expr}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Attached Document Banner */}
          {attachedDoc && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-indigo-50/70 px-4 py-2 text-xs dark:border-slate-800 dark:bg-indigo-950/30">
              <div className="flex items-center gap-2 truncate text-indigo-700 dark:text-indigo-300">
                <FileText className="h-4 w-4 shrink-0" />
                <span className="truncate font-semibold">
                  {isFr ? "RAG Document strict :" : "Strict Document RAG:"} {attachedDoc.title}
                </span>
              </div>
              <button
                type="button"
                aria-label={isFr ? "Détacher le document" : "Remove attached document"}
                onClick={() => {
                  setAttachedDocId(undefined);
                  setMode("standard");
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-indigo-500 hover:text-indigo-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Image Attachment Preview */}
          {imageDataUrl && (
            <div className="flex items-center gap-3 border-t border-slate-100 bg-slate-50 px-4 py-2 dark:border-[#2D3748] dark:bg-[#0A0E1A]">
              <img src={imageDataUrl} alt="Preview" className="h-12 w-12 rounded-lg object-cover" />
              <span className="flex-1 text-xs font-medium text-slate-600 dark:text-[#E2E8F0]">
                {s.ai.visionTool}
              </span>
              <button
                type="button"
                aria-label={isFr ? "Retirer l'image" : "Remove image"}
                onClick={() => setImageDataUrl(undefined)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Quota Reached / Upgrade Banner */}
          {quotaAlert && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
              <div className="flex min-w-0 flex-1 items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span className="font-medium">{quotaAlert.message}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    dismissQuotaAlert();
                    navigate("/subscriptions");
                  }}
                  className="btn-interactive rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  {isFr ? "Voir les forfaits" : "Upgrade Plan"}
                </button>
                <button
                  type="button"
                  aria-label={isFr ? "Fermer" : "Dismiss"}
                  onClick={dismissQuotaAlert}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Composer */}
          <div className="border-t border-slate-100 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:p-3 dark:border-[#2D3748]">
            <div className="flex items-end gap-1.5 sm:gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => setShowDocPicker(true)}
                title={s.ai.attachDoc}
                aria-label={s.ai.attachDoc}
                className={`btn-interactive inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                  attachedDocId
                    ? "border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-[#818CF8]"
                    : "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                }`}
              >
                <Paperclip className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={s.ai.attachImage}
                aria-label={s.ai.attachImage}
                className="btn-interactive inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
              >
                <ImagePlus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleVoiceInput}
                title={s.ai.voiceInput}
                aria-label={s.ai.voiceInput}
                className={`btn-interactive inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                  listening
                    ? "border-rose-500 bg-rose-50 text-rose-600 dark:bg-rose-950/60"
                    : "border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-[#2D3748] dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <textarea
                rows={1}
                enterKeyHint="send"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={listening ? s.ai.listening : s.ai.placeholder}
                className="max-h-32 min-h-[40px] sm:min-h-[44px] min-w-0 flex-1 resize-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white sm:px-3.5 sm:py-2.5"
              />
              <button
                type="button"
                disabled={isSending || (!inputText.trim() && !imageDataUrl)}
                onClick={() => handleSend()}
                aria-label={s.ai.send}
                className="btn-interactive inline-flex h-10 sm:h-11 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 sm:px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-40 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span className="hidden sm:inline">{s.ai.send}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Document Picker Modal (Single-Document RAG) */}
      <ModalContainer
        open={showDocPicker}
        onClose={() => setShowDocPicker(false)}
        title={s.ai.attachDoc}
        maxWidthClass="max-w-md"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {s.ai.attachDoc}
          </h3>
          <button
            type="button"
            aria-label={isFr ? "Fermer" : "Close"}
            onClick={() => setShowDocPicker(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
          {isFr
            ? "Le Tuteur IA répondra strictement à partir du document sélectionné et citera la source."
            : "The AI Tutor will ground its replies strictly in your chosen document and cite it."}
        </p>

        {/* Quick Upload Directly From AI Tutor */}
        <div className="mt-3 rounded-xl border border-indigo-200/80 bg-indigo-50/50 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
          <input
            ref={ragDocFileInputRef}
            type="file"
            accept=".pdf,.txt,image/png,image/jpeg"
            onChange={handleQuickDocUpload}
            className="hidden"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-indigo-800 dark:text-indigo-200">
              {isFr ? "PDF, TXT, JPG ou PNG (10 Mo max)" : "PDF, TXT, JPG, or PNG (10 MB max)"}
            </span>
            <button
              type="button"
              disabled={docUploadProgress !== null}
              onClick={() => ragDocFileInputRef.current?.click()}
              className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Paperclip className="h-3.5 w-3.5" />
              <span>{isFr ? "Importer un fichier" : "Upload New File"}</span>
            </button>
          </div>
          {docUploadProgress !== null && (
            <div className="mt-2.5 space-y-1">
              <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                <span>{isFr ? "Téléversement..." : "Uploading..."}</span>
                <span className="font-mono tabular-nums">{docUploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-150 dark:bg-indigo-400"
                  style={{ width: `${Math.max(5, docUploadProgress)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
          {state.documents.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-[#2D3748] dark:text-[#94A3B8]">
              <p>{isFr ? "Aucun document indexé pour l'instant." : "No study documents indexed yet."}</p>
              <button
                type="button"
                onClick={() => {
                  setShowDocPicker(false);
                  navigate("/contribute");
                }}
                className="mt-2 font-semibold text-indigo-600 hover:underline dark:text-[#818CF8]"
              >
                {isFr ? "Ouvrir l'espace Contributions" : "Open Contributions Hub"}
              </button>
            </div>
          ) : (
            state.documents.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  setAttachedDocId(doc.id);
                  setMode("rag_document");
                  setShowDocPicker(false);
                }}
                className={`flex w-full items-start justify-between rounded-xl border p-3 text-left text-xs transition ${
                  attachedDocId === doc.id
                    ? "border-indigo-600 bg-indigo-50 dark:border-[#818CF8] dark:bg-indigo-950/60"
                    : "border-slate-200 hover:bg-slate-50 dark:border-[#2D3748] dark:hover:bg-[#1E2433]"
                }`}
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{doc.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#94A3B8]">
                    {doc.subject} · {doc.level}
                  </p>
                </div>
                {attachedDocId === doc.id && <Check className="h-4 w-4 text-indigo-600 dark:text-[#818CF8]" />}
              </button>
            ))
          )}
        </div>
      </ModalContainer>

      {/* Cited Document Source Modal */}
      <ModalContainer
        open={Boolean(citedDocPreview)}
        onClose={() => setCitedDocPreview(null)}
        title={citedDocPreview?.title || "Source"}
        maxWidthClass="max-w-lg"
      >
        {citedDocPreview && (
          <>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-[#818CF8]">
                  {citedDocPreview.subject}
                </p>
                <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {citedDocPreview.title}
                </h3>
              </div>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setCitedDocPreview(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 max-h-64 overflow-y-auto rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-700 dark:bg-[#1E2433] dark:text-[#E2E8F0]">
              {citedDocPreview.excerpt}
            </div>
          </>
        )}
      </ModalContainer>

      {/* Share Chat Modal */}
      <ModalContainer
        open={Boolean(shareModal)}
        onClose={() => setShareModal(null)}
        title={s.ai.shareChat}
        maxWidthClass="max-w-md"
      >
        {shareModal && (
          <>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {s.ai.shareChat}
              </h3>
              <button
                type="button"
                aria-label={isFr ? "Fermer" : "Close"}
                onClick={() => setShareModal(null)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1E2433]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
              {copiedShare
                ? isFr
                  ? "Lien copié dans le presse-papiers !"
                  : "Share link copied to clipboard!"
                : isFr
                  ? "Lien public en lecture seule prêt :"
                  : "Read-only share link ready:"}
            </p>
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-700 dark:border-[#2D3748] dark:bg-[#1E2433] dark:text-[#E2E8F0]">
              <Link2 className="h-4 w-4 shrink-0 text-indigo-500 dark:text-[#818CF8]" />
              <span className="truncate">{`${getShareBaseUrl()}/${shareModal.shareHashUrl}`}</span>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={async () => {
                  const ok = await revokeSharedConversation(shareModal.shareId);
                  if (ok) setShareModal(null);
                }}
                className="btn-interactive inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{isFr ? "Révoquer le lien" : "Revoke Link"}</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `${getShareBaseUrl()}/${shareModal.shareHashUrl}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => {
                    if (isCapacitorNative()) {
                      e.preventDefault();
                      const waUrl = `https://wa.me/?text=${encodeURIComponent(
                        `${getShareBaseUrl()}/${shareModal.shareHashUrl}`
                      )}`;
                      Browser.open({ url: waUrl }).catch(() => {});
                    }
                  }}
                  className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const target = `/shared/${shareModal.shareId}`;
                    setShareModal(null);
                    navigate(target);
                  }}
                  className="btn-interactive inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>{isFr ? "Ouvrir l'aperçu" : "Open Preview"}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </ModalContainer>

      {/* Mobile History Drawer */}
      {showHistoryDrawer && (
        <div className="fixed inset-0 z-50 flex bg-slate-950/50 lg:hidden">
          <div className="pt-safe pb-safe flex w-72 max-w-[85vw] flex-col bg-white p-4 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {s.ai.history} ({filteredConversations.length})
              </h3>
              <div className="flex items-center gap-1">
                {state.conversations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(true)}
                    className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>{isFr ? "Purger" : "Clear"}</span>
                  </button>
                )}
                <button
                  type="button"
                  aria-label={isFr ? "Fermer" : "Close"}
                  onClick={() => setShowHistoryDrawer(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={historyQuery}
                onChange={(e) => {
                  setHistoryQuery(e.target.value);
                  setHistoryVisibleCount(10);
                }}
                placeholder={isFr ? "Chercher (titre, matière)..." : "Search history..."}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
              />
            </div>
            <div className="flex-1 space-y-1.5 overflow-y-auto">
              {pagedConversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`flex items-center gap-1 rounded-xl px-2 py-1.5 text-xs ${
                    conv.id === activeConv?.id
                      ? "bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-[#818CF8]"
                      : "text-slate-700 hover:bg-slate-100 dark:text-[#E2E8F0] dark:hover:bg-[#1E2433]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      selectConversation(conv.id);
                      setShowHistoryDrawer(false);
                    }}
                    className="min-w-0 flex-1 px-1 py-1 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-semibold">{conv.title}</p>
                      <span className="shrink-0 font-mono text-[10px] opacity-60 tabular-nums">
                        {conv.updatedAt}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-indigo-600/80 dark:text-indigo-300/80">
                      {conv.subject}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] opacity-75">
                      {conv.lastMessagePreview || ""}
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-label={isFr ? "Supprimer" : "Delete"}
                    onClick={() => setConfirmDeleteConv({ id: conv.id, title: conv.title })}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {hasMoreHistory && (
                <button
                  type="button"
                  onClick={() => setHistoryVisibleCount((n) => n + 10)}
                  className="mt-1 w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-indigo-600 dark:border-[#2D3748] dark:text-[#818CF8]"
                >
                  {isFr
                    ? `Charger plus (${filteredConversations.length - historyVisibleCount})`
                    : `Load more (${filteredConversations.length - historyVisibleCount})`}
                </button>
              )}
            </div>
          </div>
          <div className="flex-1" onClick={() => setShowHistoryDrawer(false)} />
        </div>
      )}

      {/* Report Modal */}
      <ModalContainer
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        title={s.ai.reportTitle}
        maxWidthClass="max-w-md"
      >
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {s.ai.reportTitle}
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">{s.ai.reportDesc}</p>
        <textarea
          rows={3}
          value={reportReason}
          onChange={(e) => setReportReason(e.target.value)}
          placeholder={
            isFr ? "Décrivez l'erreur constatée..." : "Describe the inaccuracy or issue..."
          }
          className="mt-4 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setReportTarget(null)}
            className="btn-interactive min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-[#94A3B8]"
          >
            {s.common.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              if (reportTarget !== null) {
                reportAiMessage(reportTarget, reportReason || "Academic review requested");
              }
              setReportTarget(null);
            }}
            className="btn-interactive min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            {s.common.submit}
          </button>
        </div>
      </ModalContainer>

      <ConfirmActionModal
        open={Boolean(confirmDeleteConv)}
        onClose={() => setConfirmDeleteConv(null)}
        onConfirm={() => {
          if (confirmDeleteConv) {
            deleteConversation(confirmDeleteConv.id);
          }
          setConfirmDeleteConv(null);
        }}
        title={isFr ? "Supprimer cette discussion ?" : "Delete this conversation?"}
        description={
          confirmDeleteConv
            ? isFr
              ? `La discussion « ${confirmDeleteConv.title} » et tous ses messages seront supprimés définitivement.`
              : `Conversation "${confirmDeleteConv.title}" and all its messages will be permanently deleted.`
            : ""
        }
        confirmLabel={s.common.delete}
        cancelLabel={s.common.cancel}
      />
      <ConfirmActionModal
        open={confirmClearAll}
        onClose={() => {
          if (!clearingAll) setConfirmClearAll(false);
        }}
        onConfirm={handleClearAllHistory}
        busy={clearingAll}
        title={isFr ? "Effacer tout l'historique IA (RGPD) ?" : "Clear all AI history (GDPR)?"}
        description={
          isFr
            ? `Les ${state.conversations.length} conversations IA, leurs liens partagés et leurs avis seront supprimés définitivement. Pensez à exporter vos données dans Paramètres avant.`
            : `All ${state.conversations.length} AI conversations, shared links, and feedback will be permanently erased. Export your data in Settings first if needed.`
        }
        confirmLabel={isFr ? "Tout effacer" : "Clear All"}
        cancelLabel={s.common.cancel}
      />
    </div>
  );
};

export const SharedChatView: React.FC<{ shareId: string }> = ({ shareId }) => {
  const { state, navigate, importSharedConversation, showToast } = useMindora();
  const isFr = state.language === AppLanguage.FR;
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<SharedChatSnapshot | null>(null);

  const loadSnapshot = async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(resolveApiUrl(`/api/ai/shared/${shareId}`));
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Shared conversation not found.");
      setSnapshot(data.snapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load shared chat.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareId]);

  const handleImport = async () => {
    if (!state.isAuthenticated) {
      showToast(
        isFr
          ? "Connectez-vous pour importer cette discussion dans votre Tuteur IA."
          : "Sign in to import and continue this chat in MINDORA.",
        "info"
      );
      navigate("/login");
      return;
    }
    setImporting(true);
    const convId = await importSharedConversation(shareId);
    setImporting(false);
    if (convId) navigate("/ai");
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 dark:bg-[#0A0E1A]">
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader
          title={snapshot?.title || "Shared AI Study Session"}
          subtitle={
            snapshot
              ? `${snapshot.subject} · ${snapshot.level} · Shared by ${snapshot.authorName} · ${snapshot.sharedAt}`
              : undefined
          }
          onBack={() => navigate("/home")}
          actions={
            snapshot && (
              <button
                type="button"
                disabled={importing}
                onClick={handleImport}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {importing
                    ? isFr
                      ? "Importation..."
                      : "Importing..."
                    : isFr
                      ? "Importer dans MINDORA"
                      : "Import to MINDORA"}
                </span>
              </button>
            )
          }
        />
        {loading && <ChatSkeleton />}
        {error && <ErrorRetryCard message={error} onRetry={loadSnapshot} />}
        {!loading && snapshot && (
          <div className="space-y-4">
            {snapshot.messages.map((msg) => (
              <MindoraCard
                key={msg.id}
                className={
                  msg.role === "user"
                    ? "ml-auto max-w-[85%] bg-indigo-600 text-white dark:bg-indigo-600"
                    : "max-w-[90%]"
                }
              >
                {msg.toolUsed && (
                  <p className="mb-1 text-[11px] font-semibold uppercase text-indigo-600 dark:text-indigo-400">
                    {msg.toolUsed}
                  </p>
                )}
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
              </MindoraCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
