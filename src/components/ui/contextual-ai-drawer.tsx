"use client";

import { BrainCircuit, Image as ImageIcon, Loader2, Sparkles, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, useRef } from "react";
import { createPortal } from "react-dom";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";

import type { AiInsightResponse, AiMode } from "@/lib/ai/types";

const MAX_IMAGE_DATA_URL_LENGTH = 1_900_000;

const markdownComponents: Components = {
  h2: ({ children }) => <h3 className="mt-5 border-b border-white/10 pb-2 text-base font-semibold text-white">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-200">{children}</h4>,
  p: ({ children }) => <p className="mt-3 text-sm leading-relaxed text-slate-100 first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-100">{children}</ul>,
  ol: ({ children }) => <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-slate-100">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-relaxed marker:text-cyan-200">{children}</li>,
  table: ({ children }) => (
    <div className="mt-4 overflow-x-auto rounded-xl border border-white/15 bg-slate-950/70">
      <table className="min-w-full border-collapse text-left text-xs text-slate-100 md:text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-cyan-500/10 text-cyan-100">{children}</thead>,
  tr: ({ children }) => <tr className="border-b border-white/10">{children}</tr>,
  th: ({ children }) => <th className="px-3 py-2 font-semibold tracking-wide">{children}</th>,
  td: ({ children }) => <td className="px-3 py-2 align-top leading-relaxed text-slate-200">{children}</td>,
  code: ({ children }) => (
    <code className="rounded-md border border-white/10 bg-slate-950/70 px-1.5 py-0.5 font-mono text-[0.82em] text-cyan-100">
      {children}
    </code>
  ),
};

function formatGeneratedAtLabel(isoDate: string): string {
  const parsed = new Date(isoDate);

  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }

  return parsed.toLocaleString();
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

  const country = record.country;

  if (typeof country === "string" && country.trim()) {
    return country.trim();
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
    "selectedCountry",
    "country",
  ];

  for (const key of directFocusKeys) {
    const value = context[key];
    const candidate = readCandidateName(value);

    if (candidate) {
      return candidate;
    }
  }

  const topLocations = context.topLocations;

  if (Array.isArray(topLocations) && topLocations.length > 0) {
    const candidate = readCandidateName(topLocations[0]);

    if (candidate) {
      return candidate;
    }
  }

  return null;
}

export interface ContextualAiRequest {
  mode: AiMode;
  title: string;
  subtitle: string;
  context: Record<string, unknown>;
  defaultQuestion: string;
  suggestions?: string[];
  visualContextTargetId?: string;
  visualContextLabel?: string;
}

interface ContextualAiDrawerProps {
  request: ContextualAiRequest | null;
  onClose: () => void;
}

