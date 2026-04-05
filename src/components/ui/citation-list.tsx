import { ScienceCitation } from "@/lib/types";

interface CitationListProps {
  citations: ScienceCitation[];
}

export function CitationList({ citations }: CitationListProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-slate-950/70 p-5">
      <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Scientific References</p>
      <ul className="space-y-2 text-sm text-slate-200">
        {citations.map((citation) => (
          <li key={citation.id} className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
            <p className="font-semibold text-slate-100">{citation.label}</p>
            <p className="text-xs text-slate-400">{citation.source}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{citation.note}</p>
            <a
              href={citation.url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-block text-xs font-medium text-cyan-300 hover:text-cyan-200"
            >
              View source
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
