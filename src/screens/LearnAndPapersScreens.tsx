import React, { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileText,
  Layers,
  Plus,
  Search,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  AppBadge,
  AppEmptyState,
  AppSurface,
  MindoraTopBar,
} from "../components/MindoraComponents";
import { SeedCatalog } from "../data/seedCatalog";
import { useStrings } from "../i18n/strings";
import type { AppRoute } from "../navigation/routes";
import { useMindora } from "../state/MindoraContext";
import type { PastPaper } from "../types/mindora";

export const LearnHubScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
}> = ({ onNavigate }) => {
  const { state } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  const cards = [
    {
      title: s.pastPapers,
      subtitle: isFr
        ? `${state.pastPapers.length} sujets officiels disponibles`
        : `${state.pastPapers.length} official papers cached & ready`,
      icon: <BookOpen className="w-6 h-6" />,
      route: { name: "past-papers" } as AppRoute,
    },
    {
      title: s.flashcards,
      subtitle: isFr
        ? `${state.decks.length} paquets SM-2 actifs`
        : `${state.decks.length} SM-2 spaced-repetition decks`,
      icon: <Layers className="w-6 h-6" />,
      route: { name: "flashcards" } as AppRoute,
    },
    {
      title: s.mockExams,
      subtitle: isFr
        ? `${state.mockExams.length} examens simulés`
        : `${state.mockExams.length} timed practice simulations`,
      icon: <ClipboardCheck className="w-6 h-6" />,
      route: { name: "mock-exams" } as AppRoute,
    },
    {
      title: s.studyMaterials,
      subtitle: isFr
        ? `${state.documents.length} fiches indexées (+5 crédits)`
        : `${state.documents.length} RAG notes & summaries (+5 credits)`,
      icon: <FileText className="w-6 h-6" />,
      route: { name: "documents" } as AppRoute,
    },
    {
      title: s.studyGroups,
      subtitle: isFr
        ? `${state.studyGroups.length} salles de révision`
        : `${state.studyGroups.length} peer study rooms`,
      icon: <Users className="w-6 h-6" />,
      route: { name: "groups" } as AppRoute,
    },
  ];

  return (
    <div className="pb-6">
      <MindoraTopBar title={s.tabLearn} />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map((c) => (
            <AppSurface
              key={c.title}
              onClick={() => onNavigate(c.route)}
              className="p-5 flex items-start gap-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                {c.icon}
              </div>
              <div className="space-y-1">
                <h2 className="font-bold text-base text-slate-900 dark:text-slate-100">{c.title}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{c.subtitle}</p>
              </div>
            </AppSurface>
          ))}
        </div>
      </div>
    </div>
  );
};

