import React from "react";

interface AdminGuidingBannerProps {
  isFr: boolean;
  where: string;
  what: string;
  how: string;
}

export const AdminGuidingBanner: React.FC<AdminGuidingBannerProps> = ({
  isFr,
  where,
  what,
  how,
}) => (
  <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-xs shadow-xs dark:border-indigo-900/60 dark:bg-indigo-950/25">
    <div className="grid gap-3 sm:grid-cols-3">
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Où suis-je ?" : "Where am I?"}
        </span>
        <p className="mt-0.5 leading-relaxed text-slate-700 dark:text-[#E2E8F0]">{where}</p>
      </div>
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Que puis-je faire ?" : "What can I do?"}
        </span>
        <p className="mt-0.5 leading-relaxed text-slate-700 dark:text-[#E2E8F0]">{what}</p>
      </div>
      <div>
        <span className="font-bold uppercase tracking-wider text-indigo-700 dark:text-[#818CF8]">
          {isFr ? "Comment ?" : "How?"}
        </span>
        <p className="mt-0.5 leading-relaxed text-slate-700 dark:text-[#E2E8F0]">{how}</p>
      </div>
    </div>
  </div>
);
