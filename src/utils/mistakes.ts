import type { MistakeEntry, MistakeSourceType, MockExam } from "../types/mindora";

export function buildMistakeQuestionKey(subject: string, prompt: string): string {
  const norm = `${subject}::${prompt}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  // Deterministic compact fingerprint + slug prefix
  let hash = 2166136261;
  for (let i = 0; i < norm.length; i++) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `mk-${(hash >>> 0).toString(36)}-${norm.slice(0, 28).replace(/\s+/g, "-")}`;
}

export function inferMistakeSourceType(exam: Pick<MockExam, "id" | "title">): MistakeSourceType {
  if (exam.id.startsWith("quiz-") || /\bquiz\b/i.test(exam.title)) {
    return "quiz";
  }
  return "mock_exam";
}

export function mergeMistakesFromExam(
  existing: MistakeEntry[],
  exam: MockExam,
  timestampIso: string = new Date().toISOString()
): MistakeEntry[] {
  const next = [...existing];
  const sourceType = inferMistakeSourceType(exam);

  for (const q of exam.questions) {
    const userAns = (q.userAnswer || "").trim();
    const correctAns = (q.correctAnswer || "").trim();
    const isCorrect = userAns.length > 0 && userAns.toLowerCase() === correctAns.toLowerCase();
    if (isCorrect) continue;

    const questionKey = buildMistakeQuestionKey(exam.subject, q.prompt);
    const idx = next.findIndex(
      (item) => item.questionKey === questionKey || (item.examId === exam.id && item.id.endsWith(q.id))
    );

    if (idx >= 0) {
      const prev = next[idx];
      next[idx] = {
        ...prev,
        examId: exam.id,
        examTitle: exam.title,
        sourceType,
        difficulty: exam.difficulty,
        options: Array.isArray(q.options) && q.options.length > 0 ? q.options : prev.options,
        userAnswer: userAns,
        explanation: q.explanation || prev.explanation,
        errorCount: prev.errorCount + 1,
        status: "pending",
        lastMissedAt: timestampIso,
      };
    } else {
      next.unshift({
        id: `mistake-${questionKey}-${Math.random().toString(36).slice(2, 6)}`,
        questionKey,
        examId: exam.id,
        examTitle: exam.title,
        sourceType,
        subject: exam.subject,
        topic: q.topic || exam.subject,
        difficulty: exam.difficulty,
        prompt: q.prompt,
        options: Array.isArray(q.options) ? q.options : [],
        correctAnswer: q.correctAnswer,
        userAnswer: userAns,
        explanation: q.explanation,
        marks: q.marks || 1,
        errorCount: 1,
        reviewCount: 0,
        status: "pending",
        lastMissedAt: timestampIso,
      });
    }
  }

  return sortMistakesList(next);
}

export function sortMistakesList<T extends MistakeEntry>(list: T[]): T[] {
  return [...list].sort((a, b) => {
    if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
    return b.lastMissedAt.localeCompare(a.lastMissedAt);
  });
}
