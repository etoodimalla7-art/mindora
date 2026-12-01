import React, { useEffect, useState } from "react";
import { Check, Edit3, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { apiRequest } from "../lib/api";
import { useI18n } from "../i18n";
import { ErrorBanner, TableSkeleton, useToast } from "../components/UiFeedback";

type TabKey = "subjects" | "chapters" | "questions" | "validation" | "exams" | "announcements";

interface SubjectItem {
  id: string;
  slug: string;
  name_fr: string;
  name_en: string;
  exam_systems: string[];
  display_order: number;
  is_active: boolean;
  deleted_at?: string | null;
}

interface ChapterItem {
  id: string;
  subject_id: string;
  title_fr: string;
  title_en: string;
  summary_fr?: string | null;
  summary_en?: string | null;
  level?: string | null;
  order_index: number;
  is_published: boolean;
}

interface QuestionReviewEntry {
  decision: string;
  reviewer_id?: string | null;
  reviewer_email?: string | null;
  comment?: string | null;
  at: string;
}

interface QuestionItem {
  id: string;
  chapter_id: string;
  subject_id?: string | null;
  question_type: "mcq" | "true_false" | "text";
  prompt: string;
  options: string[];
  correct_answer: string;
  explanation?: string | null;
  difficulty: "easy" | "medium" | "hard";
  points: number;
  review_status: "pending" | "approved" | "rejected";
  review_comment?: string | null;
  review_history?: QuestionReviewEntry[];
  created_by?: string | null;
}

interface ExamTemplateItem {
  id: string;
  title: string;
  subject_id?: string | null;
  subject: string;
  exam_system: string;
  exam_level: string;
  question_count: number;
  duration_minutes: number;
  question_mode: "mcq" | "true_false" | "mixed";
  difficulty: "easy" | "medium" | "hard";
  is_published: boolean;
}

interface AnnouncementItem {
  id: string;
  title_fr: string;
  title_en: string;
  body_fr: string;
  body_en: string;
  audience: "all" | "students" | "premium" | "free";
  priority: "info" | "normal" | "urgent";
  is_published: boolean;
}

export function CurriculumPage() {
  const { dict, locale } = useI18n();
  const { pushToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("subjects");
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [exams, setExams] = useState<ExamTemplateItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [selectedChapterId, setSelectedChapterId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Subject form
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [subSlug, setSubSlug] = useState("");
  const [subFr, setSubFr] = useState("");
  const [subEn, setSubEn] = useState("");
  const [subSystems, setSubSystems] = useState("BAC,GCE_A_LEVEL");
  const [subOrder, setSubOrder] = useState(1);

  // Chapter form
  const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
  const [chSubjectId, setChSubjectId] = useState("");
  const [chFr, setChFr] = useState("");
  const [chEn, setChEn] = useState("");
  const [chLevel, setChLevel] = useState("Terminale");
  const [chOrder, setChOrder] = useState(1);

  // Question form
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [qChapterId, setQChapterId] = useState("");
  const [qType, setQType] = useState<"mcq" | "true_false" | "text">("mcq");
  const [qPrompt, setQPrompt] = useState("");
  const [qOptionsText, setQOptionsText] = useState("A\nB\nC\nD");
  const [qCorrect, setQCorrect] = useState("");
  const [qExplanation, setQExplanation] = useState("");
  const [qDifficulty, setQDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [qPoints, setQPoints] = useState(1);

  // 2nd Reviewer comments keyed by question ID
  const [reviewComments, setReviewComments] = useState<Record<string, string>>({});

  // Exam form
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [exTitle, setExTitle] = useState("");
  const [exSubject, setExSubject] = useState("Mathematics");
  const [exSystem, setExSystem] = useState("BAC");
  const [exLevel, setExLevel] = useState("Terminale");
  const [exCount, setExCount] = useState(20);
  const [exDuration, setExDuration] = useState(60);
  const [exMode, setExMode] = useState<"mcq" | "true_false" | "mixed">("mixed");

  // Announcement form
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annTitleFr, setAnnTitleFr] = useState("");
  const [annTitleEn, setAnnTitleEn] = useState("");
  const [annBodyFr, setAnnBodyFr] = useState("");
  const [annBodyEn, setAnnBodyEn] = useState("");
  const [annAudience, setAnnAudience] = useState<"all" | "students" | "premium" | "free">("all");
  const [annPriority, setAnnPriority] = useState<"info" | "normal" | "urgent">("normal");

  const loadAll = async () => {
    setError(null);
    if (subjects.length === 0 && questions.length === 0) setLoading(true);
    try {
      const [subs, chaps, qs, exs, anns] = await Promise.all([
        apiRequest<SubjectItem[]>("/admin/subjects"),
        apiRequest<ChapterItem[]>(
          selectedSubjectId ? `/admin/chapters?subject_id=${encodeURIComponent(selectedSubjectId)}` : "/admin/chapters"
        ),
        apiRequest<QuestionItem[]>(
          selectedChapterId ? `/admin/questions?chapter_id=${encodeURIComponent(selectedChapterId)}` : "/admin/questions"
        ),
        apiRequest<ExamTemplateItem[]>("/admin/exams"),
        apiRequest<AnnouncementItem[]>("/admin/announcements"),
      ]);
      setSubjects(subs);
      setChapters(chaps);
      setQuestions(qs);
      setExams(exs);
      setAnnouncements(anns);
      if (!chSubjectId && subs.length > 0) setChSubjectId(subs[0].id);
      if (!qChapterId && chaps.length > 0) setQChapterId(chaps[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [selectedSubjectId, selectedChapterId]);

  const notifySaved = () => {
    setInfoMsg(dict.common.successSaved);
    pushToast(dict.common.successSaved);
    setTimeout(() => setInfoMsg(null), 2500);
  };

  const submitSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const systems = subSystems
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      if (editingSubjectId) {
        await apiRequest(`/admin/subjects/${editingSubjectId}`, {
          method: "PUT",
          body: JSON.stringify({
            name_fr: subFr,
            name_en: subEn,
            exam_systems: systems,
            display_order: Number(subOrder),
          }),
        });
      } else {
        await apiRequest("/admin/subjects", {
          method: "POST",
          body: JSON.stringify({
            slug: subSlug.trim().toLowerCase(),
            name_fr: subFr,
            name_en: subEn,
            exam_systems: systems,
            display_order: Number(subOrder),
            is_active: true,
          }),
        });
      }
      setEditingSubjectId(null);
      setSubSlug("");
      setSubFr("");
      setSubEn("");
      notifySaved();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const deleteSubject = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/admin/subjects/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const targetSub = chSubjectId || selectedSubjectId || subjects[0]?.id;
    if (!targetSub) return;
    try {
      if (editingChapterId) {
        await apiRequest(`/admin/chapters/${editingChapterId}`, {
          method: "PUT",
          body: JSON.stringify({
            title_fr: chFr,
            title_en: chEn,
            level: chLevel,
            order_index: Number(chOrder),
          }),
        });
      } else {
        await apiRequest("/admin/chapters", {
          method: "POST",
          body: JSON.stringify({
            subject_id: targetSub,
            title_fr: chFr,
            title_en: chEn,
            level: chLevel,
            order_index: Number(chOrder),
            is_published: true,
          }),
        });
      }
      setEditingChapterId(null);
      setChFr("");
      setChEn("");
      notifySaved();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const deleteChapter = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/admin/chapters/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const targetChap = qChapterId || selectedChapterId || chapters[0]?.id;
    if (!targetChap) return;
    const options =
      qType === "mcq"
        ? qOptionsText
            .split("\n")
            .map((x) => x.trim())
            .filter(Boolean)
        : qType === "true_false"
        ? ["true", "false"]
        : [];
    try {
      if (editingQuestionId) {
        await apiRequest(`/admin/questions/${editingQuestionId}`, {
          method: "PUT",
          body: JSON.stringify({
            question_type: qType,
            prompt: qPrompt,
            options,
            correct_answer: qCorrect,
            explanation: qExplanation || null,
            difficulty: qDifficulty,
            points: Number(qPoints),
          }),
        });
      } else {
        await apiRequest("/admin/questions", {
          method: "POST",
          body: JSON.stringify({
            chapter_id: targetChap,
            question_type: qType,
            prompt: qPrompt,
            options,
            correct_answer: qCorrect,
            explanation: qExplanation || null,
            difficulty: qDifficulty,
            points: Number(qPoints),
          }),
        });
      }
      setEditingQuestionId(null);
      setQPrompt("");
      setQCorrect("");
      setQExplanation("");
      notifySaved();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const deleteQuestion = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/admin/questions/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const approveQuestion = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/admin/questions/${id}/approve`, {
        method: "POST",
        body: JSON.stringify({ comment: reviewComments[id] || null }),
      });
      setReviewComments((prev) => ({ ...prev, [id]: "" }));
      notifySaved();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const rejectQuestion = async (id: string) => {
    const comment = (reviewComments[id] || "").trim();
    if (comment.length < 3) {
      setError(dict.curriculum.reviewCommentPlaceholder);
      return;
    }
    setError(null);
    try {
      await apiRequest(`/admin/questions/${id}/reject`, {
        method: "POST",
        body: JSON.stringify({ comment }),
      });
      setReviewComments((prev) => ({ ...prev, [id]: "" }));
      notifySaved();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        title: exTitle,
        subject: exSubject,
        exam_system: exSystem,
        exam_level: exLevel,
        question_count: Number(exCount),
        duration_minutes: Number(exDuration),
        question_mode: exMode,
        difficulty: "medium",
        is_published: true,
      };
      if (editingExamId) {
        await apiRequest(`/admin/exams/${editingExamId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/exams", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setEditingExamId(null);
      setExTitle("");
      notifySaved();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const deleteExam = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/admin/exams/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload = {
        title_fr: annTitleFr,
        title_en: annTitleEn,
        body_fr: annBodyFr,
        body_en: annBodyEn,
        audience: annAudience,
        priority: annPriority,
        is_published: true,
      };
      if (editingAnnId) {
        await apiRequest(`/admin/announcements/${editingAnnId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/admin/announcements", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      setEditingAnnId(null);
      setAnnTitleFr("");
      setAnnTitleEn("");
      setAnnBodyFr("");
      setAnnBodyEn("");
      notifySaved();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const deleteAnnouncement = async (id: string) => {
    setError(null);
    try {
      await apiRequest(`/admin/announcements/${id}`, { method: "DELETE" });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const pendingQuestions = questions.filter((q) => q.review_status === "pending");

  const tabs: Array<{ key: TabKey; label: string; count?: number }> = [
    { key: "subjects", label: dict.curriculum.tabSubjects, count: subjects.length },
    { key: "chapters", label: dict.curriculum.tabChapters, count: chapters.length },
    { key: "questions", label: dict.curriculum.tabQuestions, count: questions.length },
    { key: "validation", label: dict.curriculum.tabValidation, count: pendingQuestions.length },
    { key: "exams", label: dict.curriculum.tabExams, count: exams.length },
    { key: "announcements", label: dict.curriculum.tabAnnouncements, count: announcements.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{dict.curriculum.title}</h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {dict.curriculum.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <RefreshCw className="w-4 h-4" />
          <span>{dict.common.refresh}</span>
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadAll} retryLabel={dict.common.retry} />}
      {loading && subjects.length === 0 && <TableSkeleton rows={4} cols={4} />}
      {infoMsg && (
        <div
          className="p-3 rounded-lg border text-sm"
          style={{ backgroundColor: "var(--success-soft)", borderColor: "var(--success)", color: "var(--success)" }}
        >
          {infoMsg}
        </div>
      )}

      <div
        role="tablist"
        aria-label={dict.curriculum.title}
        className="flex flex-wrap gap-2 border-b pb-3"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.key)}
              className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold border cursor-pointer"
              style={{
                backgroundColor: active ? "var(--brand)" : "var(--bg-surface)",
                borderColor: active ? "var(--brand)" : "var(--border-subtle)",
                color: active ? "var(--brand-on)" : "var(--text-secondary)",
              }}
            >
              <span>{t.label}</span>
              <span className="font-mono-code opacity-85">({t.count ?? 0})</span>
            </button>
          );
        })}
      </div>

      {tab === "subjects" && (
        <div className="space-y-6">
          <form
            onSubmit={submitSubject}
            className="p-5 rounded-xl border grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.slug}
              </label>
              <input
                required={!editingSubjectId}
                disabled={!!editingSubjectId}
                value={subSlug}
                onChange={(e) => setSubSlug(e.target.value)}
                placeholder="mathematics"
                className="w-full px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.nameFr}
              </label>
              <input
                required
                value={subFr}
                onChange={(e) => setSubFr(e.target.value)}
                placeholder="Mathématiques"
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.nameEn}
              </label>
              <input
                required
                value={subEn}
                onChange={(e) => setSubEn(e.target.value)}
                placeholder="Mathematics"
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.systems}
              </label>
              <input
                value={subSystems}
                onChange={(e) => setSubSystems(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={subOrder}
                onChange={(e) => setSubOrder(parseInt(e.target.value, 10) || 0)}
                aria-label={dict.curriculum.order}
                className="w-20 px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                <Plus className="w-4 h-4" />
                <span>{editingSubjectId ? dict.common.save : dict.common.create}</span>
              </button>
            </div>
          </form>

          <div
            className="rounded-xl border overflow-x-auto"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-xs" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
                  <th className="p-3">{dict.curriculum.order}</th>
                  <th className="p-3">{dict.curriculum.slug}</th>
                  <th className="p-3">{dict.curriculum.nameFr}</th>
                  <th className="p-3">{dict.curriculum.nameEn}</th>
                  <th className="p-3">{dict.curriculum.systems}</th>
                  <th className="p-3 text-right">{dict.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {subjects.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center" style={{ color: "var(--text-muted)" }}>
                      {dict.common.noData}
                    </td>
                  </tr>
                ) : (
                  subjects.map((s) => (
                    <tr key={s.id} className="border-b last:border-b-0" style={{ borderColor: "var(--border-subtle)" }}>
                      <td className="p-3 font-mono-code">{s.display_order}</td>
                      <td className="p-3 font-mono-code text-xs" style={{ color: "var(--brand)" }}>{s.slug}</td>
                      <td className="p-3 font-medium">{s.name_fr}</td>
                      <td className="p-3">{s.name_en}</td>
                      <td className="p-3 text-xs font-mono-code">{(s.exam_systems || []).join(", ") || "—"}</td>
                      <td className="p-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            aria-label={`${dict.common.edit} ${s.slug}`}
                            onClick={() => {
                              setEditingSubjectId(s.id);
                              setSubSlug(s.slug);
                              setSubFr(s.name_fr);
                              setSubEn(s.name_en);
                              setSubSystems((s.exam_systems || []).join(","));
                              setSubOrder(s.display_order);
                            }}
                            className="min-h-12 min-w-12 flex items-center justify-center rounded-lg border cursor-pointer"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`${dict.common.delete} ${s.slug}`}
                            onClick={() => deleteSubject(s.id)}
                            className="min-h-12 min-w-12 flex items-center justify-center rounded-lg cursor-pointer"
                            style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "chapters" && (
        <div className="space-y-6">
          <form
            onSubmit={submitChapter}
            className="p-5 rounded-xl border grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.subject}
              </label>
              <select
                value={chSubjectId}
                onChange={(e) => {
                  setChSubjectId(e.target.value);
                  setSelectedSubjectId(e.target.value);
                }}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {locale === "fr" ? s.name_fr : s.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.titleFr}
              </label>
              <input
                required
                value={chFr}
                onChange={(e) => setChFr(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.titleEn}
              </label>
              <input
                required
                value={chEn}
                onChange={(e) => setChEn(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.level}
              </label>
              <input
                value={chLevel}
                onChange={(e) => setChLevel(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={chOrder}
                onChange={(e) => setChOrder(parseInt(e.target.value, 10) || 0)}
                aria-label={dict.curriculum.order}
                className="w-20 px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                <Plus className="w-4 h-4" />
                <span>{editingChapterId ? dict.common.save : dict.common.create}</span>
              </button>
            </div>
          </form>

          <div
            className="rounded-xl border overflow-x-auto"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b text-xs" style={{ borderColor: "var(--border-subtle)", color: "var(--text-secondary)" }}>
                  <th className="p-3">{dict.curriculum.order}</th>
                  <th className="p-3">{dict.curriculum.titleFr}</th>
                  <th className="p-3">{dict.curriculum.titleEn}</th>
                  <th className="p-3">{dict.curriculum.level}</th>
                  <th className="p-3 text-right">{dict.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {chapters.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center" style={{ color: "var(--text-muted)" }}>
                      {dict.common.noData}
                    </td>
                  </tr>
                ) : (
                  chapters.map((c) => (
                    <tr key={c.id} className="border-b last:border-b-0" style={{ borderColor: "var(--border-subtle)" }}>
                      <td className="p-3 font-mono-code">{c.order_index}</td>
                      <td className="p-3 font-medium">{c.title_fr}</td>
                      <td className="p-3">{c.title_en}</td>
                      <td className="p-3 text-xs">{c.level || "—"}</td>
                      <td className="p-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            aria-label={`${dict.common.edit} ${c.title_fr}`}
                            onClick={() => {
                              setEditingChapterId(c.id);
                              setChSubjectId(c.subject_id);
                              setChFr(c.title_fr);
                              setChEn(c.title_en);
                              setChLevel(c.level || "");
                              setChOrder(c.order_index);
                            }}
                            className="min-h-12 min-w-12 flex items-center justify-center rounded-lg border cursor-pointer"
                            style={{ borderColor: "var(--border-subtle)" }}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`${dict.common.delete} ${c.title_fr}`}
                            onClick={() => deleteChapter(c.id)}
                            className="min-h-12 min-w-12 flex items-center justify-center rounded-lg cursor-pointer"
                            style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "questions" && (
        <div className="space-y-6">
          <form
            onSubmit={submitQuestion}
            className="p-5 rounded-xl border grid grid-cols-1 md:grid-cols-4 gap-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.chapter}
              </label>
              <select
                value={qChapterId}
                onChange={(e) => {
                  setQChapterId(e.target.value);
                  setSelectedChapterId(e.target.value);
                }}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {locale === "fr" ? c.title_fr : c.title_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.questionType}
              </label>
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value as "mcq" | "true_false" | "text")}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <option value="mcq">QCM (MCQ)</option>
                <option value="true_false">Vrai / Faux</option>
                <option value="text">Réponse libre</option>
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.difficulty}
              </label>
              <select
                value={qDifficulty}
                onChange={(e) => setQDifficulty(e.target.value as "easy" | "medium" | "hard")}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.points}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={qPoints}
                onChange={(e) => setQPoints(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.prompt}
              </label>
              <textarea
                required
                rows={3}
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                className="w-full p-3 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            {qType === "mcq" && (
              <div>
                <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                  {dict.curriculum.options}
                </label>
                <textarea
                  rows={3}
                  value={qOptionsText}
                  onChange={(e) => setQOptionsText(e.target.value)}
                  className="w-full p-3 rounded-lg border text-sm font-mono-code"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                />
              </div>
            )}
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.correctAnswer}
              </label>
              <input
                required
                value={qCorrect}
                onChange={(e) => setQCorrect(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
              <label className="block text-xs mt-2 mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.explanation}
              </label>
              <input
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>

            <div className="md:col-span-4 flex justify-end gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                <Plus className="w-4 h-4" />
                <span>{editingQuestionId ? dict.common.save : dict.common.create}</span>
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {questions.map((q) => (
              <div
                key={q.id}
                className="p-4 rounded-xl border flex flex-wrap items-start justify-between gap-4"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <div className="space-y-1 max-w-3xl">
                  <div className="text-xs font-mono-code" style={{ color: "var(--text-muted)" }}>
                    {q.question_type.toUpperCase()} · {q.difficulty} · {q.points} pt · {q.review_status.toUpperCase()}
                  </div>
                  <div className="font-medium text-sm">{q.prompt}</div>
                  <div className="text-xs" style={{ color: "var(--success)" }}>
                    {dict.curriculum.correctAnswer}: {q.correct_answer}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label={`${dict.common.edit} question`}
                    onClick={() => {
                      setEditingQuestionId(q.id);
                      setQChapterId(q.chapter_id);
                      setQType(q.question_type);
                      setQPrompt(q.prompt);
                      setQOptionsText((q.options || []).join("\n"));
                      setQCorrect(q.correct_answer);
                      setQExplanation(q.explanation || "");
                      setQDifficulty(q.difficulty);
                      setQPoints(q.points);
                    }}
                    className="min-h-12 min-w-12 flex items-center justify-center rounded-lg border cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`${dict.common.delete} question`}
                    onClick={() => deleteQuestion(q.id)}
                    className="min-h-12 min-w-12 flex items-center justify-center rounded-lg cursor-pointer"
                    style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "validation" && (
        <div className="space-y-4">
          {pendingQuestions.length === 0 ? (
            <div
              className="p-8 rounded-xl border text-center text-sm"
              style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
            >
              {dict.curriculum.emptyQueue}
            </div>
          ) : (
            pendingQuestions.map((q) => (
              <div
                key={q.id}
                className="p-5 rounded-xl border space-y-4"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-mono-code" style={{ color: "var(--warning)" }}>
                    {q.question_type.toUpperCase()} · {q.difficulty} · {q.review_status.toUpperCase()}
                  </span>
                  <span className="text-xs font-mono-code" style={{ color: "var(--text-muted)" }}>
                    ID: {q.id.slice(0, 8)}
                  </span>
                </div>
                <div className="font-semibold text-base">{q.prompt}</div>
                {q.options?.length > 0 && (
                  <div className="text-xs space-y-1 font-mono-code" style={{ color: "var(--text-secondary)" }}>
                    {q.options.map((o, idx) => (
                      <div key={idx}>• {o}</div>
                    ))}
                  </div>
                )}
                <div className="text-xs" style={{ color: "var(--success)" }}>
                  {dict.curriculum.correctAnswer}: {q.correct_answer}
                </div>

                {q.review_history && q.review_history.length > 0 && (
                  <div
                    className="p-3 rounded-lg border text-xs space-y-1"
                    style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                  >
                    <div className="font-semibold">{dict.curriculum.reviewHistory}</div>
                    {q.review_history.map((h, i) => (
                      <div key={i} className="font-mono-code" style={{ color: "var(--text-secondary)" }}>
                        {h.decision.toUpperCase()} · {h.reviewer_email || "admin"} · {h.comment || "—"}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <input
                    value={reviewComments[q.id] || ""}
                    onChange={(e) => setReviewComments((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder={dict.curriculum.reviewCommentPlaceholder}
                    className="flex-1 min-w-[240px] px-3 min-h-12 rounded-lg border text-sm"
                    style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                  />
                  <button
                    type="button"
                    onClick={() => approveQuestion(q.id)}
                    className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: "var(--success-soft)", color: "var(--success)" }}
                  >
                    <Check className="w-4 h-4" />
                    <span>{dict.curriculum.approveQuestion}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectQuestion(q.id)}
                    className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                    style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
                  >
                    <X className="w-4 h-4" />
                    <span>{dict.curriculum.rejectQuestion}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "exams" && (
        <div className="space-y-6">
          <form
            onSubmit={submitExam}
            className="p-5 rounded-xl border grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div className="md:col-span-2">
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.examTitle}
              </label>
              <input
                required
                value={exTitle}
                onChange={(e) => setExTitle(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.subject}
              </label>
              <input
                required
                value={exSubject}
                onChange={(e) => setExSubject(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.papers.system}
              </label>
              <input
                value={exSystem}
                onChange={(e) => setExSystem(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.level}
              </label>
              <input
                value={exLevel}
                onChange={(e) => setExLevel(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.questionCount}
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={exCount}
                onChange={(e) => setExCount(parseInt(e.target.value, 10) || 10)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.durationMinutes}
              </label>
              <input
                type="number"
                min={5}
                max={360}
                value={exDuration}
                onChange={(e) => setExDuration(parseInt(e.target.value, 10) || 60)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm font-mono-code"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div className="flex gap-2">
              <select
                value={exMode}
                onChange={(e) => setExMode(e.target.value as "mcq" | "true_false" | "mixed")}
                className="flex-1 px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <option value="mixed">Mixed</option>
                <option value="mcq">MCQ</option>
                <option value="true_false">True/False</option>
              </select>
              <button
                type="submit"
                className="px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                {editingExamId ? dict.common.save : dict.common.create}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {exams.map((ex) => (
              <div
                key={ex.id}
                className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <div>
                  <div className="font-semibold text-sm">{ex.title}</div>
                  <div className="text-xs font-mono-code" style={{ color: "var(--text-secondary)" }}>
                    {ex.subject} · {ex.exam_system} {ex.exam_level} · {ex.question_count} Q · {ex.duration_minutes} min · {ex.question_mode}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label={`${dict.common.edit} ${ex.title}`}
                    onClick={() => {
                      setEditingExamId(ex.id);
                      setExTitle(ex.title);
                      setExSubject(ex.subject);
                      setExSystem(ex.exam_system);
                      setExLevel(ex.exam_level);
                      setExCount(ex.question_count);
                      setExDuration(ex.duration_minutes);
                      setExMode(ex.question_mode);
                    }}
                    className="min-h-12 min-w-12 flex items-center justify-center rounded-lg border cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`${dict.common.delete} ${ex.title}`}
                    onClick={() => deleteExam(ex.id)}
                    className="min-h-12 min-w-12 flex items-center justify-center rounded-lg cursor-pointer"
                    style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "announcements" && (
        <div className="space-y-6">
          <form
            onSubmit={submitAnnouncement}
            className="p-5 rounded-xl border grid grid-cols-1 md:grid-cols-2 gap-4"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.titleFr}
              </label>
              <input
                required
                value={annTitleFr}
                onChange={(e) => setAnnTitleFr(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.titleEn}
              </label>
              <input
                required
                value={annTitleEn}
                onChange={(e) => setAnnTitleEn(e.target.value)}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.bodyFr}
              </label>
              <textarea
                required
                rows={2}
                value={annBodyFr}
                onChange={(e) => setAnnBodyFr(e.target.value)}
                className="w-full p-3 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.bodyEn}
              </label>
              <textarea
                required
                rows={2}
                value={annBodyEn}
                onChange={(e) => setAnnBodyEn(e.target.value)}
                className="w-full p-3 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              />
            </div>
            <div>
              <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                {dict.curriculum.audience}
              </label>
              <select
                value={annAudience}
                onChange={(e) => setAnnAudience(e.target.value as "all" | "students" | "premium" | "free")}
                className="w-full px-3 min-h-12 rounded-lg border text-sm"
                style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
              >
                <option value="all">all</option>
                <option value="students">students</option>
                <option value="premium">premium</option>
                <option value="free">free</option>
              </select>
            </div>
            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label className="block text-xs mb-1" style={{ color: "var(--text-secondary)" }}>
                  {dict.curriculum.priority}
                </label>
                <select
                  value={annPriority}
                  onChange={(e) => setAnnPriority(e.target.value as "info" | "normal" | "urgent")}
                  className="w-full px-3 min-h-12 rounded-lg border text-sm"
                  style={{ backgroundColor: "var(--bg-elevated)", borderColor: "var(--border-subtle)" }}
                >
                  <option value="info">info</option>
                  <option value="normal">normal</option>
                  <option value="urgent">urgent</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-5 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
                style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
              >
                {editingAnnId ? dict.common.save : dict.common.create}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4"
                style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
              >
                <div className="space-y-1 max-w-2xl">
                  <div className="font-semibold text-sm">{locale === "fr" ? a.title_fr : a.title_en}</div>
                  <div className="text-xs" style={{ color: "var(--text-secondary)" }}>
                    {locale === "fr" ? a.body_fr : a.body_en}
                  </div>
                  <div className="text-xs font-mono-code" style={{ color: "var(--text-muted)" }}>
                    {a.audience} · {a.priority}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    aria-label={`${dict.common.edit} ${a.title_fr}`}
                    onClick={() => {
                      setEditingAnnId(a.id);
                      setAnnTitleFr(a.title_fr);
                      setAnnTitleEn(a.title_en);
                      setAnnBodyFr(a.body_fr);
                      setAnnBodyEn(a.body_en);
                      setAnnAudience(a.audience);
                      setAnnPriority(a.priority);
                    }}
                    className="min-h-12 min-w-12 flex items-center justify-center rounded-lg border cursor-pointer"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`${dict.common.delete} ${a.title_fr}`}
                    onClick={() => deleteAnnouncement(a.id)}
                    className="min-h-12 min-w-12 flex items-center justify-center rounded-lg cursor-pointer"
                    style={{ backgroundColor: "var(--danger-soft)", color: "var(--danger)" }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
