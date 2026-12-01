import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Lock, Search, ShieldCheck } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useI18n } from "../i18n";

interface StudentSummary {
  id: string;
  email: string;
  full_name: string | null;
}

interface StudentExamAnswer {
  question_id: string;
  position: number;
  question_type: string;
  prompt: string;
  user_answer: string | null;
  is_correct: boolean | null;
  points_awarded: number;
}

interface StudentExamItem {
  id: string;
  title: string;
  subject: string;
  academic_level: string | null;
  status: string;
  score: number | null;
  question_count: number;
  duration_minutes: number;
  feedback_summary: string | null;
  answers: StudentExamAnswer[];
}

interface ReadResponse {
  student_id: string;
  justification_request_id: string;
  reason: string;
  exams: StudentExamItem[];
}

export function ExamInspectionPage() {
  const { dict } = useI18n();
  const [searchParams] = useSearchParams();
  const initialStudent = searchParams.get("studentId") || "";

  const [query, setQuery] = useState("");
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState(initialStudent);
  const [reason, setReason] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [result, setResult] = useState<ReadResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchStudents = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    try {
      const qs = query.trim() ? `?search=${encodeURIComponent(query.trim())}&limit=25` : "?limit=25";
      const rows = await apiRequest<StudentSummary[]>(`/admin/users${qs}`);
      setStudents(rows);
      if (!selectedStudentId && rows.length > 0) {
        setSelectedStudentId(rows[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  useEffect(() => {
    searchStudents();
  }, []);

  const requestAndInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || reason.trim().length < 10) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const req = await apiRequest<{ id: string }>(
        `/admin/students/${selectedStudentId}/exams/read-request`,
        {
          method: "POST",
          body: JSON.stringify({
            reason: reason.trim(),
            ticket_id: ticketId.trim() || null,
            ttl_minutes: 30,
          }),
        }
      );
      const data = await apiRequest<ReadResponse>(
        `/admin/students/${selectedStudentId}/exams?request_id=${encodeURIComponent(req.id)}`
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{dict.examAudit.title}</h1>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          {dict.examAudit.subtitle}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg border text-sm"
          style={{ backgroundColor: "var(--danger-soft)", borderColor: "var(--danger)", color: "var(--danger)" }}
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          className="lg:col-span-4 p-5 rounded-xl border space-y-4"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <form onSubmit={searchStudents} className="space-y-3">
            <label htmlFor="student-search" className="block text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
              {dict.examAudit.selectStudent}
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-4" style={{ color: "var(--text-muted)" }} />
                <input
                  id="student-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={dict.examAudit.searchStudentPlaceholder}
                  className="w-full pl-9 pr-3 min-h-12 rounded-lg border text-sm"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                />
              </div>
              <button
                type="submit"
                className="px-4 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                {dict.common.search}
              </button>
            </div>
          </form>

          <div className="space-y-1.5 max-h-80 overflow-y-auto">
            {students.map((s) => {
              const active = selectedStudentId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudentId(s.id);
                    setResult(null);
                  }}
                  className="w-full text-left p-3 min-h-12 rounded-lg border cursor-pointer"
                  style={{
                    backgroundColor: active ? "var(--brand-soft)" : "var(--bg-elevated)",
                    borderColor: active ? "var(--brand)" : "var(--border-subtle)",
                  }}
                >
                  <div className="font-medium text-sm truncate">{s.full_name || s.email}</div>
                  <div className="text-xs font-mono-code truncate" style={{ color: "var(--text-muted)" }}>
                    {s.email}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <form
            onSubmit={requestAndInspect}
            className="p-5 rounded-xl border space-y-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div>
              <label htmlFor="audit-reason" className="block text-xs font-semibold mb-1.5" style={{ color: "var(--text-secondary)" }}>
                {dict.examAudit.reasonLabel}
              </label>
              <textarea
                id="audit-reason"
                required
                minLength={10}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={dict.examAudit.reasonPlaceholder}
                className="w-full p-3 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]">
                <label htmlFor="audit-ticket" className="block text-xs font-semibold mb-1.5" style={{ color: "var(--text-secondary)" }}>
                  {dict.examAudit.ticketOptional}
                </label>
                <input
                  id="audit-ticket"
                  value={ticketId}
                  onChange={(e) => setTicketId(e.target.value)}
                  placeholder="UUID"
                  className="w-full px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                />
              </div>

              <button
                type="submit"
                disabled={busy || !selectedStudentId || reason.trim().length < 10}
                className="inline-flex items-center gap-2 px-5 min-h-12 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{dict.examAudit.requestAccess}</span>
              </button>
            </div>
          </form>

          {result && (
            <div
              onCopy={(e) => e.preventDefault()}
              onCut={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
              className="space-y-4 select-none"
            >
              <div
                className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs"
                style={{ backgroundColor: "var(--info-soft)", borderColor: "var(--info)", color: "var(--info)" }}
              >
                <span className="font-semibold">{dict.examAudit.accessGrantedBanner}</span>
                <span className="inline-flex items-center gap-1.5 font-mono-code">
                  <Lock className="w-3.5 h-3.5" />
                  {dict.examAudit.copyDisabledNotice}
                </span>
              </div>

              {result.exams.length === 0 ? (
                <div
                  className="p-6 rounded-xl border text-center text-sm"
                  style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
                >
                  {dict.examAudit.noExamsFound}
                </div>
              ) : (
                result.exams.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-5 rounded-xl border space-y-4"
                    style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: "var(--border-subtle)" }}>
                      <div>
                        <h2 className="font-bold text-base">{ex.title}</h2>
                        <div className="text-xs font-mono-code" style={{ color: "var(--text-secondary)" }}>
                          {ex.subject} · {ex.academic_level || "—"} · {ex.status}
                        </div>
                      </div>
                      <div className="text-lg font-bold font-mono-code tabular-nums" style={{ color: "var(--brand)" }}>
                        {dict.examAudit.score}: {ex.score ?? "—"}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {ex.answers.map((ans) => (
                        <div
                          key={ans.question_id}
                          className="p-3 rounded-lg border text-sm space-y-1"
                          style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                        >
                          <div className="text-xs font-mono-code" style={{ color: "var(--text-muted)" }}>
                            {dict.examAudit.questionLabel} #{ans.position} ({ans.question_type}) · {ans.points_awarded} pt
                          </div>
                          <div className="font-medium">{ans.prompt}</div>
                          <div className="text-xs" style={{ color: ans.is_correct ? "var(--success)" : "var(--warning)" }}>
                            {dict.examAudit.studentAnswer}: {ans.user_answer ?? "—"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
