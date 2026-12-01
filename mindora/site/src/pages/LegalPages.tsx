import React from "react";
import { AlertCircle, FileDown } from "lucide-react";
import { useI18n } from "../i18n";
import { downloadLegalPdf } from "../lib/pdfExport";

export function PrivacyPage() {
  const { dict, locale } = useI18n();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">{dict.privacy.title}</h1>
          <p className="text-xs mt-2 font-mono-code" style={{ color: "var(--text-muted)" }}>
            {dict.privacy.updated}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadLegalPdf({
              filename: `mindora-privacy-${locale}.pdf`,
              title: dict.privacy.title,
              updated: dict.privacy.updated,
              disclaimer: dict.legalCommon.draftNotice,
              sections: dict.privacy.sections,
            })
          }
          className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
        >
          <FileDown className="w-4 h-4" />
          <span>{dict.legalCommon.downloadPdf}</span>
        </button>
      </div>

      <div
        role="note"
        className="p-4 rounded-xl border flex items-center gap-3 text-xs font-semibold"
        style={{ backgroundColor: "var(--accent-soft)", borderColor: "var(--accent)", color: "var(--accent)" }}
      >
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{dict.legalCommon.draftNotice}</span>
      </div>

      <div className="space-y-6">
        {dict.privacy.sections.map((s) => (
          <section
            key={s.heading}
            className="p-5 rounded-xl border space-y-2"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <h2 className="font-bold text-base">{s.heading}</h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {s.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function TermsPage() {
  const { dict, locale } = useI18n();
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">{dict.terms.title}</h1>
          <p className="text-xs mt-2 font-mono-code" style={{ color: "var(--text-muted)" }}>
            {dict.terms.updated}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            downloadLegalPdf({
              filename: `mindora-terms-${locale}.pdf`,
              title: dict.terms.title,
              updated: dict.terms.updated,
              disclaimer: dict.legalCommon.draftNotice,
              sections: dict.terms.sections,
            })
          }
          className="inline-flex items-center gap-2 px-4 min-h-12 rounded-lg text-xs font-semibold cursor-pointer"
          style={{ backgroundColor: "var(--brand)", color: "var(--brand-on)" }}
        >
          <FileDown className="w-4 h-4" />
          <span>{dict.legalCommon.downloadPdf}</span>
        </button>
      </div>

      <div
        role="note"
        className="p-4 rounded-xl border flex items-center gap-3 text-xs font-semibold"
        style={{ backgroundColor: "var(--accent-soft)", borderColor: "var(--accent)", color: "var(--accent)" }}
      >
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{dict.legalCommon.draftNotice}</span>
      </div>

      <div className="space-y-6">
        {dict.terms.sections.map((s) => (
          <section
            key={s.heading}
            className="p-5 rounded-xl border space-y-2"
            style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
          >
            <h2 className="font-bold text-base">{s.heading}</h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {s.body}
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
