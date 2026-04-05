"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import Link from "next/link";

import { AiInsightCard } from "@/components/ui/ai-insight-card";
import { CountUp } from "@/components/ui/count-up";
import { RiskPill } from "@/components/ui/risk-pill";
import { StableResponsiveContainer } from "@/components/ui/stable-responsive-container";
import { useIsClient } from "@/hooks/use-is-client";
import { neighborhoods } from "@/lib/data/neighborhoods";
import {
  buildTrendSeries,
  computeEquityGap,
  getRiskTier,
  nhviWeights,
  scoreAllNeighborhoods,
} from "@/lib/nhvi";
import { exportNightBreathBrief } from "@/lib/pdf/export-brief";
import { buildInterventionPlan } from "@/lib/plan-builder";

const componentLabels: Record<keyof typeof nhviWeights, string> = {
  NighttimeTemp: "Nighttime Temp",
  CanopyDeficit: "Canopy Deficit",
  BuildingAge: "Building Age",
  PovertyRate: "Poverty Rate",
  ElderlyPop: "Elderly Population",
  ACDeficit: "AC Deficit",
  SurfaceAlbedo: "Surface Albedo",
};

const componentExplanations: Record<keyof typeof nhviWeights, string> = {
  NighttimeTemp: "Higher nighttime minimums indicate failed physiological recovery windows.",
  CanopyDeficit: "Lower canopy means weaker shade and weaker evapotranspiration cooling.",
  BuildingAge: "Older envelopes release stored daytime heat into occupied nighttime periods.",
  PovertyRate: "Higher poverty increases heat exposure and lowers adaptive options.",
  ElderlyPop: "A larger older adult population increases physiological vulnerability.",
  ACDeficit: "Low cooling access raises uncompensated overnight heat strain.",
  SurfaceAlbedo: "Dark, low-albedo surfaces absorb and re-radiate more heat after sunset.",
};

