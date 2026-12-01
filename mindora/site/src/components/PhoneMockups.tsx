import React, { useState } from "react";
import { BookOpen, Bot, CheckCircle2, Clock, Layers, Sparkles } from "lucide-react";
import { useI18n } from "../i18n";

type TabId = "tutor" | "exam" | "flashcards";

export function PhoneMockups() {
  const { dict } = useI18n();
  const [activeTab, setActiveTab] = useState<TabId>("tutor");

  const tabs: Array<{ id: TabId; label: string; icon: typeof Bot }> = [
    { id: "tutor", label: dict.phoneMockup.tabs.tutor, icon: Bot },
    { id: "exam", label: dict.phoneMockup.tabs.exam, icon: Clock },
    { id: "flashcards", label: dict.phoneMockup.tabs.flashcards, icon: Layers },
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label={dict.phoneMockup.tablistLabel}
        className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl border"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 min-h-12 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{
                backgroundColor: active ? "var(--brand)" : "transparent",
                color: active ? "var(--brand-on)" : "var(--text-secondary)",
              }}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Android Frame */}
      <div
        className="mx-auto max-w-[340px] rounded-[2rem] border-2 p-3 shadow-2xl"
        style={{
          backgroundColor: "var(--bg-elevated)",
          borderColor: "var(--border-strong)",
        }}
      >
        {/* Top Speaker / Status bar */}
        <div className="flex items-center justify-between px-4 pb-2.5 text-[11px] font-mono-code" style={{ color: "var(--text-muted)" }}>
          <span>09:41</span>
          <div className="w-16 h-1.5 rounded-full" style={{ backgroundColor: "var(--border-strong)" }} />
          <span>4G · 92%</span>
        </div>

        <div
          className="rounded-[1.4rem] border p-4 space-y-3.5 min-h-[360px] flex flex-col justify-between"
          style={{
            backgroundColor: "var(--bg-base)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {activeTab === "tutor" && (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
                  <span className="font-semibold" style={{ color: "var(--brand)" }}>
                    {dict.phoneMockup.tutor.header}
                  </span>
                  <span className="font-mono-code">{dict.phoneMockup.tutor.track}</span>
                </div>

                <div
                  className="p-3 rounded-xl border text-xs leading-relaxed ml-6"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                >
                  {dict.phoneMockup.tutor.question}
                </div>

                <div
                  className="p-3.5 rounded-xl border text-xs leading-relaxed space-y-2.5 mr-3"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--brand)" }}
                >
                  <div className="flex items-center gap-1.5 font-semibold" style={{ color: "var(--brand)" }}>
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{dict.phoneMockup.tutor.methodLabel}</span>
                  </div>
                  <p style={{ color: "var(--text-secondary)" }}>{dict.phoneMockup.tutor.answer}</p>
                  <div
                    className="pt-2 border-t flex items-center gap-1.5 text-[11px] font-mono-code"
                    style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>{dict.phoneMockup.tutor.citation}</span>
                  </div>
                </div>
              </div>

              <div
                className="px-3 py-2.5 rounded-xl border text-[11px] flex items-center justify-between"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
              >
                <span>{dict.phoneMockup.tutor.inputPlaceholder}</span>
                <span className="font-semibold" style={{ color: "var(--brand)" }}>
                  RAG
                </span>
              </div>
            </>
          )}

          {activeTab === "exam" && (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold" style={{ color: "var(--brand)" }}>
                    {dict.phoneMockup.exam.header}
                  </span>
                  <span className="font-mono-code tabular-nums" style={{ color: "var(--accent)" }}>
                    42:18
                  </span>
                </div>

                <div
                  className="p-3.5 rounded-xl border space-y-2"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                >
                  <div className="text-[11px] font-mono-code" style={{ color: "var(--text-muted)" }}>
                    {dict.phoneMockup.exam.questionNumber}
                  </div>
                  <p className="text-xs font-medium leading-relaxed">{dict.phoneMockup.exam.prompt}</p>
                </div>

                <div className="space-y-2">
                  {dict.phoneMockup.exam.options.map((opt, i) => (
                    <div
                      key={opt}
                      className="px-3 py-2 rounded-lg border text-xs flex items-center justify-between"
                      style={{
                        backgroundColor: i === 1 ? "var(--brand-soft)" : "var(--bg-surface)",
                        borderColor: i === 1 ? "var(--brand)" : "var(--border-subtle)",
                      }}
                    >
                      <span>{opt}</span>
                      {i === 1 && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--brand)" }} />}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono-code pt-2 border-t" style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}>
                <span>{dict.phoneMockup.exam.gradingNote}</span>
                <span>18 / 20</span>
              </div>
            </>
          )}

          {activeTab === "flashcards" && (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
                  <span className="font-semibold" style={{ color: "var(--brand)" }}>
                    {dict.phoneMockup.flashcards.header}
                  </span>
                  <span className="font-mono-code tabular-nums">{dict.phoneMockup.flashcards.dueCount}</span>
                </div>

                <div
                  className="p-4 rounded-xl border space-y-3"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--brand)" }}
                >
                  <div className="text-[11px] font-mono-code" style={{ color: "var(--text-muted)" }}>
                    {dict.phoneMockup.flashcards.deck}
                  </div>
                  <div className="text-sm font-semibold leading-snug">{dict.phoneMockup.flashcards.front}</div>
                  <div
                    className="pt-2.5 border-t text-xs font-mono-code"
                    style={{ borderColor: "var(--border-subtle)", color: "var(--success)" }}
                  >
                    {dict.phoneMockup.flashcards.back}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono-code">
                {dict.phoneMockup.flashcards.intervals.map((iv) => (
                  <div
                    key={iv.label}
                    className="py-2 px-1 rounded-lg border"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  >
                    <div className="font-semibold">{iv.label}</div>
                    <div style={{ color: "var(--text-muted)" }}>{iv.delay}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
