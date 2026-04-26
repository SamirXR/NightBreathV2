"use client";

import {
  AlertTriangle,
  CloudMoon,
  Download,
  RefreshCw,
  Thermometer,
  Wind,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ContextualAiDrawer, type ContextualAiRequest } from "@/components/ui/contextual-ai-drawer";
import { useIsClient } from "@/hooks/use-is-client";
import { exportNightBreathBrief } from "@/lib/pdf/export-brief";
import { StableResponsiveContainer } from "@/components/ui/stable-responsive-container";

interface PulseLocation {
  id: string;
  rank: number;
  country: string;
  capital: string;
  region: string;
  population: number;
  ndGainScore: number;
  ndGainGlobalRank: number;
  timezone: string;
  localObservationTime: string | null;
  isDay: number;
  temperatureC: number;
  apparentTemperatureC: number;
  humidityPct: number;
  windKmh: number;
  usAqi: number;
  pm25: number;
  pm10: number;
  ozone: number;
  no2: number;
  thermalStress: number;
  riskBand: "Low" | "Elevated" | "High" | "Critical";
  actionMessage: string;
  provider: "open-meteo";
}

interface PulseResponse {
  generatedAt: string;
  summary: {
    averageThermalStress: number;
    highestStressLocation: string | null;
    highestVulnerabilityLocation: string | null;
    criticalCount: number;
    unresolvedLocationCount: number;
  };
  locations: PulseLocation[];
  errors: {
    weather: string | null;
    air: string | null;
    dataCompleteness: string | null;
    freshness: string | null;
  };
}

