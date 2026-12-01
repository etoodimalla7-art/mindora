import React, { useMemo, useState } from "react";
import {
  Award,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FolderUp,
  GraduationCap,
  Layers,
  Search,
  Swords,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { useMindora } from "../store/MindoraContext";
import { AppLanguage, PastPaper } from "../types/mindora";
import { tStrings } from "../i18n/translations";
import { EmptyState, MindoraCard, PageHeader } from "../components/MindoraComponents";

export const LearnHubView: React.FC = () => {
  const { state, navigate, totalDueFlashcards } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const cards = [
    {
      path: "/past-papers",
      icon: FileText,
      title: s.learn.pastPapers,
      desc: s.learn.pastPapersDesc,
      meta: `${state.pastPapers.length} ${isFr ? "sujets" : "papers"}`,
    },
    {
      path: "/flashcards",
      icon: Layers,
      title: s.learn.flashcards,
      desc: s.learn.flashcardsDesc,
      meta: `${totalDueFlashcards} ${isFr ? "à réviser" : "due now"}`,
    },
    {
      path: "/mock-exams",
      icon: GraduationCap,
      title: s.learn.mockExams,
      desc: s.learn.mockExamsDesc,
      meta: `${state.mockExams.length} ${isFr ? "épreuves" : "exams"}`,
    },
    {
      path: "/documents",
      icon: FolderUp,
      title: s.learn.documents,
      desc: s.learn.documentsDesc,
      meta: `${state.documents.length} ${isFr ? "indexés" : "indexed"}`,
    },
    {
      path: "/groups",
      icon: Users,
      title: s.learn.studyGroups,
      desc: s.learn.studyGroupsDesc,
      meta: `${state.studyGroups.filter((g) => g.joined).length} ${isFr ? "rejoints" : "joined"}`,
    },
    {
      path: "/battles",
      icon: Swords,
      title: s.social.battles,
      desc: isFr
        ? "Duels chronométrés de 10 questions entre pairs"
        : "10-question timed quiz duels against classmates",
      meta: `${state.battles.filter((b) => b.status === "pending" || b.status === "active").length} ${
        isFr ? "actifs" : "active"
      }`,
    },
    {
      path: "/achievements",
      icon: Award,
      title: s.social.achievements,
      desc: isFr
        ? "Badges de progression automatique et bonus XP"
        : "Milestone badges unlocked automatically from study",
      meta: `${state.userAchievements.length}/${state.achievementsCatalog.length}`,
    },
    {
      path: "/leaderboard",
      icon: Trophy,
      title: s.social.leaderboard,
      desc: isFr
        ? "Classement réel par niveau, matière et XP"
        : "Real student rankings by XP, streak, and battle wins",
      meta: `${state.user.xp || 0} XP`,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={s.learn.title} subtitle={s.learn.subtitle} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((item) => {
          const Icon = item.icon;
          return (
            <MindoraCard
              key={item.path}
              onClick={() => navigate(item.path)}
              className="flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                  {item.meta}
                </span>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.desc}</p>
              </div>
            </MindoraCard>
          );
        })}
      </div>
    </div>
  );
};