export const PastPapersScreen: React.FC<{
  onBack: () => void;
}> = ({ onBack }) => {
  const { state, downloadPaperPdf } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("All");
  const [readingPaper, setReadingPaper] = useState<PastPaper | null>(null);
  const [pageIdx, setPageIdx] = useState(0);

  const subjects = useMemo(
    () => ["All", ...Array.from(new Set(state.pastPapers.map((p) => p.subject)))],
    [state.pastPapers]
  );

  const filtered = state.pastPapers.filter((p) => {
    const matchesSubject = subjectFilter === "All" || p.subject === subjectFilter;
    const matchesQuery =
      !query.trim() ||
      p.title.toLowerCase().includes(query.toLowerCase()) ||
      p.examSystem.toLowerCase().includes(query.toLowerCase()) ||
      String(p.examYear).includes(query);
    return matchesSubject && matchesQuery;
  });

  const openReader = async (paper: PastPaper) => {
    const updated = await downloadPaperPdf(paper);
    setPageIdx(0);
    setReadingPaper(updated);
  };

  const downloadPaperText = (paper: PastPaper) => {
    const pages = paper.samplePages ?? [paper.title];
    const body = `${paper.title}\n${paper.examSystem} · ${paper.examLevel} · ${paper.examYear}\n\n${pages.join("\n\n---\n\n")}`;
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = paper.fileName.replace(/\.pdf$/i, ".txt");
    a.click();
    URL.revokeObjectURL(url);
  };

  const activePages = readingPaper?.samplePages?.length
    ? readingPaper.samplePages
    : [
        `${readingPaper?.title ?? ""}\n\nSection A — Structured Questions\n1. State all assumptions clearly and show intermediate derivations.\n2. Verify physical units and domain constraints.`,
      ];

  return (
    <div className="pb-8">
      <MindoraTopBar title={s.pastPapers} onBack={onBack} />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isFr ? "Rechercher une annale, année..." : "Search paper, exam, or year..."}
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100"
          >
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <AppEmptyState
            icon={<BookOpen className="w-6 h-6" />}
            title={isFr ? "Aucune annale trouvée" : "No matching past papers"}
            description={isFr ? "Essaie un autre filtre ou mot-clé." : "Try another subject filter or search keyword."}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filtered.map((paper) => (
              <AppSurface key={paper.id} className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <AppBadge label={`${paper.subject} · ${paper.examYear}`} tone="primary" />
                    <AppBadge
                      label={paper.localFilePath ? (isFr ? "En cache" : "Cached") : paper.fileSizeLabel}
                      tone={paper.localFilePath ? "success" : "neutral"}
                    />
                  </div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 pt-1">
                    {paper.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {paper.examSystem} · {paper.examLevel} · {paper.session}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {paper.downloadCount} {isFr ? "lectures" : "downloads"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void openReader(paper)}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>{isFr ? "Ouvrir le sujet" : "Open Reader"}</span>
                  </button>
                </div>
              </AppSurface>
            ))}
          </div>
        )}
      </div>

      {/* Built-in Document Reader Modal */}
      {readingPaper && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl flex flex-col max-h-[88vh]">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 truncate">
                  {readingPaper.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {readingPaper.examSystem} · {readingPaper.examYear} · Page {pageIdx + 1}/{activePages.length}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadPaperText(readingPaper)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isFr ? "Exporter" : "Export"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReadingPaper(null)}
                  className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-50 dark:bg-slate-950">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 font-mono text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap min-h-[260px]">
                {activePages[pageIdx]}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                disabled={pageIdx <= 0}
                onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>{s.back}</span>
              </button>
              <span className="text-xs font-semibold tabular-nums text-slate-500">
                {pageIdx + 1} / {activePages.length}
              </span>
              <button
                type="button"
                disabled={pageIdx >= activePages.length - 1}
                onClick={() => setPageIdx((p) => Math.min(activePages.length - 1, p + 1))}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <span>{s.next}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const DocumentsScreen: React.FC<{
  onNavigate: (route: AppRoute) => void;
  onBack: () => void;
}> = ({ onNavigate, onBack }) => {
  const { state, sendAiMessage } = useMindora();
  const s = useStrings(state.language);
  const isFr = state.language === "fr";

  return (
    <div className="pb-8">
      <MindoraTopBar
        title={s.studyMaterials}
        onBack={onBack}
        rightContent={
          <button
            type="button"
            onClick={() => onNavigate({ name: "documents-contribute" })}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? "Ajouter" : "Contribute"}</span>
          </button>
        }
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-5 space-y-4">
        {state.documents.length === 0 ? (
          <AppEmptyState
            icon={<FileText className="w-6 h-6" />}
            title={isFr ? "Aucune fiche partagée" : "No study materials yet"}
            description={
              isFr
                ? "Partage tes notes de cours pour enrichir le Tuteur IA (+5 crédits)."
                : "Upload notes or summaries to index them for your AI Tutor (+5 credits)."
            }
            actionLabel={isFr ? "Partager une fiche" : "Contribute Notes"}
            onAction={() => onNavigate({ name: "documents-contribute" })}
          />
        ) : (
          <div className="space-y-3">
            {state.documents.map((doc) => (
              <AppSurface key={doc.id} className="p-4 sm:p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <AppBadge label={doc.subject} tone="primary" />
                      <AppBadge label={`+${doc.creditsAwarded} credits`} tone="success" />
                    </div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 pt-1.5">
                      {doc.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {doc.examSystem} · {doc.examLevel} · {doc.fileName}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                  {doc.contentText || doc.description}
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      void sendAiMessage(
                        isFr
                          ? `Résume et crée 3 questions sur ma fiche "${doc.title}"`
                          : `Summarize and quiz me on "${doc.title}"`
                      );
                      onNavigate({ name: "ai" });
                    }}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1 hover:underline"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isFr ? "Interroger le Tuteur IA sur cette fiche" : "Quiz with AI Tutor"}</span>
                  </button>
                </div>
              </AppSurface>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const ContributeDocumentScreen: React.FC<{
  onBack: () => void;
}> = ({ onBack }) => {
  const { state, uploadDocument } = useMindora();
  const isFr = state.language === "fr";
  const subjects = Object.keys(SeedCatalog.subjectTopics);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState(state.profile.subjects[0] || "Mathematics");
  const [description, setDescription] = useState("");
  const [contentText, setContentText] = useState("");
  const [fileName, setFileName] = useState("notes.txt");

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (file.type.startsWith("text/") || /\.(txt|md|csv)$/i.test(file.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setContentText(reader.result.slice(0, 6000));
        }
      };
      reader.readAsText(file);
    } else if (!contentText.trim()) {
      setContentText(`Uploaded study file: ${file.name} (${subject}).`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !contentText.trim()) return;
    await uploadDocument({
      title,
      subject,
      examSystem: state.profile.educationSystem,
      examLevel: state.profile.level,
      description,
      contentText,
      fileName,
    });
    onBack();
  };

  return (
    <div className="pb-8">
      <MindoraTopBar title={isFr ? "Partager une fiche (+5 crédits)" : "Contribute Material (+5 credits)"} onBack={onBack} />
      <div className="max-w-xl mx-auto px-4 sm:px-6 pt-5">
        <AppSurface className="p-6 space-y-4">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isFr ? "Titre du document" : "Document Title"}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Electromagnetism Formula Sheet"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isFr ? "Matière" : "Subject"}
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              >
                {subjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isFr ? "Importer un fichier (.txt, .md)" : "Attach file (optional)"}
              </label>
              <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer hover:border-indigo-500 text-sm text-slate-600 dark:text-slate-300">
                <Upload className="w-4 h-4" />
                <span>{fileName}</span>
                <input type="file" onChange={handleFilePick} className="hidden" />
              </label>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isFr ? "Résumé court" : "Description"}
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Key definitions and worked formulas"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {isFr ? "Contenu indexé pour le Tuteur IA" : "Study Content (indexed by AI Tutor)"}
              </label>
              <textarea
                rows={5}
                required
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Paste definitions, formulas, or key notes here..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition"
            >
              {isFr ? "Publier & gagner +5 crédits" : "Publish & Earn +5 Credits"}
            </button>
          </form>
        </AppSurface>
      </div>
    </div>
  );
};