export function ContextualAiDrawer({ request, onClose }: ContextualAiDrawerProps) {
  const pathname = usePathname();

  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<{role: "user"|"model", content: string}[]>([]);
  const [modelLabel, setModelLabel] = useState<string | null>(null);
  const [generatedAtLabel, setGeneratedAtLabel] = useState<string | null>(null);
  const [capturedImageDataUrl, setCapturedImageDataUrl] = useState<string | null>(null);
  const [isCapturingVisual, setIsCapturingVisual] = useState(false);
  const [visualCaptureError, setVisualCaptureError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const compactSuggestions = useMemo(() => (request?.suggestions ?? []).slice(0, 4), [request]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory, isLoading]);

  useEffect(() => {
    if (!request) {
      return;
    }

    setQuestion(request.defaultQuestion);
    setError(null);
    setChatHistory([]);
    setModelLabel(null);
    setGeneratedAtLabel(null);
    setCapturedImageDataUrl(null);
    setVisualCaptureError(null);
    setIsCapturingVisual(false);
  }, [request]);

  useEffect(() => {
    const targetId = request?.visualContextTargetId;

    if (!targetId) {
      return;
    }

    let cancelled = false;

    const captureVisualContext = async () => {
      setIsCapturingVisual(true);
      setVisualCaptureError(null);

      try {
        const target = document.getElementById(targetId);

        if (!target) {
          if (!cancelled) {
            setVisualCaptureError("Visual context is unavailable for this selection.");
          }
          return;
        }

        const html2canvasModule = await import("html2canvas");
        const html2canvas = html2canvasModule.default;

        const canvas = await html2canvas(target, {
          backgroundColor: "#020617",
          useCORS: true,
          allowTaint: false,
          scale: 0.5,
          logging: false,
          imageTimeout: 4000,
        });

        const dataUrl = canvas.toDataURL("image/jpeg", 0.56);

        if (cancelled) {
          return;
        }

        if (dataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
          setVisualCaptureError("Visual context was too large, so text-only context was used.");
          return;
        }

        setCapturedImageDataUrl(dataUrl);
      } catch {
        if (!cancelled) {
          setVisualCaptureError("Visual context capture failed; continuing with text-only context.");
        }
      } finally {
        if (!cancelled) {
          setIsCapturingVisual(false);
        }
      }
    };

    void captureVisualContext();

    return () => {
      cancelled = true;
    };
  }, [request?.visualContextTargetId]);

  if (!request || !mounted) {
    return null;
  }

  const hasQuestion = question.trim().length >= 4;

  const requestInsight = async (nextQuestion?: string) => {
    const prompt = (nextQuestion ?? question).trim();

    if (prompt.length < 4) {
      setError("Please enter a slightly longer prompt.");
      return;
    }

    setIsLoading(true);
    setError(null);

    const focusArea = extractFocusArea(request.context);
    const runtimeContext = {
      pageRoute: pathname,
      panelTitle: request.title,
      currentUrl: typeof window !== "undefined" ? window.location.href : null,
      browserTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      requestTimestamp: new Date().toISOString(),
      focusArea,
      interactionType: "double-click",
      panelMode: "contextual-side-assistant",
    };

    const enrichedContext = {
      ...request.context,
      aiRuntimeContext: runtimeContext,
      aiVisualContext: {
        attached: Boolean(capturedImageDataUrl),
        label: request.visualContextLabel ?? null,
      },
    };

    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode: request.mode,
          question: prompt,
          messages: chatHistory,
          context: enrichedContext,
          imageDataUrl: capturedImageDataUrl,
        }),
      });

      const payload = (await response.json()) as AiInsightResponse | { message?: string };

      if (!response.ok || !("answer" in payload)) {
        throw new Error((payload as { message?: string }).message ?? "Failed to generate AI insight.");
      }

      setChatHistory((prev) => [
        ...prev,
        { role: "user", content: prompt },
        { role: "model", content: payload.answer },
      ]);
      setModelLabel(payload.model);
      setGeneratedAtLabel(formatGeneratedAtLabel(payload.generatedAt));
      setQuestion("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unexpected AI request error.");
    } finally {
      setIsLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] pointer-events-none flex items-end justify-end p-4 sm:p-6 sm:pb-8">
      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        type="button"
        aria-label="Close assistant"
        onClick={onClose}
        className="pointer-events-auto absolute inset-0 bg-slate-950/40 backdrop-blur-sm"
      />

      <motion.aside
        initial={{ y: "100%", opacity: 0, scale: 0.95 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="pointer-events-auto relative z-10 flex h-[650px] max-h-[85vh] w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#050912] shadow-[0_20px_80px_rgba(2,6,23,0.85)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="shrink-0 border-b border-white/10 px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-cyan-200">Context AI Assistant</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-white">{request.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">{request.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] p-2 text-slate-200 transition hover:bg-white/[0.1]"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 space-y-4 overflow-y-auto px-5 py-4 scroll-smooth">
          <div className="rounded-xl border border-cyan-300/20 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
              Double-click on a chart, table, or map panel to open this assistant with focused context.
            </div>

            {(isCapturingVisual || capturedImageDataUrl || visualCaptureError) && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-300">
                <p className="inline-flex items-center gap-2">
                  <ImageIcon size={13} className="text-cyan-200" />
                  {isCapturingVisual
                    ? "Capturing hidden visual context..."
                    : capturedImageDataUrl
                    ? "Visual context attached for AI analysis."
                    : visualCaptureError ?? "Visual context unavailable."}
                </p>
              </div>
            )}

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



            {error && (
              <p className="rounded-xl border border-red-300/35 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>
            )}

            {chatHistory.map((msg, idx) => (
              <article
                key={idx}
                className={`rounded-2xl p-4 ${
                  msg.role === "user"
                    ? "bg-slate-800/40 text-slate-200 border border-slate-700/50 ml-12"
                    : "border border-cyan-300/20 bg-[linear-gradient(160deg,rgba(6,17,32,0.88),rgba(2,8,23,0.92))] mr-4"
                }`}
              >
                {msg.role === "model" && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs uppercase tracking-[0.18em] text-cyan-200">AI response</p>
                    {idx === chatHistory.length - 1 && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        {modelLabel && <span className="rounded-full border border-white/10 px-2 py-0.5">{modelLabel}</span>}
                      </div>
                    )}
                  </div>
                )}

                <div className={msg.role === "model" ? "rounded-xl border border-white/10 bg-white/[0.02] p-3" : ""}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                    {msg.content}
                  </ReactMarkdown>
                </div>
              </article>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2 py-4 pl-2 text-sm text-cyan-300">
                <Loader2 size={16} className="animate-spin" /> Thinking...
              </div>
            )}
            <div ref={messagesEndRef} className="h-1" />
          </div>

          <div className="shrink-0 border-t border-white/10 bg-[#050912] px-5 py-4">
            <label className="block space-y-2">
              <span className="text-xs uppercase tracking-[0.18em] text-slate-400">Prompt</span>
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                rows={3}
                className="w-full rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-cyan-300/60"
                placeholder="Ask for interpretation, priorities, and operational actions..."
              />
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void requestInsight()}
                disabled={!hasQuestion || isLoading}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/40 bg-cyan-500/10 px-3 py-2 text-sm font-medium text-cyan-100 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                {isLoading ? "Analyzing..." : "Ask AI"}
              </button>

              <span className="inline-flex items-center gap-2 rounded-full border border-fuchsia-300/35 bg-fuchsia-500/10 px-2.5 py-1 text-[11px] font-medium text-fuchsia-100">
                <BrainCircuit size={12} />
                AI-enabled
              </span>

              {chatHistory.length > 0 && (
                <button
                  type="button"
                  onClick={() => setChatHistory([])}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg text-xs text-slate-400 hover:text-white transition"
                >
                  <X size={12} /> Clear Chat
                </button>
              )}
            </div>
          </div>
      </motion.aside>
    </div>,
    document.body
  );
}
