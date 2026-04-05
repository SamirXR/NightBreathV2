import type { Metadata } from "next";
import clsx from "clsx";
import { ShieldCheck, Trees } from "lucide-react";
import Link from "next/link";

import { sourceSections } from "@/lib/data/sources";
import { fetchNasaCmrGranules } from "@/lib/nightbreath/api";

export const metadata: Metadata = {
  title: "Sources | NightBreath",
  description:
    "Centralized registry of NightBreath evidence, APIs, and operational data sources with page-level usage mapping.",
};

const statusClassMap = {
  Live: "border-emerald-300/45 bg-emerald-500/10 text-emerald-100",
  Reference: "border-slate-300/35 bg-slate-400/10 text-slate-100",
  Planned: "border-violet-300/45 bg-violet-500/10 text-violet-100",
} as const;

const evidencePolicyNotes = [
  {
    title: "Transparency",
    detail:
      "Every operational recommendation should surface source freshness, missing fields, and confidence caveats.",
  },
  {
    title: "Two-Eyed validation",
    detail:
      "Data interpretation is expected to be reviewed with place-based community knowledge before high-impact decisions.",
  },
  {
    title: "Equity checks",
    detail:
      "Deployment decisions should be audited for who benefits first, who bears cost, and who remains excluded.",
  },
  {
    title: "Systems trade-offs",
    detail:
      "Cooling actions are reviewed alongside housing pressure, energy demand, and biodiversity implications.",
  },
];

export default async function SourcesPage() {
  const cmrResult = await fetchNasaCmrGranules();

  return (
    <main className="space-y-8 pb-16 pt-8">
      <section className="nb-card nb-card-glow space-y-5">
        <div className="space-y-3">
          <p className="nb-kicker">Central Source Registry</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">
            Sources used across NightBreath
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
            This page consolidates every scientific reference and live data feed used across the platform,
            and shows exactly where each source appears.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <article className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-3">
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-100">Live</p>
            <p className="mt-1 text-sm text-emerald-100/90">Actively powering current features.</p>
          </article>
          <article className="rounded-xl border border-slate-300/25 bg-white/[0.04] p-3">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-100">Reference</p>
            <p className="mt-1 text-sm text-slate-200/90">Scientific or methodology grounding.</p>
          </article>
          <article className="rounded-xl border border-violet-300/35 bg-violet-500/10 p-3">
            <p className="text-xs uppercase tracking-[0.2em] text-violet-100">Planned</p>
            <p className="mt-1 text-sm text-violet-100/90">Roadmap source not yet fully integrated.</p>
          </article>
        </div>
      </section>

      <section className="nb-card space-y-4">
        <div>
          <p className="nb-kicker">Evidence Governance</p>
          <h2 className="font-display text-2xl font-semibold text-white">How NightBreath treats data responsibility</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
            This is not a black-box score feed. NightBreath frames evidence as decision support, requiring transparent
            uncertainty communication and equity review before policy or operational action.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {evidencePolicyNotes.map((note) => (
            <article key={note.title} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <p className="text-sm font-semibold text-slate-100">{note.title}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{note.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {sourceSections.map((section) => (
        <section key={section.id} className="nb-card space-y-4">
          <div>
            <p className="nb-kicker">{section.title}</p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">{section.description}</p>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            {section.entries.map((entry) => (
              <article
                key={entry.id}
                className="rounded-2xl border border-white/10 bg-[linear-gradient(145deg,rgba(15,23,42,0.82),rgba(2,6,23,0.7))] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{entry.provider}</p>
                  <span
                    className={clsx(
                      "rounded-full border px-2.5 py-1 text-[11px] font-medium",
                      statusClassMap[entry.status],
                    )}
                  >
                    {entry.status}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-xl font-semibold text-white">{entry.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{entry.note}</p>

                <div className="mt-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Used in</p>
                  <ul className="mt-2 space-y-2">
                    {entry.usedIn.map((usage) => (
                      <li
                        key={`${entry.id}-${usage.href}-${usage.page}`}
                        className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2"
                      >
                        <Link href={usage.href} className="text-sm font-semibold text-cyan-200 hover:text-cyan-100">
                          {usage.page}
                        </Link>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">{usage.feature}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={entry.url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-cyan-300/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-100 transition hover:bg-cyan-500/20 hover:text-white"
                >
                  Open source
                </a>
              </article>
            ))}
          </div>
        </section>
      ))}

      <section className="nb-card space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-300/35 bg-cyan-500/10 px-3 py-1 text-xs uppercase tracking-[0.14em] text-cyan-100">
          <Trees size={14} />
          NASA CMR Evidence
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-2xl font-semibold text-white">MOD11A1 Granule Metadata</h2>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-300">
            Confirms fresh ingestion cadence for MODIS land surface temperature products powering our GIBS overlays.
          </p>
        </div>

        <div className="space-y-2">
          {cmrResult.data.sample.length === 0 ? (
            <div className="rounded-xl border border-white/12 bg-white/[0.04] p-4 text-sm text-rose-100">
              CMR metadata was unavailable during this run. The app continues with cached context.
            </div>
          ) : (
            cmrResult.data.sample.map((granule) => (
              <article key={granule.id} className="rounded-xl border border-white/12 bg-white/[0.04] p-3">
                <p className="text-xs uppercase tracking-[0.12em] text-cyan-200">{granule.id}</p>
                <p className="mt-1 text-sm text-slate-100">{granule.title}</p>
                <p className="mt-1 text-xs text-slate-400">Updated {granule.updated || "Unknown"}</p>
              </article>
            ))
          )}
        </div>

        <div className="rounded-xl border border-amber-300/30 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2 text-sm text-amber-100">
            <ShieldCheck size={16} />
            Scientific Note
          </div>
          <p className="mt-2 text-sm leading-relaxed text-amber-100/95">
            Satellite LST is not identical to near-surface air temperature, but it is an essential spatial proxy for
            nighttime heat retention and canopy inequity. NightBreath pairs LST context with air-temperature histories
            from NASA POWER and Open-Meteo.
          </p>
        </div>

        <a
          href={cmrResult.status.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-100 transition hover:bg-cyan-500/20 hover:text-white"
        >
          Open CMR endpoint
        </a>
      </section>
    </main>
  );
}
