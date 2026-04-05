"use client";

import { BrainCircuit, Download, Loader2, Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import type { AiInsightResponse, AiMode } from "@/lib/ai/types";

interface AiInsightCardProps {
  mode: AiMode;
  title: string;
  subtitle: string;
  context: Record<string, unknown>;
  defaultQuestion: string;
  suggestions?: string[];
}

const markdownComponents: Components = {
  h1: ({ children }) => <h2 className="mt-4 text-lg font-semibold text-cyan-100 first:mt-0">{children}</h2>,
  h2: ({ children }) => (
    <h3 className="mt-6 border-b border-white/10 pb-2 text-base font-semibold text-white first:mt-0">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">{children}</h4>
  ),
  p: ({ children }) => <p className="mt-3 text-sm leading-relaxed text-slate-100 first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-100">{children}</ul>,
  ol: ({ children }) => <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-slate-100">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-relaxed marker:text-cyan-200">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
  em: ({ children }) => <em className="text-cyan-100">{children}</em>,
  blockquote: ({ children }) => (
    <blockquote className="mt-4 rounded-r-xl border-l-4 border-amber-300/70 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-5 border-white/10" />,
  table: ({ children }) => (
    <div className="mt-4 overflow-x-auto rounded-xl border border-white/15 bg-slate-950/70">
      <table className="min-w-full border-collapse text-left text-xs text-slate-100 md:text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-cyan-500/10 text-cyan-100">{children}</thead>,
  tbody: ({ children }) => <tbody className="[&_tr:last-child]:border-b-0">{children}</tbody>,
  tr: ({ children }) => <tr className="border-b border-white/10">{children}</tr>,
  th: ({ children }) => <th className="px-3 py-2 font-semibold tracking-wide">{children}</th>,
  td: ({ children }) => <td className="px-3 py-2 align-top leading-relaxed text-slate-200">{children}</td>,
  code: ({ className, children }) => {
    const content = String(children).replace(/\n$/, "");
    const isBlock = Boolean(className) || content.includes("\n");

    if (!isBlock) {
      return (
        <code className="rounded-md border border-white/10 bg-slate-950/70 px-1.5 py-0.5 font-mono text-[0.82em] text-cyan-100">
          {content}
        </code>
      );
    }

    return (
      <pre className="mt-3 overflow-x-auto rounded-xl border border-cyan-300/20 bg-slate-950/80 p-3 text-xs text-cyan-50">
        <code className={className}>{content}</code>
      </pre>
    );
  },
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-cyan-200 underline decoration-cyan-400/60 underline-offset-2 hover:text-cyan-100"
    >
      {children}
    </a>
  ),
  input: ({ type, checked }) => {
    if (type === "checkbox") {
      return (
        <input
          type="checkbox"
          disabled
          readOnly
          checked={Boolean(checked)}
          className="mr-2 size-3 accent-cyan-300"
        />
      );
    }

    return <input type={type} />;
  },
};

function formatGeneratedAtLabel(isoDate: string): string {
  const parsed = new Date(isoDate);

  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  return parsed.toLocaleString();
}

function sanitizeSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function asContextRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function readCandidateName(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  const record = asContextRecord(value);

  if (!record) {
    return null;
  }

  const name = record.name;

  if (typeof name === "string" && name.trim()) {
    return name.trim();
  }

  const id = record.id;

  if (typeof id === "string" && id.trim()) {
    return id.trim();
  }

  return null;
}

function extractFocusArea(context: Record<string, unknown>): string | null {
  const directFocusKeys = [
    "selectedNeighborhood",
    "neighborhood",
    "selectedLocation",
    "location",
    "selectedCity",
    "city",
  ];

  for (const key of directFocusKeys) {
    const value = context[key];
    const candidate = readCandidateName(value);

    if (candidate) {
      return candidate;
    }
  }

  const topCities = context.topCities;

  if (Array.isArray(topCities) && topCities.length > 0) {
    const candidate = readCandidateName(topCities[0]);

    if (candidate) {
      return candidate;
    }
  }

  return null;
}

export function AiInsightCard({
  mode,
  title,
  subtitle,
  context,
  defaultQuestion,
  suggestions = [],
}: AiInsightCardProps) {
  const pathname = usePathname();

  const [question, setQuestion] = useState(defaultQuestion);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [modelLabel, setModelLabel] = useState<string | null>(null);
  const [generatedAtLabel, setGeneratedAtLabel] = useState<string | null>(null);
  const [generatedAtIso, setGeneratedAtIso] = useState<string | null>(null);

  const hasQuestion = question.trim().length >= 4;
  const compactSuggestions = useMemo(() => suggestions.slice(0, 4), [suggestions]);

  const requestInsight = async (nextQuestion?: string) => {
    const prompt = (nextQuestion ?? question).trim();

    if (prompt.length < 4) {
      setError("Please enter a slightly longer prompt.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedAtLabel(null);
    setGeneratedAtIso(null);

    const focusArea = extractFocusArea(context);
    const runtimeContext = {
      pageRoute: pathname,
      panelTitle: title,
      pageTitle: typeof document !== "undefined" ? document.title : null,
      currentUrl: typeof window !== "undefined" ? window.location.href : null,
      browserTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      requestTimestamp: new Date().toISOString(),
      focusArea,
    };

    const enrichedContext = {
      ...context,
      aiRuntimeContext: runtimeContext,
    };

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode,
          question: prompt,
          context: enrichedContext,
        }),
      });

      const payload = (await response.json()) as AiInsightResponse | { message?: string };

      if (!response.ok || !("answer" in payload)) {
        throw new Error((payload as { message?: string }).message ?? "Failed to generate AI insight.");
      }

      setAnswer(payload.answer);
      setModelLabel(payload.model);
      setGeneratedAtLabel(formatGeneratedAtLabel(payload.generatedAt));
      setGeneratedAtIso(payload.generatedAt);
      setQuestion(prompt);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unexpected AI request error.");
    } finally {
      setIsLoading(false);
    }
  };

  const downloadPlanPdf = () => {
    if (!answer) {
      return;
    }

    const timestamp = generatedAtIso ?? new Date().toISOString();
    const timeSlug = sanitizeSlug(timestamp.replace(/[:.]/g, "-"));
    const routeSlug = sanitizeSlug(pathname === "/" ? "home" : pathname);
    const fileName = `nightbreath-${mode}-${routeSlug}-plan-${timeSlug}.pdf`;
    const focusArea = extractFocusArea(context) ?? "N/A";

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 42;
    const contentWidth = pageWidth - margin * 2;
    const lineHeight = 14;

    const ensureSpace = (cursorY: number, required = lineHeight): number => {
      if (cursorY + required <= pageHeight - margin) {
        return cursorY;
      }

      doc.addPage();
      return margin;
    };

    const writeWrapped = (text: string, startY: number): number => {
      const normalized = text.trim() || "N/A";
      const lines = doc.splitTextToSize(normalized, contentWidth) as string[];
      let cursorY = startY;

      for (const line of lines) {
        cursorY = ensureSpace(cursorY);
        doc.text(line, margin, cursorY);
        cursorY += lineHeight;
      }

      return cursorY;
    };

    let y = margin;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text(`${title} Plan`, margin, y);
    y += 22;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    y = writeWrapped(`Mode: ${mode}`, y);
    y = writeWrapped(`Route: ${pathname}`, y);
    y = writeWrapped(`Focus: ${focusArea}`, y);
    y = writeWrapped(`Generated: ${formatGeneratedAtLabel(timestamp)}`, y);
    y += 8;

    y = ensureSpace(y, 24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("Prompt", margin, y);
    y += 18;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    y = writeWrapped(question, y);
    y += 10;

    y = ensureSpace(y, 24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("AI Response", margin, y);
    y += 18;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    writeWrapped(answer, y);

    doc.save(fileName);
  };

  return (
    <section className="nb-card nb-card-glow space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="nb-kicker">AI Advisor</p>
          <h2 className="font-display text-2xl font-semibold text-white">{title}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">{subtitle}</p>
        </div>

        <span className="inline-flex items-center gap-2 rounded-full border border-fuchsia-300/35 bg-fuchsia-500/10 px-3 py-1 text-xs font-medium text-fuchsia-100">
          <BrainCircuit size={14} />
          AI-enabled
        </span>
      </div>

      {compactSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {compactSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => {
                setQuestion(suggestion);
                void requestInsight(suggestion);
              }}
              className="rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs text-slate-200 transition hover:bg-white/[0.1]"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      <label className="block space-y-2">
        <span className="text-xs uppercase tracking-[0.18em] text-slate-400">Prompt</span>
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={3}
          className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-cyan-300/60"
          placeholder="Ask for recommendations, risk interpretation, or a phased action plan..."
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void requestInsight()}
          disabled={!hasQuestion || isLoading}
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-500/10 px-3 py-2 text-sm font-medium text-cyan-100 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          {isLoading ? "Generating..." : "Generate insight"}
        </button>

        {answer && (
          <button
            type="button"
            onClick={downloadPlanPdf}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-300/35 bg-violet-500/10 px-3 py-2 text-sm font-medium text-violet-100 transition hover:bg-violet-500/20"
          >
            <Download size={14} />
            Download PDF plan
          </button>
        )}
      </div>

      {error && (
        <p className="rounded-xl border border-red-300/35 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>
      )}

      {answer && (
        <article className="rounded-2xl border border-cyan-300/20 bg-[linear-gradient(160deg,rgba(6,17,32,0.88),rgba(2,8,23,0.92))] p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs uppercase tracking-[0.18em] text-cyan-200">AI response</p>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              {modelLabel && <span className="rounded-full border border-white/10 px-2 py-0.5">{modelLabel}</span>}
              {generatedAtLabel && <span>{generatedAtLabel}</span>}
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.02] p-3 md:p-4">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
              {answer}
            </ReactMarkdown>
          </div>
        </article>
      )}
    </section>
  );
}
