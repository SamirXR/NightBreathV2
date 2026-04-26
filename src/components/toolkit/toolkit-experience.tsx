"use client";

import {
  ArrowUpDown,
  Compass,
  Download,
  Filter,
  HandHeart,
  Landmark,
  Leaf,
  Route,
  Shield,
  Sparkles,
  Waves,
} from "lucide-react";
import { type ComponentType, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ContextualAiDrawer, type ContextualAiRequest } from "@/components/ui/contextual-ai-drawer";
import { RiskPill } from "@/components/ui/risk-pill";
import { StableResponsiveContainer } from "@/components/ui/stable-responsive-container";
import { useIsClient } from "@/hooks/use-is-client";
import { interventions, timelineOrder } from "@/lib/data/interventions";
import { neighborhoods } from "@/lib/data/neighborhoods";
import { globalTop10VulnerableLocations } from "@/lib/data/global-top10";
import { getRiskTier, scoreNeighborhood } from "@/lib/nhvi";
import { exportNightBreathBrief } from "@/lib/pdf/export-brief";
import { buildInterventionPlan } from "@/lib/plan-builder";
import { Intervention, RiskTier, TimelineTier } from "@/lib/types";
import { ToolkitCarousel } from "./toolkit-carousel";

const timelineIcons: Record<TimelineTier, ComponentType<{ size?: number; className?: string }>> = {
  Immediate: HandHeart,
  "Short-Term": Shield,
  Seasonal: Leaf,
  "Medium-Term": Sparkles,
  "Long-Term": Route,
  Infrastructure: Landmark,
};

function averageCooling(intervention: Intervention): number {
  return (intervention.coolingImpactC[0] + intervention.coolingImpactC[1]) / 2;
}

function costBand(costPerUnit: number): "Low" | "Medium" | "High" {
  if (costPerUnit <= 5) {
    return "Low";
  }

  if (costPerUnit <= 140) {
    return "Medium";
  }

  return "High";
}

