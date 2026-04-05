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

import { AiInsightCard } from "@/components/ui/ai-insight-card";
import { useIsClient } from "@/hooks/use-is-client";
import { exportNightBreathBrief } from "@/lib/pdf/export-brief";
import { StableResponsiveContainer } from "@/components/ui/stable-responsive-container";

interface PulseCity {
  id: string;
  rank: number;
  name: string;
  province: string;
  population: number;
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
    highestStressCity: string | null;
    criticalCount: number;
  };
  cities: PulseCity[];
  errors: {
    weather: string | null;
    air: string | null;
    freshness: string | null;
  };
}

function formatPopulation(value: number): string {
  return new Intl.NumberFormat("en-CA").format(value);
}

export function CanadaPulseExperience() {
  const isClient = useIsClient();
  const [data, setData] = useState<PulseResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPulse = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/canada-pulse", { cache: "no-store" });

      if (!response.ok) {
        throw new Error("Unable to load live Canada pulse data.");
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

  const topFive = useMemo(() => data?.cities.slice(0, 5) ?? [], [data?.cities]);

  const chartData = topFive.map((city) => ({
    city: city.name,
    stress: city.thermalStress,
  }));

  const pulseAiContext = useMemo(() => {
    if (!data) {
      return null;
    }

    return {
      generatedAt: data.generatedAt,
      summary: data.summary,
      topCities: data.cities.slice(0, 5).map((city) => ({
        name: city.name,
        province: city.province,
        thermalStress: city.thermalStress,
        riskBand: city.riskBand,
        temperatureC: city.temperatureC,
        apparentTemperatureC: city.apparentTemperatureC,
        humidityPct: city.humidityPct,
        usAqi: city.usAqi,
        actionMessage: city.actionMessage,
      })),
      diagnostics: data.errors,
    };
  }, [data]);

  const exportNationalBrief = () => {
    if (!data) {
      return;
    }

    const topCities = data.cities.slice(0, 4);

    exportNightBreathBrief({
      title: "NightBreath National Snapshot",
      subtitle:
        "One-page brief combining real-time Canada pulse indicators with priority intervention cues for rapid climate adaptation decisions.",
      location: "Canada Top 10 Population Centres",
      riskTier: `National Stress Avg ${data.summary.averageThermalStress}/100`,
      generatedAt: new Date(data.generatedAt).toLocaleString("en-CA"),
      metrics: [
        { label: "Average thermal stress", value: `${data.summary.averageThermalStress}/100` },
        { label: "Highest-stress city", value: data.summary.highestStressCity ?? "N/A" },
        { label: "Critical cities", value: `${data.summary.criticalCount}` },
        { label: "Cities monitored", value: `${data.cities.length}` },
      ],
      findings: [
        "Real-time weather and AQI signals are integrated across the top 10 Canadian population centres.",
        "Priority city ranking identifies where overnight health interventions should be staged first.",
        "Stress score combines apparent temperature, humidity, AQI burden, and nighttime penalty.",
        "Use this pulse alongside local equity and housing vulnerability datasets for deployment decisions.",
      ],
      interventions: topCities.map((city, index) => ({
        phase: `Priority ${index + 1}`,
        intervention: `${city.name}: ${city.actionMessage}`,
        cooling: `Stress ${city.thermalStress}/100`,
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
              Canada Pulse: top 10 population centres
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 md:text-base">
              Live weather and air-quality indicators from free APIs, ranked by a Night Thermal Stress score
              to prioritize immediate adaptation actions.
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
          {(data.errors.weather || data.errors.air) && (
            <section className="nb-card border-amber-300/30 bg-amber-500/10">
              <p className="inline-flex items-center gap-2 text-sm font-medium text-amber-100">
                <AlertTriangle size={14} /> Live data diagnostics
              </p>
              <ul className="mt-2 space-y-1 text-xs text-amber-100/90">
                {data.errors.weather && <li>Weather provider: {data.errors.weather}</li>}
                {data.errors.air && <li>Air provider: {data.errors.air}</li>}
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
              <p className="mt-2 text-3xl font-semibold text-red-200">{data.summary.highestStressCity ?? "N/A"}</p>
              <p className="mt-1 text-xs text-slate-400">Priority city for immediate heat-health coordination</p>
            </article>

            <article className="nb-card">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Critical watch count</p>
              <p className="mt-2 text-4xl font-semibold text-violet-200">{data.summary.criticalCount}</p>
              <p className="mt-1 text-xs text-slate-400">Cities currently in critical stress band</p>
            </article>
          </section>

          <section className="nb-card space-y-4">
            <div className="flex items-center gap-2">
              <CloudMoon size={16} className="text-cyan-300" />
              <h2 className="font-display text-2xl font-semibold text-white">Top city stress ranking</h2>
            </div>

            <div className="h-[290px] min-w-0 rounded-2xl border border-white/10 bg-slate-950/70 p-2">
              {isClient ? (
                <StableResponsiveContainer>
                  <BarChart data={chartData} margin={{ top: 15, right: 14, left: 0, bottom: 35 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="city" tick={{ fill: "#cbd5e1", fontSize: 11 }} angle={-18} textAnchor="end" interval={0} height={60} />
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

          {pulseAiContext && (
            <AiInsightCard
              mode="pulse"
              title="AI Pulse Operator"
              subtitle="Convert live city stress signals into a short operational briefing for next-step response actions."
              context={pulseAiContext}
              defaultQuestion="Generate an overnight operational brief with top priorities, affected cities, and immediate actions for local teams."
              suggestions={[
                "Which 3 cities require immediate intervention and why?",
                "Draft a short public advisory message based on this pulse.",
                "What should municipal ops monitor over the next 12 hours?",
                "Recommend actions if AQI worsens while thermal stress stays high.",
              ]}
            />
          )}

          <section className="nb-card space-y-4">
            <h2 className="font-display text-2xl font-semibold text-white">City-by-city live metrics</h2>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.cities.map((city) => (
                <article key={city.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Rank #{city.rank}</p>
                      <h3 className="font-display text-xl font-semibold text-white">{city.name}</h3>
                      <p className="text-sm text-slate-400">{city.province}</p>
                    </div>
                    <span className="rounded-full border border-white/15 px-2 py-1 text-[11px] text-slate-300">
                      Pop {formatPopulation(city.population)}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-slate-300">
                      <p className="text-slate-400">Thermal stress</p>
                      <p className="text-lg font-semibold text-red-200">{city.thermalStress}</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-slate-300">
                      <p className="text-slate-400">Risk band</p>
                      <p className="text-lg font-semibold text-amber-100">{city.riskBand}</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-slate-300">
                      <p className="text-slate-400">US AQI</p>
                      <p className="text-lg font-semibold text-cyan-100">{city.usAqi}</p>
                    </div>
                    <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2 text-slate-300">
                      <p className="text-slate-400">PM2.5</p>
                      <p className="text-lg font-semibold text-cyan-100">{city.pm25} ug/m3</p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2 text-sm text-slate-300">
                    <p className="inline-flex items-center gap-2">
                      <Thermometer size={14} className="text-orange-200" />
                      {city.temperatureC}C (feels like {city.apparentTemperatureC}C)
                    </p>
                    <p className="inline-flex items-center gap-2">
                      <Wind size={14} className="text-cyan-200" />
                      Humidity {city.humidityPct}% | Wind {city.windKmh} km/h
                    </p>
                  </div>

                  <p className="mt-3 rounded-xl border border-violet-300/20 bg-violet-500/10 p-3 text-xs leading-relaxed text-violet-100">
                    {city.actionMessage}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