export const PastPapersView: React.FC = () => {
  const { state, goBack, toggleDownloadPaper } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [previewPaper, setPreviewPaper] = useState<PastPaper | null>(null);
  const [showMarkScheme, setShowMarkScheme] = useState(false);

  const subjects = useMemo(
    () => ["ALL", ...Array.from(new Set(state.pastPapers.map((p) => p.subject)))],
    [state.pastPapers]
  );

  const filtered = state.pastPapers.filter((p) => {
    const matchSubject = subjectFilter === "ALL" || p.subject === subjectFilter;
    const matchQ =
      !query.trim() ||
      `${p.title} ${p.subject} ${p.year} ${p.country}`
        .toLowerCase()
        .includes(query.toLowerCase());
    return matchSubject && matchQ;
  });

  return (
    <div className="space-y-6">
      <PageHeader title={s.learn.pastPapers} subtitle={s.learn.pastPapersDesc} onBack={goBack} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={s.common.search}
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          {subjects.map((sub) => (
            <option key={sub} value={sub}>
              {sub === "ALL" ? s.common.all : sub}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={isFr ? "Aucun sujet trouvé" : "No past papers found"}
          description={
            isFr
              ? "Essayez un autre mot-clé ou réinitialisez le filtre matière."
              : "Try another keyword or clear the subject filter."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((paper) => (
            <MindoraCard key={paper.id} className="flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {paper.subject} · {paper.year} · {paper.country}
                </p>
                <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                  {paper.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{paper.summary}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {paper.durationMinutes} min ·{" "}
                  {paper.hasMarkScheme ? (isFr ? "Corrigé inclus" : "Mark scheme") : ""}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleDownloadPaper(paper.id)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      paper.isDownloaded
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                        : "border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                    }`}
                  >
                    {paper.isDownloaded ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isFr ? "Hors ligne" : "Saved"}</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        <span>{isFr ? "Enregistrer" : "Offline"}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewPaper(paper);
                      setShowMarkScheme(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{isFr ? "Ouvrir" : "Open"}</span>
                  </button>
                </div>
              </div>
            </MindoraCard>
          ))}
        </div>
      )}

      {/* Past Paper Interactive Preview Modal */}
      {previewPaper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between border-b border-slate-100 p-5 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {previewPaper.subject} · {previewPaper.session} {previewPaper.year} ·{" "}
                  {previewPaper.durationMinutes} min
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {previewPaper.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPaper(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
              <div>
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                  {isFr ? "Questions extraites" : "Official Paper Questions"}
                </h4>
                <div className="mt-2.5 space-y-3">
                  {previewPaper.sampleQuestions.map((q, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-slate-50 p-3.5 text-slate-800 dark:bg-slate-800/60 dark:text-slate-200"
                    >
                      {q}
                    </div>
                  ))}
                </div>
              </div>

              {previewPaper.hasMarkScheme && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowMarkScheme((v) => !v)}
                    className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
                  >
                    {showMarkScheme
                      ? isFr
                        ? "Masquer le corrigé"
                        : "Hide Mark Scheme"
                      : isFr
                        ? "Afficher le corrigé officiel"
                        : "Reveal Official Mark Scheme"}
                  </button>

                  {showMarkScheme && (
                    <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
                      {previewPaper.markSchemeHighlights.map((m, idx) => (
                        <p key={idx} className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
                          • {m}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const DocumentsView: React.FC = () => {
  const { state, goBack, navigate } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  return (
    <div className="space-y-6">
      <PageHeader
        title={s.learn.documents}
        subtitle={s.learn.documentsDesc}
        onBack={goBack}
        actions={
          <button
            type="button"
            onClick={() => navigate("/documents/contribute")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <FolderUp className="h-4 w-4" />
            <span>{isFr ? "Ajouter un document" : "Contribute Document"}</span>
          </button>
        }
      />

      {state.documents.length === 0 ? (
        <EmptyState
          icon={<FolderUp className="h-6 w-6" />}
          title={isFr ? "Aucun document indexé" : "No indexed documents yet"}
          description={s.learn.documentsDesc}
          action={
            <button
              type="button"
              onClick={() => navigate("/documents/contribute")}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {isFr ? "Ajouter un document" : "Contribute Document"}
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {state.documents.map((doc) => (
            <MindoraCard key={doc.id} className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {doc.subject} · {doc.fileType} · {doc.fileSizeKb} KB
                </p>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {doc.status} (+{doc.creditsAwarded} cr)
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {doc.title}
              </h3>
              <p className="line-clamp-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {doc.excerpt}
              </p>
              <p className="text-[11px] text-slate-400">
                {doc.level} · {doc.country} · {doc.uploadedAt}
              </p>
            </MindoraCard>
          ))}
        </div>
      )}
    </div>
  );
};

export const ContributeDocumentView: React.FC = () => {
  const { state, goBack, navigate, contributeDocument } = useMindora();
  const s = tStrings(state.language);
  const isFr = state.language === AppLanguage.FR;

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(
    state.user.subjects[0] || state.settings.mergedSubjects[0] || "Mathematics"
  );
  const [country, setCountry] = useState(state.user.country || "Cameroon");
  const [level, setLevel] = useState(state.user.level || "Upper Sixth");
  const [fileType, setFileType] = useState("PDF");
  const [fileSizeKb, setFileSizeKb] = useState(250);
  const [excerpt, setExcerpt] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTitle((prev) => prev || file.name.replace(/\.[^.]+$/, ""));
    setFileSizeKb(Math.max(12, Math.round(file.size / 1024)));
    const ext = file.name.split(".").pop()?.toUpperCase() || "DOC";
    setFileType(ext);
    if (file.type.startsWith("text/") || file.name.endsWith(".md") || file.name.endsWith(".txt")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setExcerpt(reader.result.slice(0, 1200));
        }
      };
      reader.readAsText(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !excerpt.trim() || submitting) return;
    setSubmitting(true);
    const ok = await contributeDocument({
      title,
      subject,
      level,
      country,
      year: new Date().getFullYear(),
      fileType,
      fileSizeKb,
      excerpt,
    });
    setSubmitting(false);
    if (ok) {
      navigate("/documents");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title={isFr ? "Contribuer un cours (+15 crédits)" : "Contribute Study Document (+15 credits)"}
        subtitle={
          isFr
            ? "Les résumés indexés alimentent directement le Tuteur IA RAG."
            : "Indexed summaries directly power your AI Tutor RAG citations."
        }
        onBack={goBack}
      />

      <MindoraCard>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Importer un fichier (.txt, .md, .pdf)" : "Attach file (optional)"}
            </label>
            <input
              type="file"
              onChange={handleFileUpload}
              className="mt-1.5 block w-full text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 dark:text-slate-300 dark:file:bg-indigo-950 dark:file:text-indigo-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Titre du document" : "Document Title"}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Organic Reaction Mechanisms Cheat Sheet"
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Matière" : "Subject"}
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {state.settings.mergedSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Pays" : "Country"}
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {state.settings.countries.map((c) => (
                  <option key={c.code} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {isFr ? "Niveau" : "Level"}
              </label>
              <input
                type="text"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {isFr ? "Contenu clé / Résumé (indexé pour l'IA)" : "Key Study Content / Summary (indexed for RAG)"}
            </label>
            <textarea
              rows={5}
              required
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder={
                isFr
                  ? "Collez les définitions, formules et points clés du chapitre..."
                  : "Paste formulas, definitions, theorems, or notes to ground the AI Tutor..."
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={goBack}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              {s.common.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting
                ? s.common.loading
                : isFr
                  ? "Indexer et recevoir +15 crédits"
                  : "Index & Claim +15 Credits"}
            </button>
          </div>
        </form>
      </MindoraCard>
    </div>
  );
};