function formatPopulation(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function GlobalPulseExperience() {
  const isClient = useIsClient();
  const [data, setData] = useState<PulseResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [aiRequest, setAiRequest] = useState<ContextualAiRequest | null>(null);

  const fetchPulse = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/global-pulse", { cache: "no-store" });

      if (!response.ok) {
        throw new Error("Unable to load live global pulse data.");
      }

      const payload = (await response.json()) as PulseResponse;
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error loading pulse data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPulse();

    const interval = window.setInterval(() => {
      void fetchPulse();
    }, 5 * 60 * 1000);

    return () => window.clearInterval(interval);
  }, [fetchPulse]);

  const topFive = useMemo(() => data?.locations.slice(0, 5) ?? [], [data?.locations]);

  const chartData = topFive.map((location) => ({
    location: location.country,
    stress: location.thermalStress,
  }));

  const pulseAiContext = useMemo(() => {
    if (!data) {
      return null;
    }

    return {
      generatedAt: data.generatedAt,
      summary: data.summary,
      topLocations: data.locations.slice(0, 5).map((location) => ({
        country: location.country,
        capital: location.capital,
        region: location.region,
        thermalStress: location.thermalStress,
        riskBand: location.riskBand,
        ndGainScore: location.ndGainScore,
        ndGainGlobalRank: location.ndGainGlobalRank,
        temperatureC: location.temperatureC,
        apparentTemperatureC: location.apparentTemperatureC,
        humidityPct: location.humidityPct,
        usAqi: location.usAqi,
        actionMessage: location.actionMessage,
      })),
      diagnostics: data.errors,
    };
  }, [data]);

  const exportNationalBrief = () => {
    if (!data) {
      return;
    }

    const topLocations = data.locations.slice(0, 4);

    exportNightBreathBrief({
      title: "NightBreath Global Vulnerability Snapshot",
      subtitle:
        "One-page brief combining ND-GAIN vulnerability hotspots with free real-time weather and air-quality indicators.",
      location: "Global top 10 climate-vulnerability hotspots (ND-GAIN)",
      riskTier: `Global Stress Avg ${data.summary.averageThermalStress}/100`,
      generatedAt: new Date(data.generatedAt).toLocaleString("en-CA"),
      metrics: [
        { label: "Average thermal stress", value: `${data.summary.averageThermalStress}/100` },
        { label: "Highest-stress location", value: data.summary.highestStressLocation ?? "N/A" },
        { label: "Most vulnerable baseline", value: data.summary.highestVulnerabilityLocation ?? "N/A" },
        { label: "Critical locations", value: `${data.summary.criticalCount}` },
        { label: "Locations monitored", value: `${data.locations.length}` },
      ],
      findings: [
        "Real-time weather and AQI signals are integrated across globally vulnerable country capitals.",
        "Priority ranking identifies where overnight heat-health interventions should be staged first.",
        "Stress score combines apparent temperature, humidity, AQI burden, and nighttime penalty.",
        "Pair this pulse with local social vulnerability data before operational deployment decisions.",
      ],
      interventions: topLocations.map((location, index) => ({
        phase: `Priority ${index + 1}`,
        intervention: `${location.country} (${location.capital}): ${location.actionMessage}`,
        cooling: `Stress ${location.thermalStress}/100`,
      })),
    });
  };

  return (
    <main className="space-y-8 pb-16 pt-8">
      <section className="nb-card nb-card-glow space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="nb-kicker">Real-Time Climate Signal</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Global Pulse: top 10 climate-vulnerability hotspots
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
              Live weather and air-quality indicators from free APIs, ranked by a Night Thermal Stress score
              to prioritize immediate adaptation actions in highly vulnerable geographies.
            </p>
            <p className="mt-2 text-xs text-cyan-100/90">
              Double-click the ranking chart or any metrics grid to open a contextual AI briefing drawer.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchPulse()}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/35 bg-cyan-500/10 px-3 py-2 text-sm text-cyan-100 transition hover:bg-cyan-500/20"
            >
              <RefreshCw size={14} /> Refresh now
            </button>
            <button
              type="button"
              onClick={exportNationalBrief}
              disabled={!data}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-300/35 bg-violet-500/10 px-3 py-2 text-sm text-violet-100 transition hover:bg-violet-500/20 disabled:opacity-50"
            >
              <Download size={14} /> Download one-page PDF
            </button>
          </div>
        </div>

        {data && (
          <p className="text-xs text-slate-400">
            Last updated: {new Date(data.generatedAt).toLocaleString("en-CA")}. Auto-refresh every 5 minutes.
          </p>
        )}
      </section>

      {isLoading && (
        <section className="nb-card">
          <p className="text-sm text-slate-300">Loading live data...</p>
        </section>
      )}

      {error && (
        <section className="nb-card border-red-400/30">
          <p className="inline-flex items-center gap-2 text-sm text-red-200">
            <AlertTriangle size={14} /> {error}
          </p>
        </section>
      )}

      {data && !isLoading && (
        <>
          {(data.errors.weather || data.errors.air || data.errors.dataCompleteness) && (
            <section className="nb-card border-amber-300/30 bg-amber-500/10">
              <p className="inline-flex items-center gap-2 text-sm font-medium text-amber-100">
                <AlertTriangle size={14} /> Live data diagnostics
              </p>
              <ul className="mt-2 space-y-1 text-xs text-amber-100/90">
                {data.errors.weather && <li>Weather provider: {data.errors.weather}</li>}
                {data.errors.air && <li>Air provider: {data.errors.air}</li>}
                {data.errors.dataCompleteness && <li>{data.errors.dataCompleteness}</li>}
              </ul>
            </section>
          )}

          <section className="grid gap-4 md:grid-cols-3">
            <article className="nb-card">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Average thermal stress</p>
              <p className="mt-2 text-4xl font-semibold text-orange-200">{data.summary.averageThermalStress}</p>
              <p className="mt-1 text-xs text-slate-400">Composite scale 0-100 (higher is worse)</p>
            </article>

            <article className="nb-card">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Highest current stress</p>
              <p className="mt-2 text-3xl font-semibold text-red-200">{data.summary.highestStressLocation ?? "N/A"}</p>
              <p className="mt-1 text-xs text-slate-400">Priority location for immediate heat-health coordination</p>
            </article>

            <article className="nb-card">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Critical watch count</p>
              <p className="mt-2 text-4xl font-semibold text-violet-200">{data.summary.criticalCount}</p>
              <p className="mt-1 text-xs text-slate-400">Locations currently in critical stress band</p>
            </article>
          </section>

          <section
            className="nb-card space-y-4"
            onDoubleClick={() => {
              if (!pulseAiContext) {
                return;
              }

              setAiRequest({
                mode: "pulse",
                title: "Global Pulse Ranking Brief",
                subtitle: "Interprets the thermal stress leaderboard and explains immediate operational priorities.",
                context: {
                  ...pulseAiContext,
                  widgetType: "ranking-chart",
                  chartData,
                },
                defaultQuestion:
                  "Explain what the top stress ranking means and list the next 24-hour priorities for response teams.",
                suggestions: [
                  "Which locations need urgent outreach tonight?",
                  "Where are the largest stress-vs-vulnerability mismatches?",
                  "Draft a short briefing for decision-makers from this chart.",
                  "What should teams monitor over the next 12 hours?",
                ],
              });
            }}
          >
            <div className="flex items-center gap-2">
              <CloudMoon size={16} className="text-cyan-300" />
              <h2 className="font-display text-2xl font-semibold text-white">Top location stress ranking</h2>
            </div>

            <div className="h-[290px] min-w-0 rounded-2xl border border-white/10 bg-slate-950/70 p-2">
              {isClient ? (
                <StableResponsiveContainer>
                  <BarChart data={chartData} margin={{ top: 15, right: 14, left: 0, bottom: 35 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="location" tick={{ fill: "#cbd5e1", fontSize: 11 }} angle={-18} textAnchor="end" interval={0} height={60} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} domain={[0, 100]} />
                    <Tooltip />
                    <Bar dataKey="stress" fill="#ef4444" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </StableResponsiveContainer>
              ) : (
                <div className="grid h-full place-items-center text-sm text-slate-500">Loading chart...</div>
              )}
            </div>
          </section>

          <section
            className="nb-card space-y-4"
            onDoubleClick={() => {
              if (!pulseAiContext) {
                return;
              }

              setAiRequest({
                mode: "pulse",
                title: "Global Location Metrics Brief",
                subtitle: "Uses detailed location cards to translate signals into concrete actions.",
                context: {
                  ...pulseAiContext,
                  widgetType: "metrics-grid",
                  locations: data.locations,
                },
                defaultQuestion:
                  "Compare the location cards and recommend immediate, short-term, and medium-term actions.",
                suggestions: [
                  "Which two locations show the highest compound stress?",
                  "Where do AQI and heat indicate the greatest overnight burden?",
                  "Summarize this grid in an operations-ready note.",
                  "What uncertainty caveats should be included?",
                ],
              });
            }}
          >
            <h2 className="font-display text-2xl font-semibold text-white">Location-by-location live metrics</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.locations.map((location) => (
                <article key={location.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Vulnerability rank #{location.rank}</p>
                      <h3 className="font-display text-xl font-semibold text-white">{location.country}</h3>
                      <p className="text-sm text-slate-400">
                        {location.capital} ({location.region})
                      </p>
                    </div>
                    <span className="rounded-full border border-white/15 px-2 py-1 text-[11px] text-slate-300">
                      Pop {formatPopulation(location.population)}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-slate-300">
                      <p className="text-slate-400">Thermal stress</p>
                      <p className="text-lg font-semibold text-red-200">{location.thermalStress}</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-slate-300">
                      <p className="text-slate-400">Risk band</p>
                      <p className="text-lg font-semibold text-amber-100">{location.riskBand}</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-slate-300">
                      <p className="text-slate-400">US AQI</p>
                      <p className="text-lg font-semibold text-cyan-100">{location.usAqi}</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-slate-300">
                      <p className="text-slate-400">ND-GAIN</p>
                      <p className="text-lg font-semibold text-cyan-100">
                        {location.ndGainScore} (#{location.ndGainGlobalRank})
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 text-sm text-slate-300">
                    <p className="inline-flex items-center gap-2">
                      <Thermometer size={14} className="text-orange-200" />
                      {location.temperatureC}C (feels like {location.apparentTemperatureC}C)
                    </p>
                    <p className="inline-flex items-center gap-2">
                      <Wind size={14} className="text-cyan-200" />
                      Humidity {location.humidityPct}% | Wind {location.windKmh} km/h
                    </p>
                  </div>

                  <p className="mt-3 rounded-xl border border-violet-300/20 bg-violet-500/10 p-3 text-xs leading-relaxed text-violet-100">
                    {location.actionMessage}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      <ContextualAiDrawer request={aiRequest} onClose={() => setAiRequest(null)} />
    </main>
  );
}
