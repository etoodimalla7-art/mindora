import React from "react";
import { SiteFeatureItem } from "../i18n/site";

export const FEATURE_SCREENSHOT_MAP: Record<
  SiteFeatureItem["mockupType"],
  { src: string; altFr: string; altEn: string }
> = {
  ai_tutor: {
    src: "/screenshots/screenshot-02-ai-tutor.webp",
    altFr: "Capture réelle du Tuteur IA MINDORA analysant un cours",
    altEn: "Real MINDORA AI Tutor screenshot analyzing study material",
  },
  past_papers: {
    src: "/screenshots/screenshot-04-past-papers.webp",
    altFr: "Capture réelle du catalogue d'annales officielles GCE et BAC",
    altEn: "Real MINDORA official past papers catalog screenshot",
  },
  flashcards: {
    src: "/screenshots/screenshot-05-flashcards.webp",
    altFr: "Capture réelle des flashcards SM-2 MINDORA",
    altEn: "Real MINDORA SM-2 flashcards review screenshot",
  },
  mock_exams: {
    src: "/screenshots/screenshot-03-mock-exam.webp",
    altFr: "Capture réelle d'un examen blanc chronométré MINDORA",
    altEn: "Real MINDORA timed mock exam screenshot",
  },
  planner: {
    src: "/screenshots/screenshot-08-onboarding.webp",
    altFr: "Capture réelle de la configuration du parcours et planning MINDORA",
    altEn: "Real MINDORA onboarding and study setup screenshot",
  },
  study_groups: {
    src: "/screenshots/screenshot-06-study-groups.webp",
    altFr: "Capture réelle des groupes d'étude et discussions MINDORA",
    altEn: "Real MINDORA study groups and chat screenshot",
  },
  progress: {
    src: "/screenshots/screenshot-07-progress.webp",
    altFr: "Capture réelle des statistiques de progression MINDORA",
    altEn: "Real MINDORA progress analytics screenshot",
  },
  gamification: {
    src: "/screenshots/screenshot-07-progress.webp",
    altFr: "Capture réelle de la progression, des séries et badges MINDORA",
    altEn: "Real MINDORA streaks, badges, and progress screenshot",
  },
  profile: {
    src: "/screenshots/screenshot-01-dashboard.webp",
    altFr: "Capture réelle du tableau de bord et profil MINDORA",
    altEn: "Real MINDORA home dashboard and profile screenshot",
  },
  support: {
    src: "/screenshots/screenshot-06-study-groups.webp",
    altFr: "Capture réelle de l'espace entraide et support MINDORA",
    altEn: "Real MINDORA community help and support screenshot",
  },
};

export const AppScreenshot: React.FC<{
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
  caption?: string;
  variant?: "default" | "dark";
}> = ({ src, alt, priority = false, className = "", caption, variant = "default" }) => (
  <figure className={`mx-auto flex w-full max-w-[300px] flex-col items-center ${className}`}>
    <div
      className={`w-full overflow-hidden rounded-[30px] p-[5px] ${
        variant === "dark"
          ? "border border-white/15 bg-slate-900/90 shadow-[0_32px_72px_-20px_rgba(0,0,0,0.75)] ring-1 ring-inset ring-white/10"
          : "border border-slate-900/10 bg-slate-950 shadow-[0_28px_64px_-20px_rgba(15,23,42,0.28)] ring-1 ring-inset ring-white/10 dark:border-white/10 dark:shadow-[0_28px_64px_-18px_rgba(0,0,0,0.72)]"
      }`}
    >
      <img
        src={src}
        alt={alt}
        width={540}
        height={960}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : undefined}
        className="block aspect-[9/16] w-full rounded-[25px] object-cover object-top"
      />
    </div>
    {caption && (
      <figcaption
        className={`mt-3 text-center text-xs font-medium tracking-tight ${
          variant === "dark" ? "text-slate-300" : "text-slate-600 dark:text-slate-400"
        }`}
      >
        {caption}
      </figcaption>
    )}
  </figure>
);
