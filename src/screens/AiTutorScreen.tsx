import React, { useEffect, useRef, useState } from "react";
import {
  Calculator,
  Flag,
  History,
  ImagePlus,
  Mic,
  MicOff,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  AppBadge,
  AppSurface,
  ConfirmDialog,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { useStrings } from "../i18n/strings";
import { useMindora } from "../state/MindoraContext";

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export const AiTutorScreen: React.FC = () => {
  const {
    state,
    startNewConversation,
    selectConversation,
    deleteConversation,
    sendAiMessage,
    sendAiVisionMessage,
    sendAiVoiceTranscript,
    reportAiMessage,
  } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  const [input, setInput] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{ id: string; excerpt: string } | null>(null);
  const [reportReason, setReportReason] = useState("Inaccurate explanation");
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const endOfChatRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const activeConv = state.conversations.find((c) => c.id === state.activeConversationId) ?? null;

  useEffect(() => {
    endOfChatRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConv?.messages.length, state.aiSending]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      recognitionRef.current?.stop();
    };
  }, []);

  const samplePrompts = isFr
    ? [
        "Résoudre 2x² - 5x - 3 = 0 étape par étape",
        "Calculer 15 * sqrt(144) / 3",
        "Expliquer les lois de Newton simplement",
        "Résumer la dérivation pour l'examen",
      ]
    : [
        "Solve 2x² - 5x - 3 = 0 step by step",
        "Calculate 15 * sqrt(144) / 3",
        "Explain Newton's Second Law with an example",
        "Key formulas in Differential Equations",
      ];

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || state.aiSending) return;
    const text = input;
    setInput("");
    await sendAiMessage(text);
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        void sendAiVisionMessage(input.trim() || (isFr ? "Analyse cet exercice" : "Solve this attached exercise"), reader.result, file.name);
        setInput("");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const toggleSpeak = (msgId: string, content: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speakingMsgId === msgId) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = isFr ? "fr-FR" : "en-US";
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);
    setSpeakingMsgId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const toggleVoiceDictation = () => {
    setVoiceNote(null);
    if (listeningVoice) {
      recognitionRef.current?.stop();
      setListeningVoice(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setVoiceNote(
        isFr
          ? "La dictée vocale n'est pas prise en charge par ce navigateur."
          : "Speech recognition is unavailable in this browser."
      );
      return;
    }
    const rec = new Rec();
    rec.lang = isFr ? "fr-FR" : "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      setListeningVoice(false);
      if (transcript) {
        void sendAiVoiceTranscript(transcript);
      }
    };
    rec.onerror = () => {
      setListeningVoice(false);
      setVoiceNote(isFr ? "Impossible d'écouter le micro." : "Could not capture microphone audio.");
    };
    rec.onend = () => setListeningVoice(false);
    recognitionRef.current = rec;
    setListeningVoice(true);
    rec.start();
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] md:h-screen">
      <MindoraTopBar
        title={s.tabAiTutor}
        rightContent={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startNewConversation}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-indigo-100 dark:hover:bg-indigo-900/60"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{s.newChat}</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen((o) => !o)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <History className="w-3.5 h-3.5" />
              <span>{s.chatHistory}</span>
            </button>
          </div>
        }
      />

      <div className="flex-1 flex min-h-0 max-w-5xl w-full mx-auto relative">
        {/* Conversation History Panel */}
        {historyOpen && (
          <aside className="w-72 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex flex-col gap-2 overflow-y-auto z-10 absolute inset-y-0 left-0 md:static shadow-xl md:shadow-none">
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {s.chatHistory} ({state.conversations.length})
              </span>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="md:hidden p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {state.conversations.length === 0 ? (
              <p className="text-xs text-slate-500 px-2 py-4">
                {isFr ? "Aucune conversation enregistrée." : "No conversations yet."}
              </p>
            ) : (
              state.conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`group flex items-center justify-between gap-2 p-2.5 rounded-xl border text-left transition ${
                    conv.id === state.activeConversationId
                      ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40"
                      : "border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      selectConversation(conv.id);
                      setHistoryOpen(false);
                    }}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {conv.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {conv.messages.length} {isFr ? "messages" : "messages"}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label="Delete conversation"
                    onClick={() => setDeleteTargetId(conv.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </aside>
        )}

        {/* Chat Stream */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
            {!activeConv || activeConv.messages.length === 0 ? (
              <div className="max-w-xl mx-auto py-8 space-y-6 text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                    {isFr ? "Tuteur IA MINDORA" : "MINDORA AI Study Tutor"}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {isFr
                      ? `Mode ${state.profile.explanationStyle} · Calculatrice scientifique & recherche dans tes fiches activées.`
                      : `Style: ${state.profile.explanationStyle} · Built-in math calculator & local study notes RAG active.`}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                  {samplePrompts.map((p) => (
                    <AppSurface
                      key={p}
                      onClick={() => void sendAiMessage(p)}
                      className="p-3.5 text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      {p}
                    </AppSurface>
                  ))}
                </div>
              </div>
            ) : (
              activeConv.messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div key={msg.id} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 space-y-2 ${
                        isUser
                          ? "bg-indigo-600 text-white"
                          : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-xs"
                      }`}
                    >
                      {msg.attachmentPreviewUrl && (
                        <img
                          src={msg.attachmentPreviewUrl}
                          alt={msg.attachmentLabel || "Attachment"}
                          className="max-h-48 rounded-xl object-contain bg-slate-950/20"
                        />
                      )}
                      {msg.attachmentLabel && !msg.attachmentPreviewUrl && (
                        <div className="text-xs opacity-80 font-medium">[{msg.attachmentLabel}]</div>
                      )}

                      <div className="text-sm leading-relaxed whitespace-pre-wrap">
                        {msg.content || (state.aiSending ? "..." : "")}
                      </div>

                      {!isUser && msg.toolsUsed.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {msg.toolsUsed.map((tool, i) => (
                            <AppBadge
                              key={`${tool.name}-${i}`}
                              tone="info"
                              icon={
                                tool.name === "calculator" ? (
                                  <Calculator className="w-3 h-3" />
                                ) : (
                                  <Search className="w-3 h-3" />
                                )
                              }
                              label={tool.detail ? `${tool.name}: ${tool.detail}` : tool.name}
                            />
                          ))}
                        </div>
                      )}

                      {!isUser && msg.content && (
                        <div className="flex items-center gap-3 pt-1 text-xs text-slate-500 dark:text-slate-400">
                          <button
                            type="button"
                            onClick={() => toggleSpeak(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400"
                          >
                            {speakingMsgId === msg.id ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5" />
                                <span>{s.stopListening}</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5" />
                                <span>{s.listen}</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReportTarget({ id: msg.id, excerpt: msg.content })}
                            className="inline-flex items-center gap-1 hover:text-amber-600"
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span>{s.report}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={endOfChatRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4">
            {voiceNote && (
              <div className="mb-2 text-xs text-amber-600 dark:text-amber-400 px-1">{voiceNote}</div>
            )}
            <form onSubmit={(e) => void handleSend(e)} className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
              <button
                type="button"
                aria-label={s.attach}
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <ImagePlus className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label={s.voiceInput}
                onClick={toggleVoiceDictation}
                className={`p-2.5 rounded-xl border shrink-0 transition ${
                  listeningVoice
                    ? "border-red-500 bg-red-50 dark:bg-red-950/50 text-red-600"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {listeningVoice ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={s.askAnything}
                className="flex-1 resize-none px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={state.aiSending || !input.trim()}
                aria-label={s.send}
                className="p-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center gap-1.5 shrink-0 transition"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">{s.send}</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title={isFr ? "Supprimer la conversation ?" : "Delete conversation?"}
        message={
          isFr
            ? "Cette discussion sera définitivement retirée de ton historique local."
            : "This conversation will be permanently removed from your history."
        }
        confirmLabel={s.deleteLabel}
        cancelLabel={s.cancel}
        destructive
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) deleteConversation(deleteTargetId);
          setDeleteTargetId(null);
        }}
      />

      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              {isFr ? "Signaler la réponse" : "Report AI Response"}
            </h3>
            <input
              type="text"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300"
              >
                {s.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  reportAiMessage(reportTarget.id, reportTarget.excerpt, reportReason);
                  setReportTarget(null);
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                {s.report}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
