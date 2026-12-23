import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  HelpCircle,
  Info,
  Inbox,
  MailCheck,
  MessageSquareQuote,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Scale,
  Search,
  Settings,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import { apiFetch, useMindora } from "../store/MindoraContext";
import {
  AboutMetadata,
  AppLanguage,
  ContactSubmission,
  FaqCategory,
  FaqEntry,
  NewsArticle,
  PublicReviewRecord,
  ShowcaseSettings,
  TestimonialEntry,
  hasAdminPermission,
  isAdminRole,
} from "../types/mindora";
import { BottomSheetPicker } from "../components/BottomSheetPicker";
import { DatePickerSheet } from "../components/PlannerCalendarWidgets";
import {
  ConfirmActionModal,
  EmptyState,
  MindoraCard,
  PageHeader,
} from "../components/MindoraComponents";
import { ResponsiveModal } from "../components/ResponsiveModal";
import { CardListSkeleton } from "../components/Skeletons";

export type ShowcaseTab =
  | "reviews"
  | "testimonials"
  | "news"
  | "faq"
  | "legal"
  | "about"
  | "contact"
  | "settings";

const FAQ_CATEGORIES: FaqCategory[] = [
  "GCE",
  "Bac",
  "Account",
  "AI",
  "Payments",
  "Technical",
  "Offline",
];

const NEWS_CATEGORIES: Array<NewsArticle["category"]> = [
  "Release",
  "Exam",
  "Community",
  "Tip",
];

const REVIEW_STATUS_BADGE: Record<PublicReviewRecord["status"], string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
  rejected: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
};

const CONTACT_STATUS_BADGE: Record<"new" | "read" | "resolved", string> = {
  new: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
  read: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  resolved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
};

const EMPTY_SETTINGS: ShowcaseSettings = {
  siteTitleFr: "MINDORA — Révise intelligemment",
  siteTitleEn: "MINDORA — Study Smarter",
  siteDescriptionFr: "",
  siteDescriptionEn: "",
  defaultTheme: "system",
  playStoreUrl: "",
  appStoreUrl: "",
  apkDownloadUrl: "",
  supportEmail: "",
  socialLinks: {
    whatsapp: "",
    instagram: "",
    youtube: "",
    facebook: "",
    tiktok: "",
    x: "",
  },
  updatedAt: "",
};

const inputCls =
  "min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white dark:focus:border-[#818CF8]";
const textareaCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-white dark:focus:border-[#818CF8]";
const labelCls = "mb-1.5 block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]";

type ConfirmPayload = {
  title: string;
  description: string;
  onConfirm: () => Promise<void>;
};

const GuidingBanner: React.FC<{
  isFr: boolean;
  where: string;
  what: string;
  how: string;
}> = ({ isFr, where, what, how }) => (
  <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/25">
    <div className="grid gap-3 sm:grid-cols-3">
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Où suis-je ?" : "Where am I?"}
        </span>
        <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">{where}</p>
      </div>
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Que puis-je faire ?" : "What can I do?"}
        </span>
        <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">{what}</p>
      </div>
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Comment ?" : "How?"}
        </span>
        <p className="mt-0.5 text-slate-700 dark:text-[#E2E8F0]">{how}</p>
      </div>
    </div>
  </div>
);

export const AdminShowcaseView: React.FC<{ initialTab?: ShowcaseTab }> = ({
  initialTab = "reviews",
}) => {
  const {
    state,
    goBack,
    navigate,
    showToast,
    adminFetchReviews,
    adminUpdateReviewStatus,
    adminFetchFaqs,
    adminCreateFaq,
    adminUpdateFaq,
    adminDeleteFaq,
    adminUpdateAbout,
  } = useMindora();

  const isFr = state.language === AppLanguage.FR;
  const isAdmin = isAdminRole(state.user.role);
  const canContent = hasAdminPermission(state.user.role, "content.manage");
  const canFaq = hasAdminPermission(state.user.role, "faq.manage") || canContent;
  const canSupport = hasAdminPermission(state.user.role, "support.manage");

  const [tab, setTab] = useState<ShowcaseTab>(initialTab);
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  // Data collections
  const [reviews, setReviews] = useState<PublicReviewRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialEntry[]>([]);
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [faqs, setFaqs] = useState<FaqEntry[]>([]);
  const [contacts, setContacts] = useState<ContactSubmission[]>([]);
  const [aboutDraft, setAboutDraft] = useState<AboutMetadata>(
    state.aboutMetadata || {
      appName: "MINDORA",
      version: "1.0.0",
      taglineEn: "",
      taglineFr: "",
      madeWithLoveFr: "",
      madeWithLoveEn: "",
      team: [],
      changelog: [],
      socialLinks: { whatsapp: "", instagram: "", youtube: "", facebook: "", tiktok: "" },
      legal: {
        privacyPolicyEn: "",
        privacyPolicyFr: "",
        termsOfServiceEn: "",
        termsOfServiceFr: "",
        cookiesNoticeEn: "",
        cookiesNoticeFr: "",
      },
    }
  );
  const [settingsDraft, setSettingsDraft] = useState<ShowcaseSettings>(EMPTY_SETTINGS);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [confirmState, setConfirmState] = useState<ConfirmPayload | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Filters
  const [reviewStatusFilter, setReviewStatusFilter] = useState<string>("all");
  const [reviewRatingFilter, setReviewRatingFilter] = useState<string>("all");
  const [reviewLevelFilter, setReviewLevelFilter] = useState<string>("all");
  const [reviewPeriodFilter, setReviewPeriodFilter] = useState<string>("all");
  const [faqCategoryFilter, setFaqCategoryFilter] = useState<string>("all");
  const [contactStatusFilter, setContactStatusFilter] = useState<string>("all");
  const [legalDocKey, setLegalDocKey] = useState<"privacy" | "terms" | "cookies">("privacy");

  // Testimonial modal
  const [tstModalOpen, setTstModalOpen] = useState(false);
  const [editingTstId, setEditingTstId] = useState<string | null>(null);
  const [tstAuthor, setTstAuthor] = useState("");
  const [tstRole, setTstRole] = useState("");
  const [tstSchool, setTstSchool] = useState("");
  const [tstCity, setTstCity] = useState("");
  const [tstRating, setTstRating] = useState("5");
  const [tstQuoteFr, setTstQuoteFr] = useState("");
  const [tstQuoteEn, setTstQuoteEn] = useState("");
  const [tstOrder, setTstOrder] = useState("1");
  const [tstPublished, setTstPublished] = useState(true);

  // News modal
  const [newsModalOpen, setNewsModalOpen] = useState(false);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitleFr, setNewsTitleFr] = useState("");
  const [newsTitleEn, setNewsTitleEn] = useState("");
  const [newsSlug, setNewsSlug] = useState("");
  const [newsCategory, setNewsCategory] = useState<NewsArticle["category"]>("Release");
  const [newsAuthor, setNewsAuthor] = useState("");
  const [newsDate, setNewsDate] = useState(new Date().toISOString().slice(0, 10));
  const [newsDatePickerOpen, setNewsDatePickerOpen] = useState(false);
  const [newsExcerptFr, setNewsExcerptFr] = useState("");
  const [newsExcerptEn, setNewsExcerptEn] = useState("");
  const [newsContentFr, setNewsContentFr] = useState("");
  const [newsContentEn, setNewsContentEn] = useState("");
  const [newsPublished, setNewsPublished] = useState(false);

  // FAQ modal
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqCategory, setFaqCategory] = useState<FaqCategory>("GCE");
  const [faqOrder, setFaqOrder] = useState("1");
  const [faqQuestionFr, setFaqQuestionFr] = useState("");
  const [faqQuestionEn, setFaqQuestionEn] = useState("");
  const [faqAnswerFr, setFaqAnswerFr] = useState("");
  const [faqAnswerEn, setFaqAnswerEn] = useState("");
  const [faqPublished, setFaqPublished] = useState(true);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const tasks: Array<Promise<void>> = [];

      if (canContent) {
        tasks.push(
          adminFetchReviews().then((rows) => {
            if (rows) setReviews(rows);
          })
        );
        tasks.push(
          apiFetch<{ testimonials: TestimonialEntry[] }>("/api/admin/testimonials")
            .then((d) => setTestimonials(d.testimonials || []))
            .catch(() => {})
        );
        tasks.push(
          apiFetch<{ articles: NewsArticle[] }>("/api/admin/news")
            .then((d) => setArticles(d.articles || []))
            .catch(() => {})
        );
        tasks.push(
          apiFetch<{ settings: ShowcaseSettings }>("/api/admin/showcase/settings")
            .then((d) => {
              if (d.settings) setSettingsDraft({ ...EMPTY_SETTINGS, ...d.settings });
            })
            .catch(() => {})
        );
        tasks.push(
          apiFetch<{ about: AboutMetadata }>("/api/admin/about")
            .then((d) => {
              if (d.about) setAboutDraft(d.about);
            })
            .catch(() => {})
        );
      }

      if (canFaq) {
        tasks.push(
          adminFetchFaqs().then((rows) => {
            setFaqs(rows || []);
          })
        );
      }

      if (canSupport) {
        tasks.push(
          apiFetch<{ messages: ContactSubmission[] }>("/api/admin/contact-messages")
            .then((d) => setContacts(d.messages || []))
            .catch(() => {})
        );
      }

      await Promise.all(tasks);
    } finally {
      setLoading(false);
    }
  }, [adminFetchFaqs, adminFetchReviews, canContent, canFaq, canSupport, isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const switchTab = (next: ShowcaseTab) => {
    setSearch("");
    setTab(next);
    navigate(`/admin/showcase/${next}`);
  };

  const runConfirmed = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  // Filtered reviews
  const levelOptions = useMemo(() => {
    const uniq = Array.from(new Set(reviews.map((r) => r.level).filter(Boolean)));
    return [
      { value: "all", label: isFr ? "Tous niveaux" : "All levels" },
      ...uniq.map((lvl) => ({ value: lvl, label: lvl })),
    ];
  }, [isFr, reviews]);

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    return reviews.filter((r) => {
      if (reviewStatusFilter !== "all" && r.status !== reviewStatusFilter) return false;
      if (reviewRatingFilter !== "all" && Number(r.rating) !== Number(reviewRatingFilter)) return false;
      if (reviewLevelFilter !== "all" && r.level !== reviewLevelFilter) return false;
      if (reviewPeriodFilter !== "all") {
        const days = Number(reviewPeriodFilter);
        const ts = Date.parse(r.createdAt);
        if (Number.isFinite(ts) && now - ts > days * 86400000) return false;
      }
      if (!q) return true;
      return `${r.userName} ${r.school} ${r.city} ${r.level} ${r.comment}`
        .toLowerCase()
        .includes(q);
    });
  }, [reviews, reviewLevelFilter, reviewPeriodFilter, reviewRatingFilter, reviewStatusFilter, search]);

  const pendingReviewsCount = reviews.filter((r) => r.status === "pending").length;
  const newContactsCount = contacts.filter((c) => (c.status || "new") === "new").length;
  const publishedNewsCount = articles.filter((a) => a.isPublished).length;
  const publishedTstCount = testimonials.filter((t) => t.isPublished).length;

  const filteredTestimonials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return testimonials.filter(
      (t) =>
        !q ||
        `${t.authorName} ${t.roleOrExam} ${t.school} ${t.city} ${t.quoteFr} ${t.quoteEn}`
          .toLowerCase()
          .includes(q)
    );
  }, [search, testimonials]);

  const filteredArticles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter(
      (a) =>
        !q ||
        `${a.titleFr} ${a.titleEn} ${a.category} ${a.slug} ${a.authorName}`
          .toLowerCase()
          .includes(q)
    );
  }, [articles, search]);

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((f) => {
      if (faqCategoryFilter !== "all" && f.category !== faqCategoryFilter) return false;
      if (!q) return true;
      return `${f.questionFr} ${f.questionEn} ${f.answerFr} ${f.answerEn} ${f.category}`
        .toLowerCase()
        .includes(q);
    });
  }, [faqCategoryFilter, faqs, search]);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      const st = c.status || "new";
      if (contactStatusFilter !== "all" && st !== contactStatusFilter) return false;
      if (!q) return true;
      return `${c.name} ${c.email} ${c.subject} ${c.message}`.toLowerCase().includes(q);
    });
  }, [contactStatusFilter, contacts, search]);

  // --- Handlers: Reviews ---
  const handleReviewStatus = async (id: string, status: "approved" | "rejected" | "pending") => {
    const updated = await adminUpdateReviewStatus(id, status);
    if (updated) {
      setReviews((prev) => prev.map((r) => (r.id === id ? updated : r)));
    }
  };

  const handleDeleteReview = (r: PublicReviewRecord) => {
    setConfirmState({
      title: isFr ? "Supprimer cet avis ?" : "Delete this review?",
      description: isFr
        ? `L'avis de ${r.userName} sera définitivement supprimé de la vitrine.`
        : `The review from ${r.userName} will be permanently removed.`,
      onConfirm: async () => {
        try {
          await apiFetch(`/api/admin/reviews/${r.id}`, { method: "DELETE" });
          setReviews((prev) => prev.filter((item) => item.id !== r.id));
          showToast(isFr ? "Avis supprimé." : "Review deleted.", "success");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Error", "error");
        }
      },
    });
  };

  // --- Handlers: Testimonials ---
  const openNewTestimonial = () => {
    setEditingTstId(null);
    setTstAuthor("");
    setTstRole("");
    setTstSchool("");
    setTstCity("");
    setTstRating("5");
    setTstQuoteFr("");
    setTstQuoteEn("");
    setTstOrder(String(testimonials.length + 1));
    setTstPublished(true);
    setTstModalOpen(true);
  };

  const openEditTestimonial = (t: TestimonialEntry) => {
    setEditingTstId(t.id);
    setTstAuthor(t.authorName);
    setTstRole(t.roleOrExam);
    setTstSchool(t.school);
    setTstCity(t.city);
    setTstRating(String(t.rating));
    setTstQuoteFr(t.quoteFr);
    setTstQuoteEn(t.quoteEn);
    setTstOrder(String(t.displayOrder));
    setTstPublished(t.isPublished);
    setTstModalOpen(true);
  };

  const handleSaveTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tstAuthor.trim() || (!tstQuoteFr.trim() && !tstQuoteEn.trim())) {
      showToast(
        isFr ? "Nom et citation requis." : "Author name and quote are required.",
        "error"
      );
      return;
    }
    setSaving(true);
    try {
      const payload = {
        authorName: tstAuthor.trim(),
        roleOrExam: tstRole.trim(),
        school: tstSchool.trim(),
        city: tstCity.trim(),
        rating: Number(tstRating) || 5,
        quoteFr: tstQuoteFr.trim(),
        quoteEn: tstQuoteEn.trim(),
        displayOrder: Number(tstOrder) || 1,
        isPublished: tstPublished,
      };
      if (editingTstId) {
        const res = await apiFetch<{ testimonial: TestimonialEntry }>(
          `/api/admin/testimonials/${editingTstId}`,
          { method: "PATCH", body: JSON.stringify(payload) }
        );
        setTestimonials((prev) =>
          prev.map((item) => (item.id === editingTstId ? res.testimonial : item))
        );
        showToast(isFr ? "Témoignage mis à jour." : "Testimonial updated.", "success");
      } else {
        const res = await apiFetch<{ testimonial: TestimonialEntry }>(
          "/api/admin/testimonials",
          { method: "POST", body: JSON.stringify(payload) }
        );
        setTestimonials((prev) => [...prev, res.testimonial]);
        showToast(isFr ? "Témoignage ajouté." : "Testimonial created.", "success");
      }
      setTstModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleTestimonialPublished = async (t: TestimonialEntry) => {
    try {
      const res = await apiFetch<{ testimonial: TestimonialEntry }>(
        `/api/admin/testimonials/${t.id}`,
        { method: "PATCH", body: JSON.stringify({ isPublished: !t.isPublished }) }
      );
      setTestimonials((prev) => prev.map((x) => (x.id === t.id ? res.testimonial : x)));
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    }
  };

  const handleDeleteTestimonial = (t: TestimonialEntry) => {
    setConfirmState({
      title: isFr ? "Supprimer ce témoignage ?" : "Delete this testimonial?",
      description: isFr
        ? `Le témoignage de ${t.authorName} sera définitivement supprimé.`
        : `The testimonial by ${t.authorName} will be permanently deleted.`,
      onConfirm: async () => {
        try {
          await apiFetch(`/api/admin/testimonials/${t.id}`, { method: "DELETE" });
          setTestimonials((prev) => prev.filter((x) => x.id !== t.id));
          showToast(isFr ? "Témoignage supprimé." : "Testimonial deleted.", "success");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Error", "error");
        }
      },
    });
  };

  // --- Handlers: News ---
  const openNewArticle = () => {
    setEditingNewsId(null);
    setNewsTitleFr("");
    setNewsTitleEn("");
    setNewsSlug("");
    setNewsCategory("Release");
    setNewsAuthor(state.user.name || "MINDORA");
    setNewsDate(new Date().toISOString().slice(0, 10));
    setNewsExcerptFr("");
    setNewsExcerptEn("");
    setNewsContentFr("");
    setNewsContentEn("");
    setNewsPublished(false);
    setNewsModalOpen(true);
  };

  const openEditArticle = (a: NewsArticle) => {
    setEditingNewsId(a.id);
    setNewsTitleFr(a.titleFr);
    setNewsTitleEn(a.titleEn);
    setNewsSlug(a.slug);
    setNewsCategory(a.category);
    setNewsAuthor(a.authorName);
    setNewsDate(a.publishedAt);
    setNewsExcerptFr(a.excerptFr);
    setNewsExcerptEn(a.excerptEn);
    setNewsContentFr(a.contentFr);
    setNewsContentEn(a.contentEn);
    setNewsPublished(a.isPublished);
    setNewsModalOpen(true);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitleFr.trim() && !newsTitleEn.trim()) {
      showToast(isFr ? "Un titre FR ou EN est requis." : "A title (FR or EN) is required.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        titleFr: newsTitleFr.trim(),
        titleEn: newsTitleEn.trim(),
        slug: newsSlug.trim(),
        category: newsCategory,
        authorName: newsAuthor.trim(),
        publishedAt: newsDate,
        excerptFr: newsExcerptFr.trim(),
        excerptEn: newsExcerptEn.trim(),
        contentFr: newsContentFr.trim(),
        contentEn: newsContentEn.trim(),
        isPublished: newsPublished,
      };
      if (editingNewsId) {
        const res = await apiFetch<{ article: NewsArticle }>(`/api/admin/news/${editingNewsId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setArticles((prev) => prev.map((x) => (x.id === editingNewsId ? res.article : x)));
        showToast(isFr ? "Article mis à jour." : "Article updated.", "success");
      } else {
        const res = await apiFetch<{ article: NewsArticle }>("/api/admin/news", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setArticles((prev) => [res.article, ...prev]);
        showToast(isFr ? "Article créé." : "Article created.", "success");
      }
      setNewsModalOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleArticlePublished = async (a: NewsArticle) => {
    try {
      const res = await apiFetch<{ article: NewsArticle }>(`/api/admin/news/${a.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPublished: !a.isPublished }),
      });
      setArticles((prev) => prev.map((x) => (x.id === a.id ? res.article : x)));
      showToast(
        res.article.isPublished
          ? isFr
            ? "Article publié."
            : "Article published."
          : isFr
            ? "Article passé en brouillon."
            : "Article unpublished.",
        "success"
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    }
  };

  const handleDeleteArticle = (a: NewsArticle) => {
    setConfirmState({
      title: isFr ? "Supprimer cet article ?" : "Delete this article?",
      description: isFr
        ? `« ${a.titleFr} » sera définitivement supprimé.`
        : `"${a.titleEn || a.titleFr}" will be permanently deleted.`,
      onConfirm: async () => {
        try {
          await apiFetch(`/api/admin/news/${a.id}`, { method: "DELETE" });
          setArticles((prev) => prev.filter((x) => x.id !== a.id));
          showToast(isFr ? "Article supprimé." : "Article deleted.", "success");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Error", "error");
        }
      },
    });
  };

  // --- Handlers: FAQ ---
  const openNewFaq = () => {
    setEditingFaqId(null);
    setFaqCategory("GCE");
    setFaqOrder(String(faqs.length + 1));
    setFaqQuestionFr("");
    setFaqQuestionEn("");
    setFaqAnswerFr("");
    setFaqAnswerEn("");
    setFaqPublished(true);
    setFaqModalOpen(true);
  };

  const openEditFaq = (f: FaqEntry) => {
    setEditingFaqId(f.id);
    setFaqCategory(f.category);
    setFaqOrder(String(f.displayOrder));
    setFaqQuestionFr(f.questionFr);
    setFaqQuestionEn(f.questionEn);
    setFaqAnswerFr(f.answerFr);
    setFaqAnswerEn(f.answerEn);
    setFaqPublished(f.isPublished);
    setFaqModalOpen(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestionFr.trim() && !faqQuestionEn.trim()) {
      showToast(isFr ? "Question requise." : "Question is required.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload: Partial<FaqEntry> = {
        category: faqCategory,
        displayOrder: Number(faqOrder) || 1,
        questionFr: faqQuestionFr.trim() || faqQuestionEn.trim(),
        questionEn: faqQuestionEn.trim() || faqQuestionFr.trim(),
        answerFr: faqAnswerFr.trim() || faqAnswerEn.trim(),
        answerEn: faqAnswerEn.trim() || faqAnswerFr.trim(),
        isPublished: faqPublished,
      };
      if (editingFaqId) {
        const updated = await adminUpdateFaq(editingFaqId, payload);
        if (updated) {
          setFaqs((prev) => prev.map((x) => (x.id === editingFaqId ? updated : x)));
          setFaqModalOpen(false);
        }
      } else {
        const created = await adminCreateFaq(payload);
        if (created) {
          setFaqs((prev) => [...prev, created]);
          setFaqModalOpen(false);
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFaq = (f: FaqEntry) => {
    setConfirmState({
      title: isFr ? "Supprimer cette question ?" : "Delete this FAQ entry?",
      description: isFr ? f.questionFr : f.questionEn,
      onConfirm: async () => {
        const ok = await adminDeleteFaq(f.id);
        if (ok) setFaqs((prev) => prev.filter((x) => x.id !== f.id));
      },
    });
  };

  // --- Handlers: Legal & About ---
  const handleSaveAboutOrLegal = async () => {
    setSaving(true);
    try {
      const updated = await adminUpdateAbout(aboutDraft);
      if (updated) setAboutDraft(updated);
    } finally {
      setSaving(false);
    }
  };

  // --- Handlers: Contact messages ---
  const handleContactStatus = async (id: string, status: "new" | "read" | "resolved") => {
    try {
      const res = await apiFetch<{ message: ContactSubmission }>(
        `/api/admin/contact-messages/${id}`,
        { method: "PATCH", body: JSON.stringify({ status }) }
      );
      setContacts((prev) => prev.map((c) => (c.id === id ? res.message : c)));
      showToast(isFr ? "Statut mis à jour." : "Status updated.", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    }
  };

  const handleDeleteContact = (c: ContactSubmission) => {
    setConfirmState({
      title: isFr ? "Supprimer ce message ?" : "Delete this message?",
      description: isFr
        ? `Le message de ${c.name} (${c.email}) sera définitivement supprimé.`
        : `The message from ${c.name} (${c.email}) will be permanently deleted.`,
      onConfirm: async () => {
        try {
          await apiFetch(`/api/admin/contact-messages/${c.id}`, { method: "DELETE" });
          setContacts((prev) => prev.filter((x) => x.id !== c.id));
          showToast(isFr ? "Message supprimé." : "Message deleted.", "success");
        } catch (err) {
          showToast(err instanceof Error ? err.message : "Error", "error");
        }
      },
    });
  };

  // --- Handlers: Settings ---
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ settings: ShowcaseSettings }>(
        "/api/admin/showcase/settings",
        { method: "PATCH", body: JSON.stringify(settingsDraft) }
      );
      setSettingsDraft({ ...EMPTY_SETTINGS, ...res.settings });
      showToast(
        isFr ? "Paramètres vitrine enregistrés." : "Showcase settings saved.",
        "success"
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error", "error");
    } finally {
      setSaving(false);
    }
  };

  if (!isAdmin || (!canContent && !canFaq && !canSupport)) {
    return (
      <div className="mx-auto max-w-7xl space-y-6">
        <PageHeader title={isFr ? "Accès restreint" : "Access Restricted"} onBack={goBack} />
        <EmptyState
          illustration="learn"
          title={isFr ? "Permissions insuffisantes" : "Insufficient permissions"}
          description={
            isFr
              ? "Ce module est réservé aux administrateurs habilités à gérer la vitrine."
              : "This console is restricted to authorized showcase administrators."
          }
          action={
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="btn-interactive min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              {isFr ? "Retour au tableau admin" : "Back to Admin"}
            </button>
          }
        />
      </div>
    );
  }

  const tabs: Array<{
    id: ShowcaseTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    allowed: boolean;
  }> = [
    { id: "reviews", label: isFr ? "Avis" : "Reviews", icon: Star, badge: pendingReviewsCount, allowed: canContent },
    { id: "testimonials", label: isFr ? "Témoignages" : "Testimonials", icon: MessageSquareQuote, allowed: canContent },
    { id: "news", label: isFr ? "Actualités" : "News / Blog", icon: Newspaper, allowed: canContent },
    { id: "faq", label: "FAQ", icon: HelpCircle, allowed: canFaq },
    { id: "legal", label: isFr ? "Pages légales" : "Legal Pages", icon: Scale, allowed: canContent },
    { id: "about", label: isFr ? "Histoire" : "About", icon: Info, allowed: canContent },
    { id: "contact", label: "Contact", icon: Inbox, badge: newContactsCount, allowed: canSupport },
    { id: "settings", label: isFr ? "Paramètres" : "Settings", icon: Settings, allowed: canContent },
  ];

  const guideByTab: Record<ShowcaseTab, { where: string; what: string; how: string }> = {
    reviews: {
      where: isFr ? "Console Vitrine · Modération des avis" : "Showcase Console · Reviews Moderation",
      what: isFr ? "Approuver, rejeter ou supprimer les avis affichés sur /reviews." : "Approve, reject, or delete reviews shown on /reviews.",
      how: isFr ? "Filtrez par note, niveau, statut ou date puis agissez en un clic." : "Filter by rating, level, status, or date, then moderate in one tap.",
    },
    testimonials: {
      where: isFr ? "Console Vitrine · Témoignages mis en avant" : "Showcase Console · Featured Testimonials",
      what: isFr ? "Créer, ordonner et publier les témoignages FR/EN." : "Create, order, and publish bilingual testimonials.",
      how: isFr ? "Cliquez sur Nouveau témoignage ou modifiez une fiche existante." : "Click New testimonial or edit an existing card.",
    },
    news: {
      where: isFr ? "Console Vitrine · Actualités & Blog" : "Showcase Console · News & Blog",
      what: isFr ? "Rédiger des annonces, conseils d'examens et publier/dépublier." : "Draft product updates and exam tips, publish or unpublish.",
      how: isFr ? "Basculez entre Brouillon et Publié sans supprimer le contenu." : "Toggle Draft and Published without losing content.",
    },
    faq: {
      where: isFr ? "Console Vitrine · FAQ publique & App" : "Showcase Console · Public & App FAQ",
      what: isFr ? "Gérer les questions/réponses classées par catégorie." : "Manage categorized Q&As synced with showcase and mobile app.",
      how: isFr ? "Filtrez par catégorie (GCE, Bac, IA...) puis ajoutez ou éditez." : "Filter by category, then add or update any entry.",
    },
    legal: {
      where: isFr ? "Console Vitrine · Textes légaux" : "Showcase Console · Legal Documents",
      what: isFr ? "Éditer /privacy, /terms et /cookies en français et anglais." : "Edit /privacy, /terms, and /cookies in FR and EN.",
      how: isFr ? "Choisissez le document ci-dessous, modifiez puis Enregistrez." : "Select a document below, edit both languages, then Save.",
    },
    about: {
      where: isFr ? "Console Vitrine · Histoire & Identité" : "Showcase Console · About & Story",
      what: isFr ? "Mettre à jour le nom, la version, les slogans et liens sociaux." : "Update app name, version, taglines, and social links.",
      how: isFr ? "Modifiez les champs puis cliquez sur Enregistrer les modifications." : "Update any field and tap Save changes.",
    },
    contact: {
      where: isFr ? "Console Vitrine · Boîte de réception Contact" : "Showcase Console · Contact Inbox",
      what: isFr ? "Lire les messages envoyés depuis /contact et suivre leur traitement." : "Triage incoming messages from /contact and track status.",
      how: isFr ? "Marquez chaque message comme Lu ou Résolu après réponse." : "Mark each message as Read or Resolved once handled.",
    },
    settings: {
      where: isFr ? "Console Vitrine · Paramètres généraux" : "Showcase Console · Site Settings",
      what: isFr ? "Configurer SEO, liens stores, APK, réseaux et thème par défaut." : "Configure SEO metadata, store links, APK URL, socials, and default theme.",
      how: isFr ? "Seules les URLs https:// valides sont acceptées pour la sécurité." : "Only valid http(s) public URLs are accepted.",
    },
  };

  const activeGuide = guideByTab[tab];

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <PageHeader
        title={isFr ? "Console Vitrine" : "Showcase Console"}
        subtitle={
          isFr
            ? "Contrôlez tout le site public MINDORA sans redéploiement."
            : "Control every public showcase section live without redeploying."
        }
        onBack={() => navigate("/admin")}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/admin/assistant")}
              className="btn-interactive hidden min-h-[44px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 sm:inline-flex dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-[#818CF8]"
            >
              <span>{isFr ? "Assistant Q/R" : "Q&A Assistant"}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/reviews")}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isFr ? "Voir vitrine" : "Preview"}</span>
            </button>
            <button
              type="button"
              onClick={loadAll}
              aria-label={isFr ? "Actualiser" : "Refresh"}
              className="btn-interactive inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        }
      />

      {/* Quick KPI summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MindoraCard className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Avis en attente" : "Pending reviews"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-amber-600 tabular-nums dark:text-amber-400">
            {pendingReviewsCount}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Témoignages publiés" : "Published testimonials"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-indigo-600 tabular-nums dark:text-[#818CF8]">
            {publishedTstCount}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Articles publiés" : "Published articles"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {publishedNewsCount}
          </p>
        </MindoraCard>
        <MindoraCard className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
            {isFr ? "Messages non lus" : "Unread contacts"}
          </p>
          <p className="mt-1 font-mono text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
            {newContactsCount}
          </p>
        </MindoraCard>
      </div>

      {/* Section tabs */}
      <div
        role="tablist"
        aria-label={isFr ? "Sections vitrine" : "Showcase sections"}
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {tabs
          .filter((t) => t.allowed)
          .map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => switchTab(t.id)}
                className={`btn-interactive inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#131824] dark:text-[#E2E8F0]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{t.label}</span>
                {t.badge && t.badge > 0 ? (
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold tabular-nums ${
                      active ? "bg-white/20 text-white dark:bg-black/20 dark:text-[#0A0E1A]" : "bg-rose-600 text-white"
                    }`}
                  >
                    {t.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
      </div>

      <GuidingBanner
        isFr={isFr}
        where={activeGuide.where}
        what={activeGuide.what}
        how={activeGuide.how}
      />

      {loading && reviews.length === 0 && testimonials.length === 0 && articles.length === 0 ? (
        <CardListSkeleton cards={4} />
      ) : null}

      {/* ===================== 1. REVIEWS ===================== */}
      {tab === "reviews" && canContent && (
        <div className="space-y-4">
          <MindoraCard className="p-4">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
              <div className="relative lg:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isFr ? "Rechercher un avis, lycée, élève..." : "Search review, school, student..."}
                  className={`${inputCls} pl-9`}
                />
              </div>
              <BottomSheetPicker
                label={isFr ? "Statut" : "Status"}
                value={reviewStatusFilter}
                onSelect={setReviewStatusFilter}
                options={[
                  { value: "all", label: isFr ? "Tous statuts" : "All statuses" },
                  { value: "pending", label: isFr ? "En attente" : "Pending" },
                  { value: "approved", label: isFr ? "Approuvés" : "Approved" },
                  { value: "rejected", label: isFr ? "Rejetés" : "Rejected" },
                ]}
              />
              <BottomSheetPicker
                label={isFr ? "Note" : "Rating"}
                value={reviewRatingFilter}
                onSelect={setReviewRatingFilter}
                options={[
                  { value: "all", label: isFr ? "Toutes notes" : "All ratings" },
                  { value: "5", label: "5 ★" },
                  { value: "4", label: "4 ★" },
                  { value: "3", label: "3 ★" },
                  { value: "2", label: "2 ★" },
                  { value: "1", label: "1 ★" },
                ]}
              />
              <BottomSheetPicker
                label={isFr ? "Période" : "Date"}
                value={reviewPeriodFilter}
                onSelect={setReviewPeriodFilter}
                options={[
                  { value: "all", label: isFr ? "Toutes dates" : "All time" },
                  { value: "7", label: isFr ? "7 derniers jours" : "Last 7 days" },
                  { value: "30", label: isFr ? "30 derniers jours" : "Last 30 days" },
                  { value: "90", label: isFr ? "90 derniers jours" : "Last 90 days" },
                ]}
              />
            </div>
            {levelOptions.length > 1 && (
              <div className="mt-3 max-w-xs">
                <BottomSheetPicker
                  label={isFr ? "Examen / Niveau" : "Exam / Level"}
                  value={reviewLevelFilter}
                  onSelect={setReviewLevelFilter}
                  options={levelOptions}
                />
              </div>
            )}
          </MindoraCard>

          {filteredReviews.length === 0 ? (
            <EmptyState
              illustration="learn"
              title={isFr ? "Aucun avis trouvé" : "No reviews found"}
              description={
                isFr
                  ? "Ajustez vos filtres ou revenez plus tard pour modérer les nouveaux retours."
                  : "Adjust your filters or check back later for new student submissions."
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredReviews.map((r) => (
                <MindoraCard key={r.id} className="flex flex-col justify-between gap-3 p-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {r.userName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                          {[r.level, r.school, r.city].filter(Boolean).join(" · ") || "—"}
                        </p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${REVIEW_STATUS_BADGE[r.status]}`}>
                        {r.status === "pending"
                          ? isFr ? "En attente" : "Pending"
                          : r.status === "approved"
                            ? isFr ? "Approuvé" : "Approved"
                            : isFr ? "Rejeté" : "Rejected"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`h-3.5 w-3.5 ${i < r.rating ? "fill-amber-400" : "opacity-25"}`} />
                      ))}
                      <span className="ml-2 font-mono text-[11px] text-slate-400">{r.createdAt}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
                      {r.comment}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                    {r.status !== "approved" && (
                      <button
                        type="button"
                        onClick={() => handleReviewStatus(r.id, "approved")}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isFr ? "Approuver" : "Approve"}</span>
                      </button>
                    )}
                    {r.status !== "rejected" && (
                      <button
                        type="button"
                        onClick={() => handleReviewStatus(r.id, "rejected")}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-600 px-3 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{isFr ? "Rejeter" : "Reject"}</span>
                      </button>
                    )}
                    {r.status !== "pending" && (
                      <button
                        type="button"
                        onClick={() => handleReviewStatus(r.id, "pending")}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        <span>{isFr ? "Remettre en attente" : "Pending"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(r)}
                      aria-label={isFr ? "Supprimer l'avis" : "Delete review"}
                      className="ml-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </MindoraCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== 2. TESTIMONIALS ===================== */}
      {tab === "testimonials" && canContent && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isFr ? "Rechercher un témoignage..." : "Search testimonials..."}
                className={`${inputCls} pl-9`}
              />
            </div>
            <button
              type="button"
              onClick={openNewTestimonial}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Nouveau témoignage" : "New testimonial"}</span>
            </button>
          </div>

          {filteredTestimonials.length === 0 ? (
            <EmptyState
              illustration="learn"
              title={isFr ? "Aucun témoignage éditorial" : "No curated testimonials"}
              description={
                isFr
                  ? "Ajoutez vos meilleurs retours d'élèves ou de parents à mettre en avant sur la vitrine."
                  : "Add highlighted student or parent quotes to display on the public showcase."
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredTestimonials.map((t) => (
                <MindoraCard key={t.id} className="flex flex-col justify-between gap-3 p-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{t.authorName}</p>
                        <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                          {[t.roleOrExam, t.school, t.city].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          t.isPublished
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-700 dark:bg-[#1E2433] dark:text-[#94A3B8]"
                        }`}
                      >
                        {t.isPublished ? (isFr ? "Publié" : "Published") : isFr ? "Masqué" : "Hidden"}
                      </span>
                    </div>
                    <p className="text-sm italic text-slate-700 dark:text-[#E2E8F0]">
                      « {isFr ? t.quoteFr : t.quoteEn} »
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                    <button
                      type="button"
                      onClick={() => openEditTestimonial(t)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{isFr ? "Modifier" : "Edit"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTestimonialPublished(t)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                    >
                      {t.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{t.isPublished ? (isFr ? "Masquer" : "Hide") : isFr ? "Publier" : "Publish"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTestimonial(t)}
                      aria-label={isFr ? "Supprimer le témoignage" : "Delete testimonial"}
                      className="ml-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </MindoraCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== 3. NEWS / BLOG ===================== */}
      {tab === "news" && canContent && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isFr ? "Rechercher un article..." : "Search articles..."}
                className={`${inputCls} pl-9`}
              />
            </div>
            <button
              type="button"
              onClick={openNewArticle}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Nouvel article" : "New article"}</span>
            </button>
          </div>

          {filteredArticles.length === 0 ? (
            <EmptyState
              illustration="learn"
              title={isFr ? "Aucun article" : "No articles yet"}
              description={
                isFr
                  ? "Publiez des annonces de mise à jour, astuces d'examens et actualités communautaires."
                  : "Publish release notes, exam prep tips, and community updates."
              }
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {filteredArticles.map((a) => (
                <MindoraCard key={a.id} className="flex flex-col justify-between gap-3 p-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                          {a.category}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">{a.publishedAt}</span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          a.isPublished
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {a.isPublished ? (isFr ? "Publié" : "Published") : isFr ? "Brouillon" : "Draft"}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {isFr ? a.titleFr : a.titleEn}
                    </h3>
                    <p className="line-clamp-2 text-xs text-slate-600 dark:text-[#94A3B8]">
                      {isFr ? a.excerptFr : a.excerptEn}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                    <button
                      type="button"
                      onClick={() => openEditArticle(a)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{isFr ? "Modifier" : "Edit"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleArticlePublished(a)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                    >
                      {a.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                      <span>{a.isPublished ? (isFr ? "Dépublier" : "Unpublish") : isFr ? "Publier" : "Publish"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteArticle(a)}
                      aria-label={isFr ? "Supprimer l'article" : "Delete article"}
                      className="ml-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </MindoraCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== 4. FAQ ===================== */}
      {tab === "faq" && canFaq && (
        <div className="space-y-4">
          <MindoraCard className="flex flex-wrap items-end justify-between gap-3 p-4">
            <div className="grid w-full flex-1 gap-3 sm:grid-cols-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isFr ? "Rechercher dans la FAQ..." : "Search FAQ..."}
                  className={`${inputCls} pl-9`}
                />
              </div>
              <BottomSheetPicker
                label={isFr ? "Catégorie" : "Category"}
                value={faqCategoryFilter}
                onSelect={setFaqCategoryFilter}
                options={[
                  { value: "all", label: isFr ? "Toutes catégories" : "All categories" },
                  ...FAQ_CATEGORIES.map((c) => ({ value: c, label: c })),
                ]}
              />
            </div>
            <button
              type="button"
              onClick={openNewFaq}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Plus className="h-4 w-4" />
              <span>{isFr ? "Nouvelle FAQ" : "New FAQ"}</span>
            </button>
          </MindoraCard>

          {filteredFaqs.length === 0 ? (
            <EmptyState
              illustration="learn"
              title={isFr ? "Aucune question trouvée" : "No FAQ entries found"}
              description={isFr ? "Ajoutez une question fréquente pour aider les élèves." : "Add a common question to help students."}
            />
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((f) => (
                <MindoraCard key={f.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-[#818CF8]">
                        {f.category}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">#{f.displayOrder}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          f.isPublished
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-slate-200 text-slate-600 dark:bg-[#1E2433] dark:text-[#94A3B8]"
                        }`}
                      >
                        {f.isPublished ? (isFr ? "Publiée" : "Published") : isFr ? "Masquée" : "Hidden"}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {isFr ? f.questionFr : f.questionEn}
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-[#94A3B8]">
                      {isFr ? f.answerFr : f.answerEn}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditFaq(f)}
                      aria-label={isFr ? "Modifier" : "Edit"}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFaq(f)}
                      aria-label={isFr ? "Supprimer" : "Delete"}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </MindoraCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===================== 5. LEGAL PAGES ===================== */}
      {tab === "legal" && canContent && (
        <MindoraCard className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "privacy" as const, label: "/privacy", desc: isFr ? "Confidentialité" : "Privacy" },
                { id: "terms" as const, label: "/terms", desc: isFr ? "Conditions" : "Terms" },
                { id: "cookies" as const, label: "/cookies", desc: "Cookies" },
              ].map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setLegalDocKey(doc.id)}
                  className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition ${
                    legalDocKey === doc.id
                      ? "bg-indigo-600 text-white dark:bg-[#818CF8] dark:text-[#0A0E1A]"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:bg-[#0A0E1A] dark:text-[#E2E8F0]"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>{doc.desc}</span>
                  <span className="font-mono text-[10px] opacity-70">{doc.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAboutOrLegal}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? (isFr ? "Enregistrement..." : "Saving...") : isFr ? "Enregistrer" : "Save"}</span>
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className={labelCls}>Français ({legalDocKey})</label>
              <textarea
                rows={12}
                value={
                  legalDocKey === "privacy"
                    ? aboutDraft.legal.privacyPolicyFr
                    : legalDocKey === "terms"
                      ? aboutDraft.legal.termsOfServiceFr
                      : aboutDraft.legal.cookiesNoticeFr
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setAboutDraft((prev) => ({
                    ...prev,
                    legal: {
                      ...prev.legal,
                      ...(legalDocKey === "privacy"
                        ? { privacyPolicyFr: val }
                        : legalDocKey === "terms"
                          ? { termsOfServiceFr: val }
                          : { cookiesNoticeFr: val }),
                    },
                  }));
                }}
                className={textareaCls}
              />
            </div>
            <div>
              <label className={labelCls}>English ({legalDocKey})</label>
              <textarea
                rows={12}
                value={
                  legalDocKey === "privacy"
                    ? aboutDraft.legal.privacyPolicyEn
                    : legalDocKey === "terms"
                      ? aboutDraft.legal.termsOfServiceEn
                      : aboutDraft.legal.cookiesNoticeEn
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setAboutDraft((prev) => ({
                    ...prev,
                    legal: {
                      ...prev.legal,
                      ...(legalDocKey === "privacy"
                        ? { privacyPolicyEn: val }
                        : legalDocKey === "terms"
                          ? { termsOfServiceEn: val }
                          : { cookiesNoticeEn: val }),
                    },
                  }));
                }}
                className={textareaCls}
              />
            </div>
          </div>
        </MindoraCard>
      )}

      {/* ===================== 6. ABOUT / STORY ===================== */}
      {tab === "about" && canContent && (
        <MindoraCard className="space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{isFr ? "Nom du produit" : "Product name"}</label>
              <input
                type="text"
                value={aboutDraft.appName}
                onChange={(e) => setAboutDraft((p) => ({ ...p, appName: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Version affichée" : "Displayed version"}</label>
              <input
                type="text"
                value={aboutDraft.version}
                onChange={(e) => setAboutDraft((p) => ({ ...p, version: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Slogan (FR)</label>
              <input
                type="text"
                value={aboutDraft.taglineFr}
                onChange={(e) => setAboutDraft((p) => ({ ...p, taglineFr: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tagline (EN)</label>
              <input
                type="text"
                value={aboutDraft.taglineEn}
                onChange={(e) => setAboutDraft((p) => ({ ...p, taglineEn: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Signature (FR)" : "Footer note (FR)"}</label>
              <input
                type="text"
                value={aboutDraft.madeWithLoveFr}
                onChange={(e) => setAboutDraft((p) => ({ ...p, madeWithLoveFr: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Signature (EN)" : "Footer note (EN)"}</label>
              <input
                type="text"
                value={aboutDraft.madeWithLoveEn}
                onChange={(e) => setAboutDraft((p) => ({ ...p, madeWithLoveEn: e.target.value }))}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAboutOrLegal}
              className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? (isFr ? "Enregistrement..." : "Saving...") : isFr ? "Enregistrer l'histoire" : "Save story"}</span>
            </button>
          </div>
        </MindoraCard>
      )}

      {/* ===================== 7. CONTACT INBOX ===================== */}
      {tab === "contact" && canSupport && (
        <div className="space-y-4">
          <MindoraCard className="grid gap-3 p-4 sm:grid-cols-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isFr ? "Rechercher un expéditeur ou sujet..." : "Search sender or subject..."}
                className={`${inputCls} pl-9`}
              />
            </div>
            <BottomSheetPicker
              label={isFr ? "Statut" : "Status"}
              value={contactStatusFilter}
              onSelect={setContactStatusFilter}
              options={[
                { value: "all", label: isFr ? "Tous" : "All" },
                { value: "new", label: isFr ? "Nouveaux" : "New" },
                { value: "read", label: isFr ? "Lus" : "Read" },
                { value: "resolved", label: isFr ? "Résolus" : "Resolved" },
              ]}
            />
          </MindoraCard>

          {filteredContacts.length === 0 ? (
            <EmptyState
              illustration="learn"
              title={isFr ? "Boîte de réception vide" : "Inbox is empty"}
              description={isFr ? "Aucun message ne correspond au filtre actuel." : "No messages match the current filter."}
            />
          ) : (
            <div className="space-y-3">
              {filteredContacts.map((c) => {
                const st = c.status || "new";
                return (
                  <MindoraCard key={c.id} className="space-y-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{c.subject || (isFr ? "(Sans objet)" : "(No subject)")}</p>
                        <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                          {c.name} · {c.email} · <span className="font-mono">{c.createdAt}</span>
                        </p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${CONTACT_STATUS_BADGE[st]}`}>
                        {st === "new" ? (isFr ? "Nouveau" : "New") : st === "read" ? (isFr ? "Lu" : "Read") : isFr ? "Résolu" : "Resolved"}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-[#E2E8F0]">
                      {c.message}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-[#2D3748]">
                      {st !== "read" && (
                        <button
                          type="button"
                          onClick={() => handleContactStatus(c.id, "read")}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-[#2D3748] dark:text-[#E2E8F0]"
                        >
                          <MailCheck className="h-3.5 w-3.5" />
                          <span>{isFr ? "Marquer lu" : "Mark read"}</span>
                        </button>
                      )}
                      {st !== "resolved" && (
                        <button
                          type="button"
                          onClick={() => handleContactStatus(c.id, "resolved")}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{isFr ? "Résolu" : "Resolve"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(c)}
                        aria-label={isFr ? "Supprimer le message" : "Delete message"}
                        className="ml-auto inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </MindoraCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== 8. SETTINGS ===================== */}
      {tab === "settings" && canContent && (
        <form onSubmit={handleSaveSettings}>
          <MindoraCard className="space-y-5 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>{isFr ? "Titre du site (FR)" : "Site title (FR)"}</label>
                <input
                  type="text"
                  value={settingsDraft.siteTitleFr}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, siteTitleFr: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{isFr ? "Titre du site (EN)" : "Site title (EN)"}</label>
                <input
                  type="text"
                  value={settingsDraft.siteTitleEn}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, siteTitleEn: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{isFr ? "Description SEO (FR)" : "SEO description (FR)"}</label>
                <textarea
                  rows={3}
                  value={settingsDraft.siteDescriptionFr}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, siteDescriptionFr: e.target.value }))}
                  className={textareaCls}
                />
              </div>
              <div>
                <label className={labelCls}>{isFr ? "Description SEO (EN)" : "SEO description (EN)"}</label>
                <textarea
                  rows={3}
                  value={settingsDraft.siteDescriptionEn}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, siteDescriptionEn: e.target.value }))}
                  className={textareaCls}
                />
              </div>
              <div>
                <label className={labelCls}>Google Play Store URL</label>
                <input
                  type="url"
                  placeholder="https://play.google.com/..."
                  value={settingsDraft.playStoreUrl}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, playStoreUrl: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Apple App Store URL</label>
                <input
                  type="url"
                  placeholder="https://apps.apple.com/..."
                  value={settingsDraft.appStoreUrl}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, appStoreUrl: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{isFr ? "Lien APK direct" : "Direct APK URL"}</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={settingsDraft.apkDownloadUrl}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, apkDownloadUrl: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{isFr ? "Email support vitrine" : "Public support email"}</label>
                <input
                  type="email"
                  value={settingsDraft.supportEmail}
                  onChange={(e) => setSettingsDraft((p) => ({ ...p, supportEmail: e.target.value }))}
                  className={inputCls}
                />
              </div>
              <BottomSheetPicker
                label={isFr ? "Thème par défaut" : "Default theme"}
                value={settingsDraft.defaultTheme}
                onSelect={(val) =>
                  setSettingsDraft((p) => ({
                    ...p,
                    defaultTheme: val as ShowcaseSettings["defaultTheme"],
                  }))
                }
                options={[
                  { value: "system", label: isFr ? "Système" : "System" },
                  { value: "light", label: isFr ? "Clair" : "Light" },
                  { value: "dark", label: isFr ? "Sombre" : "Dark" },
                ]}
              />
            </div>

            <div className="border-t border-slate-100 pt-4 dark:border-[#2D3748]">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#94A3B8]">
                {isFr ? "Réseaux sociaux" : "Social links"}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {(["whatsapp", "instagram", "youtube", "facebook", "tiktok", "x"] as const).map((key) => (
                  <div key={key}>
                    <label className={labelCls}>{key.charAt(0).toUpperCase() + key.slice(1)}</label>
                    <input
                      type="url"
                      placeholder="https://..."
                      value={settingsDraft.socialLinks[key] || ""}
                      onChange={(e) =>
                        setSettingsDraft((p) => ({
                          ...p,
                          socialLinks: { ...p.socialLinks, [key]: e.target.value },
                        }))
                      }
                      className={inputCls}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="btn-interactive inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-[#818CF8] dark:text-[#0A0E1A]"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? (isFr ? "Enregistrement..." : "Saving...") : isFr ? "Enregistrer les paramètres" : "Save settings"}</span>
              </button>
            </div>
          </MindoraCard>
        </form>
      )}

      {/* ===================== MODALS ===================== */}
      <ResponsiveModal
        open={tstModalOpen}
        onClose={() => setTstModalOpen(false)}
        title={
          editingTstId
            ? isFr ? "Modifier le témoignage" : "Edit testimonial"
            : isFr ? "Nouveau témoignage" : "New testimonial"
        }
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveTestimonial} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{isFr ? "Nom" : "Author name"} *</label>
              <input type="text" required value={tstAuthor} onChange={(e) => setTstAuthor(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Examen / Rôle" : "Exam / Role"}</label>
              <input type="text" value={tstRole} onChange={(e) => setTstRole(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Établissement" : "School"}</label>
              <input type="text" value={tstSchool} onChange={(e) => setTstSchool(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Ville" : "City"}</label>
              <input type="text" value={tstCity} onChange={(e) => setTstCity(e.target.value)} className={inputCls} />
            </div>
            <BottomSheetPicker
              label={isFr ? "Note" : "Rating"}
              value={tstRating}
              onSelect={setTstRating}
              options={["5", "4", "3", "2", "1"].map((v) => ({ value: v, label: `${v} ★` }))}
            />
            <div>
              <label className={labelCls}>{isFr ? "Ordre d'affichage" : "Display order"}</label>
              <input type="number" min={0} value={tstOrder} onChange={(e) => setTstOrder(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>{isFr ? "Citation (FR)" : "Quote (FR)"} *</label>
            <textarea rows={3} value={tstQuoteFr} onChange={(e) => setTstQuoteFr(e.target.value)} className={textareaCls} />
          </div>
          <div>
            <label className={labelCls}>{isFr ? "Citation (EN)" : "Quote (EN)"}</label>
            <textarea rows={3} value={tstQuoteEn} onChange={(e) => setTstQuoteEn(e.target.value)} className={textareaCls} />
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            <input type="checkbox" checked={tstPublished} onChange={(e) => setTstPublished(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
            <span>{isFr ? "Publier sur la vitrine" : "Publish on showcase"}</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTstModalOpen(false)} className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]">
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button type="submit" disabled={saving} className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              {saving ? "..." : isFr ? "Enregistrer" : "Save"}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      <ResponsiveModal
        open={newsModalOpen}
        onClose={() => setNewsModalOpen(false)}
        title={
          editingNewsId
            ? isFr ? "Modifier l'article" : "Edit article"
            : isFr ? "Nouvel article" : "New article"
        }
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveArticle} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{isFr ? "Titre (FR)" : "Title (FR)"} *</label>
              <input type="text" value={newsTitleFr} onChange={(e) => setNewsTitleFr(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Titre (EN)" : "Title (EN)"}</label>
              <input type="text" value={newsTitleEn} onChange={(e) => setNewsTitleEn(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Slug</label>
              <input type="text" placeholder="ex: mise-a-jour-2026" value={newsSlug} onChange={(e) => setNewsSlug(e.target.value)} className={inputCls} />
            </div>
            <BottomSheetPicker
              label={isFr ? "Catégorie" : "Category"}
              value={newsCategory}
              onSelect={(v) => setNewsCategory(v as NewsArticle["category"])}
              options={NEWS_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <div>
              <label className={labelCls}>{isFr ? "Auteur" : "Author"}</label>
              <input type="text" value={newsAuthor} onChange={(e) => setNewsAuthor(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Date de publication" : "Publish date"}</label>
              <button
                type="button"
                onClick={() => setNewsDatePickerOpen(true)}
                className={`${inputCls} flex items-center justify-between text-left font-mono`}
              >
                <span>{newsDate}</span>
                <Clock className="h-4 w-4 text-slate-400" />
              </button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelCls}>{isFr ? "Résumé (FR)" : "Excerpt (FR)"}</label>
              <textarea rows={2} value={newsExcerptFr} onChange={(e) => setNewsExcerptFr(e.target.value)} className={textareaCls} />
            </div>
            <div>
              <label className={labelCls}>{isFr ? "Résumé (EN)" : "Excerpt (EN)"}</label>
              <textarea rows={2} value={newsExcerptEn} onChange={(e) => setNewsExcerptEn(e.target.value)} className={textareaCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>{isFr ? "Contenu (FR)" : "Body (FR)"}</label>
            <textarea rows={5} value={newsContentFr} onChange={(e) => setNewsContentFr(e.target.value)} className={textareaCls} />
          </div>
          <div>
            <label className={labelCls}>{isFr ? "Contenu (EN)" : "Body (EN)"}</label>
            <textarea rows={5} value={newsContentEn} onChange={(e) => setNewsContentEn(e.target.value)} className={textareaCls} />
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            <input type="checkbox" checked={newsPublished} onChange={(e) => setNewsPublished(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
            <span>{isFr ? "Publier immédiatement" : "Publish immediately"}</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewsModalOpen(false)} className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]">
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button type="submit" disabled={saving} className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              {saving ? "..." : isFr ? "Enregistrer" : "Save"}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      <DatePickerSheet
        open={newsDatePickerOpen}
        onClose={() => setNewsDatePickerOpen(false)}
        value={newsDate}
        onSelect={(iso) => {
          setNewsDate(iso);
          setNewsDatePickerOpen(false);
        }}
        title={isFr ? "Date de publication" : "Publish date"}
        isFr={isFr}
      />

      <ResponsiveModal
        open={faqModalOpen}
        onClose={() => setFaqModalOpen(false)}
        title={
          editingFaqId
            ? isFr ? "Modifier la FAQ" : "Edit FAQ"
            : isFr ? "Nouvelle FAQ" : "New FAQ"
        }
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveFaq} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <BottomSheetPicker
              label={isFr ? "Catégorie" : "Category"}
              value={faqCategory}
              onSelect={(v) => setFaqCategory(v as FaqCategory)}
              options={FAQ_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <div>
              <label className={labelCls}>{isFr ? "Ordre" : "Order"}</label>
              <input type="number" min={1} value={faqOrder} onChange={(e) => setFaqOrder(e.target.value)} className={inputCls} />
            </div>
          </div>
          <div>
            <label className={labelCls}>{isFr ? "Question (FR)" : "Question (FR)"} *</label>
            <input type="text" value={faqQuestionFr} onChange={(e) => setFaqQuestionFr(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{isFr ? "Question (EN)" : "Question (EN)"}</label>
            <input type="text" value={faqQuestionEn} onChange={(e) => setFaqQuestionEn(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{isFr ? "Réponse (FR)" : "Answer (FR)"} *</label>
            <textarea rows={3} value={faqAnswerFr} onChange={(e) => setFaqAnswerFr(e.target.value)} className={textareaCls} />
          </div>
          <div>
            <label className={labelCls}>{isFr ? "Réponse (EN)" : "Answer (EN)"}</label>
            <textarea rows={3} value={faqAnswerEn} onChange={(e) => setFaqAnswerEn(e.target.value)} className={textareaCls} />
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            <input type="checkbox" checked={faqPublished} onChange={(e) => setFaqPublished(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600" />
            <span>{isFr ? "Publiée" : "Published"}</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFaqModalOpen(false)} className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 dark:border-[#2D3748] dark:text-[#E2E8F0]">
              {isFr ? "Annuler" : "Cancel"}
            </button>
            <button type="submit" disabled={saving} className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">
              {saving ? "..." : isFr ? "Enregistrer" : "Save"}
            </button>
          </div>
        </form>
      </ResponsiveModal>

      <ConfirmActionModal
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={runConfirmed}
        title={confirmState?.title || ""}
        description={confirmState?.description || ""}
        destructive
        busy={confirmBusy}
      />
    </div>
  );
};