export function DashboardExperience() {
  const [selectedId, setSelectedId] = useState("thorncliffe-park");
  const isMounted = useIsClient();

  const ranked = useMemo(() => scoreAllNeighborhoods(neighborhoods), []);

  const selected = ranked.find((entry) => entry.neighborhood.id === selectedId) ?? ranked[0];

  const radarData = useMemo(() => {
    return (Object.keys(nhviWeights) as Array<keyof typeof nhviWeights>).map((key) => ({
      factor: componentLabels[key],
      value: selected.breakdown[key],
      fullMark: 100,
    }));
  }, [selected.breakdown]);

  const topSix = ranked.slice(0, 6).map((entry) => ({
    name: entry.neighborhood.name,
    NHVI: entry.breakdown.score,
  }));

  const hottest = ranked[0];
  const coolest = ranked[ranked.length - 1];
  const hottestTrend = buildTrendSeries(hottest.neighborhood);
  const coolestTrend = buildTrendSeries(coolest.neighborhood);

  const trendData = hottestTrend.map((point, index) => ({
    year: point.year,
    vulnerable: point.value,
    protected: coolestTrend[index]?.value ?? coolestTrend[coolestTrend.length - 1].value,
  }));

  const equityGap = computeEquityGap(neighborhoods);
  const selectedRiskTier = getRiskTier(selected.breakdown.score);
  const selectedPlan = useMemo(() => buildInterventionPlan(selectedRiskTier), [selectedRiskTier]);

  const dashboardAiContext = useMemo(
    () => ({
      selectedNeighborhood: {
        id: selected.neighborhood.id,
        name: selected.neighborhood.name,
        borough: selected.neighborhood.borough,
      },
      selectedBreakdown: selected.breakdown,
      selectedRiskTier,
      equityGap,
      topNeighborhoods: topSix,
      divergenceTrendTail: trendData.slice(-6),
      topPlanPreview: selectedPlan.slice(0, 4).map((step) => ({
        phase: step.phase,
        name: step.name,
        timeline: step.timeline,
        incrementalCoolingC: step.incremental,
      })),
    }),
    [equityGap, selected, selectedPlan, selectedRiskTier, topSix, trendData],
  );

  const downloadDashboardBrief = () => {
    exportNightBreathBrief({
      title: "NightBreath Data Story Brief",
      subtitle:
        "One-page summary of NHVI diagnostics, equity gap, and a phased intervention path for decision support.",
      location: `${selected.neighborhood.name}, ${selected.neighborhood.borough}`,
      riskTier: `${selectedRiskTier} | NHVI ${selected.breakdown.score.toFixed(1)}`,
      generatedAt: new Date().toLocaleString("en-CA"),
      metrics: [
        { label: "NHVI score", value: selected.breakdown.score.toFixed(1) },
        { label: "Equity gap", value: `${equityGap.toFixed(1)} points` },
        { label: "Nighttime temp factor", value: selected.breakdown.NighttimeTemp.toFixed(1) },
        { label: "Canopy deficit factor", value: selected.breakdown.CanopyDeficit.toFixed(1) },
        { label: "AC deficit factor", value: selected.breakdown.ACDeficit.toFixed(1) },
      ],
      findings: [
        "Nighttime thermal exposure and social determinants combine into a measurable vulnerability gradient.",
        "The equity gap quantifies widening divergence between highest-risk and lowest-risk neighborhoods.",
        "Risk tiering supports immediate triage and medium-term adaptation investment prioritization.",
        "Use this brief with local health, housing, and urban-forestry stakeholders for coordinated action.",
      ],
      interventions: selectedPlan.slice(0, 4).map((step) => ({
        phase: `P${step.phase} (${step.timeline})`,
        intervention: step.name,
        cooling: `-${step.incremental.toFixed(1)}C`,
      })),
    });
  };

  const tierCards = [
    { label: "Low Risk", range: "0-25", className: "border-cyan-300/40 bg-cyan-400/10 text-cyan-100" },
    { label: "Moderate", range: "26-50", className: "border-amber-300/40 bg-amber-400/10 text-amber-100" },
    { label: "High Risk", range: "51-75", className: "border-orange-300/40 bg-orange-400/10 text-orange-100" },
    {
      label: "Critical",
      range: "76-100",
      className:
        "border-red-300/45 bg-red-500/15 text-red-100 shadow-[0_0_30px_rgba(239,68,68,0.3)] animate-pulse",
    },
  ];

  return (
    <main className="space-y-8 pb-16 pt-8">
      <section className="nb-card nb-card-glow space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="nb-kicker">NHVI Data Story</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Why nights are becoming deadlier, and for whom
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
              The Night Heat Vulnerability Index combines thermal exposure, urban form, and social determinants
              into a 0-100 score that reveals where heat injustice is compounding fastest.
            </p>
          </div>

          <div className="rounded-2xl border border-violet-300/30 bg-violet-500/10 p-4 text-right">
            <p className="text-xs uppercase tracking-[0.2em] text-violet-200">Equity Gap</p>
            <p className="text-4xl font-semibold text-violet-100">
              <CountUp value={equityGap} decimals={1} />
            </p>
            <p className="text-xs text-violet-100/80">NHVI-point difference between highest and lowest risk neighborhoods</p>
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={downloadDashboardBrief}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-300/35 bg-violet-500/10 px-3 py-2 text-sm text-violet-100 transition hover:bg-violet-500/20"
          >
            <Download size={14} /> Download one-page PDF brief
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Nighttime warming acceleration</p>
            <p className="mt-2 text-3xl font-semibold text-orange-200">~2x faster</p>
            <p className="mt-2 text-sm text-slate-300">Nighttime minima are rising roughly twice daytime highs in urban regions.</p>
            <p className="mt-2 text-xs text-slate-500">Zhao et al. 2014</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Heat mortality timing</p>
            <p className="mt-2 text-3xl font-semibold text-red-200">Predominantly nocturnal</p>
            <p className="mt-2 text-sm text-slate-300">A large share of deaths occur during nighttime and early morning windows.</p>
            <p className="mt-2 text-xs text-slate-500">Murage et al. 2017</p>
          </article>
          <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-400">Urban amplification</p>
            <p className="mt-2 text-3xl font-semibold text-amber-100">Significant attributable burden</p>
            <p className="mt-2 text-sm text-slate-300">Urban heat island intensity materially increases mortality risk in heat events.</p>
            <p className="mt-2 text-xs text-slate-500">Heaviside et al. 2017</p>
          </article>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <article className="nb-card space-y-4">
          <p className="nb-kicker">Formula Breakdown</p>
          <h2 className="font-display text-2xl font-semibold text-white">Night Heat Vulnerability Index (NHVI)</h2>
          <p className="text-sm text-slate-300">
            NHVI = NighttimeTemp + CanopyDeficit + BuildingAge + PovertyRate + ElderlyPop + ACDeficit + SurfaceAlbedo
          </p>

          <div className="space-y-3">
            {(Object.keys(nhviWeights) as Array<keyof typeof nhviWeights>).map((component) => (
              <div key={component} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-slate-100">{componentLabels[component]}</p>
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
                    {(nhviWeights[component] * 100).toFixed(0)}% weight
                  </p>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-amber-300 to-red-500"
                    style={{ width: `${nhviWeights[component] * 100}%` }}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{componentExplanations[component]}</p>
              </div>
            ))}
          </div>
        </article>

        <article className="nb-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="nb-kicker">Selected Neighborhood Profile</p>
              <h2 className="font-display text-2xl font-semibold text-white">{selected.neighborhood.name}</h2>
              <p className="text-sm text-slate-400">{selected.neighborhood.borough}</p>
            </div>
            <RiskPill score={selected.breakdown.score} />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">NHVI Score</p>
              <p className="mt-1 text-3xl font-semibold text-white">{selected.breakdown.score.toFixed(1)}</p>
            </div>
            <label className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-200">
              Neighborhood
              <select
                value={selected.neighborhood.id}
                onChange={(event) => setSelectedId(event.target.value)}
                className="mt-2 w-full rounded-lg border border-white/15 bg-slate-900/90 px-3 py-2 text-sm text-slate-100"
              >
                {ranked.map((entry) => (
                  <option key={entry.neighborhood.id} value={entry.neighborhood.id}>
                    {entry.neighborhood.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="h-[320px] min-w-0 rounded-2xl border border-white/10 bg-slate-950/70 p-2">
            {isMounted ? (
              <StableResponsiveContainer>
                <RadarChart data={radarData} outerRadius={110}>
                  <PolarGrid stroke="#334155" />
                  <PolarAngleAxis dataKey="factor" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fill: "#64748b", fontSize: 10 }} />
                  <Radar
                    name="Contribution"
                    dataKey="value"
                    stroke="#f59e0b"
                    fill="#f97316"
                    fillOpacity={0.46}
                  />
                  <Tooltip />
                </RadarChart>
              </StableResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-sm text-slate-500">Loading chart...</div>
            )}
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <article className="nb-card space-y-4">
          <p className="nb-kicker">Neighborhood Ranking</p>
          <h2 className="font-display text-2xl font-semibold text-white">Highest NHVI neighborhoods</h2>
          <div className="h-[320px] min-w-0 rounded-2xl border border-white/10 bg-slate-950/70 p-2">
            {isMounted ? (
              <StableResponsiveContainer>
                <BarChart data={topSix} margin={{ top: 12, right: 12, left: 0, bottom: 48 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="name"
                    angle={-22}
                    textAnchor="end"
                    interval={0}
                    height={72}
                    tick={{ fill: "#cbd5e1", fontSize: 11 }}
                  />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="NHVI" fill="#ef4444" radius={[6, 6, 0, 0]} />
                </BarChart>
              </StableResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-sm text-slate-500">Loading chart...</div>
            )}
          </div>
        </article>

        <article className="nb-card space-y-4">
          <p className="nb-kicker">Historical Divergence</p>
          <h2 className="font-display text-2xl font-semibold text-white">20-year widening night-heat divide</h2>
          <p className="text-sm text-slate-300">
            The most vulnerable neighborhoods are climbing faster, with accelerating divergence from high-canopy,
            high-resource neighborhoods.
          </p>
          <div className="h-[320px] min-w-0 rounded-2xl border border-white/10 bg-slate-950/70 p-2">
            {isMounted ? (
              <StableResponsiveContainer>
                <LineChart data={trendData} margin={{ top: 20, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="year" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                  <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="vulnerable"
                    name={hottest.neighborhood.name}
                    stroke="#ef4444"
                    strokeWidth={3}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="protected"
                    name={coolest.neighborhood.name}
                    stroke="#22d3ee"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </StableResponsiveContainer>
            ) : (
              <div className="grid h-full place-items-center text-sm text-slate-500">Loading chart...</div>
            )}
          </div>
        </article>
      </section>

      <AiInsightCard
        mode="dashboard"
        title="AI NHVI Analyst"
        subtitle="Interpret score drivers, equity gap pressure, and trend divergence to produce decision-ready adaptation recommendations."
        context={dashboardAiContext}
        defaultQuestion="Explain the top 3 vulnerability drivers for this neighborhood and recommend targeted actions for the next 6 months."
        suggestions={[
          "What does this neighborhood's radar profile imply for intervention sequencing?",
          "Give a short executive summary for policymakers and health teams.",
          "Which indicators should we monitor monthly to validate progress?",
          "Recommend one no-regret action if budget is constrained.",
        ]}
      />

      <section className="nb-card space-y-4">
        <p className="nb-kicker">Risk Tier Classification</p>
        <h2 className="font-display text-2xl font-semibold text-white">Standardized risk bands</h2>
        <div className="grid gap-3 md:grid-cols-4">
          {tierCards.map((tier) => (
            <article key={tier.label} className={`rounded-2xl border p-4 ${tier.className}`}>
              <p className="text-xs uppercase tracking-[0.2em]">{tier.range}</p>
              <h3 className="mt-2 text-2xl font-semibold">{tier.label}</h3>
            </article>
          ))}
        </div>
      </section>

      <section className="nb-card space-y-3">
        <p className="nb-kicker">Sources</p>
        <h2 className="font-display text-2xl font-semibold text-white">Centralized evidence and API registry</h2>
        <p className="text-sm leading-relaxed text-slate-300">
          Source details are now managed in a single place so users can see what data powers each tool and
          page without duplicate source panels.
        </p>
        <Link
          href="/sources"
          className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/35 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-100 transition hover:bg-cyan-500/20"
        >
          Open Sources page
        </Link>
      </section>
    </main>
  );
}