export function ToolkitExperience() {
  const isMounted = useIsClient();
  const [aiRequest, setAiRequest] = useState<ContextualAiRequest | null>(null);

  const [timelineFilter, setTimelineFilter] = useState<"All" | TimelineTier>("All");
  const [costFilter, setCostFilter] = useState<"All" | "Low" | "Medium" | "High">("All");
  const [sortBy, setSortBy] = useState<"cooling" | "cost" | "equity">("equity");
  const [indigenousOnly, setIndigenousOnly] = useState(false);

  // Global cities for plan builder
  const planCities = useMemo(() => [
    { id: "toronto", label: "Toronto, Canada", ndGainScore: 68.0 },
    ...globalTop10VulnerableLocations.map((c) => ({
      id: c.id,
      label: `${c.country}, ${c.capital}`,
      ndGainScore: c.ndGainScore,
    })),
  ], []);

  const [selectedPlanCityId, setSelectedPlanCityId] = useState("delhi");
  const selectedPlanCity = planCities.find((c) => c.id === selectedPlanCityId) ?? planCities[0];

  // Auto-derive risk tier from ND-GAIN score
  const riskTierInput = useMemo<RiskTier>(() => {
    const score = selectedPlanCity.ndGainScore;
    if (score >= 60) return "Low Risk";
    if (score >= 48) return "Moderate";
    if (score >= 40) return "High Risk";
    return "Critical";
  }, [selectedPlanCity]);

  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState("moss-park");
  const selectedNeighborhood =
    neighborhoods.find((neighborhood) => neighborhood.id === selectedNeighborhoodId) ?? neighborhoods[0];

  const filteredInterventions = useMemo(() => {
    return interventions
      .filter((intervention) => {
        if (timelineFilter !== "All" && intervention.timeline !== timelineFilter) {
          return false;
        }

        if (costFilter !== "All" && costBand(intervention.costPerUnit) !== costFilter) {
          return false;
        }

        if (indigenousOnly && !intervention.indigenousKnowledge) {
          return false;
        }

        return true;
      })
      .sort((left, right) => {
        if (sortBy === "cooling") {
          return averageCooling(right) - averageCooling(left);
        }

        if (sortBy === "cost") {
          return left.costPerUnit - right.costPerUnit;
        }

        return right.equityImpact - left.equityImpact;
      });
  }, [costFilter, indigenousOnly, sortBy, timelineFilter]);

  const indigenousInterventions = interventions.filter((intervention) => intervention.indigenousKnowledge);

  const generatedPlan = useMemo(() => buildInterventionPlan(riskTierInput), [riskTierInput]);

  const chartData = generatedPlan.map((step) => ({
    phase: `P${step.phase}`,
    timeline: step.timeline,
    cumulativeCooling: step.cumulative,
  }));

  const toolkitAiContext = useMemo(
    () => ({
      neighborhood: {
        id: selectedNeighborhood.id,
        name: selectedNeighborhood.name,
        borough: selectedNeighborhood.borough,
        nighttimeMinC: selectedNeighborhood.nighttimeMinC,
        canopyPct: selectedNeighborhood.canopyPct,
        povertyPct: selectedNeighborhood.povertyPct,
        acOwnershipPct: selectedNeighborhood.acOwnershipPct,
      },
      riskTier: riskTierInput,
      filters: {
        timeline: timelineFilter,
        cost: costFilter,
        sortBy,
        indigenousOnly,
      },
      projectedPlan: generatedPlan.slice(0, 6).map((step) => ({
        phase: step.phase,
        name: step.name,
        timeline: step.timeline,
        incrementalCoolingC: step.incremental,
        cumulativeCoolingC: step.cumulative,
      })),
      topInterventions: filteredInterventions.slice(0, 8).map((intervention) => ({
        name: intervention.name,
        timeline: intervention.timeline,
        equityImpact: intervention.equityImpact,
        complexity: intervention.complexity,
        coolingImpactC: intervention.coolingImpactC,
      })),
    }),
    [
      costFilter,
      filteredInterventions,
      generatedPlan,
      indigenousOnly,
      riskTierInput,
      selectedNeighborhood,
      sortBy,
      timelineFilter,
    ],
  );

  const executionNotes = [
    {
      title: "Pilot assumptions",
      detail:
        "Assumes municipal-community coordination, nightly communications capacity, and at least one staffed cooling access pathway during heat alerts.",
    },
    {
      title: "Neighborhood-first allocation",
      detail: `For this run, interventions are prioritized for ${selectedNeighborhood.name} because its profile indicates elevated overnight recovery risk and limited adaptive buffers.`,
    },
    {
      title: "Decision rights",
      detail:
        "Operational triage can move fast, but medium- and long-term actions require resident input and cross-sector review before budget lock-in.",
    },
    {
      title: "Data confidence policy",
      detail:
        "Each recommendation should include freshness, assumptions, and confidence notes so teams do not over-interpret model outputs as certainty.",
    },
  ];

  const tradeoffWatchlist = [
    "Track displacement risk where cooling upgrades could increase rents or speculative pressure.",
    "Track power-demand rebound if AC adoption grows faster than passive cooling investments.",
    "Track biodiversity impacts when hard infrastructure displaces potential canopy corridors.",
    "Track service equity so overnight cooling access is not concentrated only near transit-rich areas.",
  ];

  const downloadToolkitBrief = () => {
    exportNightBreathBrief({
      title: "NightBreath Intervention Plan Brief",
      subtitle:
        "One-page implementation roadmap combining neighborhood vulnerability profile and phased cooling interventions.",
      location: `${selectedPlanCity.label}`,
      riskTier: `${riskTierInput} | ND-GAIN ${selectedPlanCity.ndGainScore}`,
      generatedAt: new Date().toLocaleString("en-CA"),
      metrics: [
        { label: "Nighttime minimum", value: `${selectedNeighborhood.nighttimeMinC.toFixed(1)}C` },
        { label: "Canopy", value: `${selectedNeighborhood.canopyPct}%` },
        { label: "Poverty rate", value: `${selectedNeighborhood.povertyPct}%` },
        { label: "AC ownership", value: `${selectedNeighborhood.acOwnershipPct}%` },
        {
          label: "Projected cumulative cooling",
          value: `-${generatedPlan[generatedPlan.length - 1]?.cumulative.toFixed(1)}C`,
        },
      ],
      findings: [
        "Phased delivery starts with immediate life-safety actions and scales to structural cooling assets.",
        "Equity-first prioritization targets neighborhoods with the weakest nighttime thermal recovery.",
        "Two-Eyed Seeing interventions are integrated with technology and infrastructure pathways.",
        "Implementation sequence can be used as a pilot framework for municipal climate adaptation teams.",
      ],
      interventions: generatedPlan.slice(0, 4).map((step) => ({
        phase: `P${step.phase} (${step.timeline})`,
        intervention: step.name,
        cooling: `-${step.incremental.toFixed(1)}C`,
      })),
    });
  };

  return (
    <main className="space-y-8 pb-16 pt-8">
      <ToolkitCarousel />
      <section className="nb-card nb-card-glow space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="nb-kicker">Night Cooling Toolkit</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Tiered interventions from this week to long-term infrastructure
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
              Built with a Two-Eyed Seeing frame: Indigenous engineering knowledge and western climate
              science are treated as co-equal systems for resilient nighttime cooling.
            </p>
            <p className="mt-2 text-xs text-cyan-100/90">
              Double-click the intervention explorer or plan builder sections to open contextual AI guidance.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-300/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
            Two-Eyed Seeing: design with, not around, place-based thermal intelligence.
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <label className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-200">
            Timeline
            <select
              value={timelineFilter}
              onChange={(event) => setTimelineFilter(event.target.value as "All" | TimelineTier)}
              className="mt-2 w-full rounded-lg border border-white/15 bg-slate-900/90 px-3 py-2 text-sm text-slate-100"
            >
              <option value="All">All tiers</option>
              {timelineOrder.map((timeline) => (
                <option key={timeline} value={timeline}>
                  {timeline}
                </option>
              ))}
            </select>
          </label>

          <label className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-200">
            Cost band
            <select
              value={costFilter}
              onChange={(event) => setCostFilter(event.target.value as "All" | "Low" | "Medium" | "High")}
              className="mt-2 w-full rounded-lg border border-white/15 bg-slate-900/90 px-3 py-2 text-sm text-slate-100"
            >
              <option value="All">All costs</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </label>

          <label className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-200">
            Sort by
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as "cooling" | "cost" | "equity")}
              className="mt-2 w-full rounded-lg border border-white/15 bg-slate-900/90 px-3 py-2 text-sm text-slate-100"
            >
              <option value="equity">Equity priority</option>
              <option value="cooling">Cooling impact</option>
              <option value="cost">Lowest cost</option>
            </select>
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-200">
            Indigenous engineering only
            <input
              type="checkbox"
              checked={indigenousOnly}
              onChange={(event) => setIndigenousOnly(event.target.checked)}
              className="h-4 w-4 accent-amber-400"
            />
          </label>
        </div>
      </section>

      <section className="nb-card space-y-4">
        <div className="flex items-center gap-2">
          <Compass size={16} className="text-amber-300" />
          <h2 className="font-display text-2xl font-semibold text-white">
            Indigenous Knowledge Interventions (Co-Equal Engineering)
          </h2>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {indigenousInterventions.map((intervention) => {
            const Icon = timelineIcons[intervention.timeline];

            return (
              <article
                key={intervention.id}
                className="rounded-2xl border border-amber-300/25 bg-gradient-to-b from-amber-500/15 to-amber-600/5 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <Icon size={16} className="text-amber-200" />
                  <span className="rounded-full border border-amber-200/45 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-amber-100">
                    {intervention.timeline}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-semibold text-amber-50">{intervention.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-amber-100/90">{intervention.description}</p>
                <p className="mt-2 text-xs text-amber-100/85">{intervention.twoEyedSeeing}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section
        className="nb-card space-y-4"
        onDoubleClick={() => {
          setAiRequest({
            mode: "toolkit",
            title: "Intervention Explorer Assistant",
            subtitle: "Analyzes filtered interventions and recommends practical, equity-first priorities.",
            context: {
              ...toolkitAiContext,
              widgetType: "intervention-explorer",
              visibleInterventions: filteredInterventions.slice(0, 20),
            },
            defaultQuestion:
              "Based on the visible interventions and active filters, recommend the best staged strategy.",
            suggestions: [
              "Which interventions are best for immediate cooling and equity impact?",
              "What are the trade-offs of this filtered shortlist?",
              "Recommend a low-cost first month with measurable outcomes.",
              "How should we balance complexity against urgency?",
            ],
          });
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-white">Intervention Explorer</h2>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-xs text-slate-300">
            <Filter size={13} />
            {filteredInterventions.length} interventions visible
            <ArrowUpDown size={13} />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredInterventions.map((intervention) => {
            const Icon = timelineIcons[intervention.timeline];

            return (
              <article key={intervention.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center justify-between gap-3">
                  <Icon size={17} className="text-cyan-200" />
                  <span className="rounded-full border border-white/20 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-slate-300">
                    {intervention.timeline}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-xl font-semibold text-white">{intervention.name}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{intervention.description}</p>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-300">
                  <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                    <p className="text-slate-400">Cooling impact</p>
                    <p className="font-semibold text-cyan-100">
                      {intervention.coolingImpactC[0]}-{intervention.coolingImpactC[1]}C
                    </p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                    <p className="text-slate-400">Cost estimate</p>
                    <p className="font-semibold text-slate-100">{intervention.costLabel}</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                    <p className="text-slate-400">Equity impact</p>
                    <p className="font-semibold text-violet-200">{"★".repeat(intervention.equityImpact)}</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2">
                    <p className="text-slate-400">Complexity</p>
                    <p className="font-semibold text-amber-200">{"●".repeat(intervention.complexity)}</p>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-400">{intervention.scientificBasis}</p>
                <p className="mt-2 text-xs leading-relaxed text-amber-200/90">{intervention.twoEyedSeeing}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section
        className="nb-card nb-card-glow space-y-4"
        onDoubleClick={() => {
          setAiRequest({
            mode: "toolkit",
            title: "Neighborhood Plan Builder Assistant",
            subtitle: "Interprets the generated plan and suggests a defensible implementation sequence.",
            context: {
              ...toolkitAiContext,
              widgetType: "plan-builder",
              generatedPlan,
              chartData,
            },
            defaultQuestion:
              "Create a concise action brief from this generated plan with immediate, short-term, and medium-term priorities.",
            suggestions: [
              "What should happen in the first 14 days?",
              "Which dependencies could block this plan?",
              "How should teams communicate uncertainty and confidence?",
              "Draft an operations brief for municipal and community partners.",
            ],
          });
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <Waves size={16} className="text-cyan-300" />
            <h2 className="font-display text-2xl font-semibold text-white">Build Your Neighborhood Plan</h2>
          </div>
          <button
            type="button"
            onClick={downloadToolkitBrief}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-300/35 bg-violet-500/10 px-3 py-2 text-sm text-violet-100 transition hover:bg-violet-500/20"
          >
            <Download size={14} /> Download one-page PDF
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-sm text-slate-200">
            City
            <select
              value={selectedPlanCityId}
              onChange={(event) => setSelectedPlanCityId(event.target.value)}
              className="mt-2 w-full rounded-lg border border-white/15 bg-slate-900/90 px-3 py-2 text-sm text-slate-100"
            >
              {planCities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.label}
                </option>
              ))}
            </select>
          </label>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Risk Tier (auto)</p>
            <p className="mt-2 text-lg font-semibold text-white">{riskTierInput}</p>
            <p className="text-xs text-slate-400 mt-1">ND-GAIN Score: {selectedPlanCity.ndGainScore}</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Selected City</p>
            <p className="mt-2 text-lg font-semibold text-white">{selectedPlanCity.label}</p>
            <div className="mt-3">
              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                riskTierInput === "Critical" ? "border border-red-300/40 bg-red-500/15 text-red-100" :
                riskTierInput === "High Risk" ? "border border-orange-300/40 bg-orange-500/15 text-orange-100" :
                riskTierInput === "Moderate" ? "border border-amber-300/40 bg-amber-500/15 text-amber-100" :
                "border border-emerald-300/40 bg-emerald-500/15 text-emerald-100"
              }`}>{riskTierInput}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-3">
            {generatedPlan.map((step) => (
              <article key={`${step.id}-${step.phase}`} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Phase {step.phase}</p>
                    <h3 className="font-display text-lg font-semibold text-white">{step.name}</h3>
                    <p className="text-xs text-slate-400">{step.timeline}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Incremental</p>
                    <p className="text-lg font-semibold text-cyan-200">-{step.incremental}C</p>
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{step.twoEyedSeeing}</p>
              </article>
            ))}
          </div>

          <article className="rounded-2xl border border-white/10 bg-slate-950/75 p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Projected cumulative cooling</p>
            <p className="mt-2 font-display text-2xl font-semibold text-cyan-100">
              -{generatedPlan[generatedPlan.length - 1]?.cumulative.toFixed(1)}C by full phase-out
            </p>
            <div className="mt-4 h-[280px] min-w-0">
              {isMounted ? (
                <StableResponsiveContainer>
                  <AreaChart data={chartData} margin={{ top: 16, right: 10, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="coolingArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.65} />
                        <stop offset="100%" stopColor="#0e7490" stopOpacity={0.08} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="phase" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="cumulativeCooling"
                      stroke="#22d3ee"
                      fill="url(#coolingArea)"
                      strokeWidth={3}
                    />
                  </AreaChart>
                </StableResponsiveContainer>
              ) : (
                <div className="grid h-full place-items-center text-sm text-slate-500">Loading chart...</div>
              )}
            </div>
          </article>
        </div>
      </section>

      <section className="nb-card space-y-4">
        <div>
          <p className="nb-kicker">Execution and Governance Notes</p>
          <h2 className="font-display text-2xl font-semibold text-white">Text-ready implementation guardrails</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Use this section as the operational policy layer for your plan: what assumptions exist, who decides,
            and what risks must be monitored while rolling out interventions.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {executionNotes.map((note) => (
            <article key={note.title} className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <p className="text-sm font-semibold text-slate-100">{note.title}</p>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{note.detail}</p>
            </article>
          ))}
        </div>

        <article className="rounded-xl border border-amber-300/25 bg-amber-500/10 p-3">
          <p className="text-xs uppercase tracking-[0.2em] text-amber-100">Systems trade-off watchlist</p>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {tradeoffWatchlist.map((item) => (
              <p key={item} className="rounded-lg border border-amber-300/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-100/95">
                {item}
              </p>
            ))}
          </div>
        </article>
      </section>

      <ContextualAiDrawer request={aiRequest} onClose={() => setAiRequest(null)} />
    </main>
  );
}
