import React, { useState } from "react";
import { Check, Copy } from "lucide-react";

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={`${keyPrefix}-code-${i++}`}
          className="rounded-md bg-slate-200/80 px-1.5 py-0.5 font-mono text-[0.85em] text-slate-900 dark:bg-slate-800 dark:text-indigo-200"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${i++}`} className="font-semibold text-slate-950 dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={`${keyPrefix}-i-${i++}`} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

const CodeBlock: React.FC<{ code: string; lang: string }> = ({ code, lang }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard
      ?.writeText(code)
      .then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => {});
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-slate-100 dark:border-slate-700">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5 text-[11px] font-medium text-slate-400">
        <span className="font-mono">{lang || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? "OK" : "Copy"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const AiMarkdown: React.FC<{ content: string; className?: string }> = ({
  content,
  className = "",
}) => {
  if (!content) return null;

  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className={`space-y-2 break-words text-[15px] leading-relaxed ${className}`}>
      {segments.map((seg, segIdx) => {
        if (seg.startsWith("```") && seg.endsWith("```")) {
          const inner = seg.slice(3, -3);
          const firstNewline = inner.indexOf("\n");
          const lang = firstNewline >= 0 ? inner.slice(0, firstNewline).trim() : "";
          const code = firstNewline >= 0 ? inner.slice(firstNewline + 1).replace(/\n$/, "") : inner.trim();
          return <CodeBlock key={`cb-${segIdx}`} lang={lang} code={code} />;
        }

        const lines = seg.split("\n");
        const blocks: React.ReactNode[] = [];
        let listItems: string[] = [];
        let orderedItems: string[] = [];

        const flushList = (keyBase: string) => {
          if (listItems.length > 0) {
            blocks.push(
              <ul key={`ul-${keyBase}`} className="list-disc space-y-1 pl-5">
                {listItems.map((item, idx) => (
                  <li key={`li-${keyBase}-${idx}`}>{renderInline(item, `${keyBase}-u-${idx}`)}</li>
                ))}
              </ul>
            );
            listItems = [];
          }
          if (orderedItems.length > 0) {
            blocks.push(
              <ol key={`ol-${keyBase}`} className="list-decimal space-y-1 pl-5">
                {orderedItems.map((item, idx) => (
                  <li key={`oli-${keyBase}-${idx}`}>{renderInline(item, `${keyBase}-o-${idx}`)}</li>
                ))}
              </ol>
            );
            orderedItems = [];
          }
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trimEnd();
          const keyBase = `${segIdx}-${lineIdx}`;

          if (!line.trim()) {
            flushList(keyBase);
            return;
          }

          const ulMatch = /^\s*[-*•]\s+(.*)$/.exec(line);
          if (ulMatch) {
            if (orderedItems.length > 0) flushList(`${keyBase}-swap`);
            listItems.push(ulMatch[1]);
            return;
          }

          const olMatch = /^\s*\d+[.)]\s+(.*)$/.exec(line);
          if (olMatch) {
            if (listItems.length > 0) flushList(`${keyBase}-swap`);
            orderedItems.push(olMatch[1]);
            return;
          }

          flushList(keyBase);

          if (/^###\s+/.test(line)) {
            blocks.push(
              <h4 key={`h4-${keyBase}`} className="pt-1 font-display text-sm font-bold text-slate-950 dark:text-white">
                {renderInline(line.replace(/^###\s+/, ""), keyBase)}
              </h4>
            );
          } else if (/^##?\s+/.test(line)) {
            blocks.push(
              <h3 key={`h3-${keyBase}`} className="pt-1 font-display text-base font-bold text-slate-950 dark:text-white">
                {renderInline(line.replace(/^##?\s+/, ""), keyBase)}
              </h3>
            );
          } else {
            blocks.push(
              <p key={`p-${keyBase}`} className="whitespace-pre-wrap">
                {renderInline(line, keyBase)}
              </p>
            );
          }
        });

        flushList(`${segIdx}-end`);

        return <React.Fragment key={`seg-${segIdx}`}>{blocks}</React.Fragment>;
      })}
    </div>
  );
};
