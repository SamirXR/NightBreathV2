"use client";

import dynamic from "next/dynamic";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { AlertTriangle, ArrowUpRight, MoonStar, Waves } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";
import useSWR from "swr";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { ContextualAiDrawer, type ContextualAiRequest } from "@/components/ui/contextual-ai-drawer";
import type { GlobalEvent, NightbreathDataset } from "@/lib/nightbreath/types";

const NightMap = dynamic(() => import("@/components/nightbreath/NightMap"), {
  ssr: false,
  loading: () => (
    <div className="h-[560px] animate-pulse rounded-2xl border border-white/10 bg-white/5" />
  ),
});

const fetcher = async <T,>(url: string): Promise<T> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed request ${response.status}`);
  }
  return (await response.json()) as T;
};

type EventResponse = {
  events: GlobalEvent[];
  fetchedAt: string;
};

type NightbreathExperienceProps = {
  dataset: NightbreathDataset;
};

const noopSubscribe = () => () => {};

function sectionVariant(index: number) {
  return {
    hidden: { opacity: 0, y: 24 },
    show: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        delay: index * 0.08,
      },
    },
  };
}

function formatSigned(value: number, suffix = ""): string {
  if (value > 0) {
    return `+${value.toFixed(2)}${suffix}`;
  }
  return `${value.toFixed(2)}${suffix}`;
}

function formatEventUtc(value: string): string {
  const parsed = Date.parse(value);

  if (Number.isNaN(parsed)) {
    return "Unknown";
  }

  return format(new Date(parsed), "MMM d, HH:mm 'UTC'");
}

export default function NightbreathExperience({ dataset }: NightbreathExperienceProps) {
  const isMounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const [aiRequest, setAiRequest] = useState<ContextualAiRequest | null>(null);

  const { data: liveEventsPayload } = useSWR<EventResponse>("/api/eonet", fetcher, {
    fallbackData: {
      events: dataset.globalEvents,
      fetchedAt: dataset.generatedAt,
    },
    refreshInterval: 1000 * 60 * 5,
    revalidateOnFocus: false,
  });

  const liveEvents = liveEventsPayload?.events ?? dataset.globalEvents;

  const trendData = dataset.yearlySeries.map((point) => ({
    year: point.year,
    summerNight: point.summerNightMinC,
    summerDay: point.summerDayMaxC,
    annualNight: point.annualNightMinC,
  }));

  const thresholdData = dataset.yearlySeries.map((point) => ({
    year: point.year,
    over20: point.nightsOver20C,
    over25: point.nightsOver25C,
    over30: point.nightsOver30C,
  }));

  const topHeatBurden = dataset.neighborhoodInsights.slice(0, 4);
  const latestEvents = liveEvents.slice(0, 12);
  const tickerEvents = useMemo(() => [...latestEvents, ...latestEvents], [latestEvents]);
  const worstNightMin =
    dataset.heatwaveNightSummaries.length > 0
      ? Math.max(...dataset.heatwaveNightSummaries.map((point) => point.minTemperatureC))
      : null;

  const hottestNeighborhood = dataset.neighborhoodInsights[0];
  const coolestNeighborhood = dataset.neighborhoodInsights[dataset.neighborhoodInsights.length - 1];
  const signalsAiContext = useMemo(
    () => ({
      metrics: dataset.metrics,
      latestYear: dataset.metrics.latestYear,
      topHeatBurden: topHeatBurden.map((neighborhood) => ({
        name: neighborhood.name,
        vulnerabilityScore: neighborhood.vulnerabilityScore,
        modeledExposureNightC: neighborhood.modeledExposureNightC,
        warmingSince2000C: neighborhood.warmingSince2000C,
        justiceNote: neighborhood.justiceNote,
      })),
      trendTail: trendData.slice(-6),
      latestEvents: latestEvents.slice(0, 6).map((event) => ({
        title: event.title,
        category: event.category,
        occurredAt: event.occurredAt,
      })),
      heatwaveNightsTail: dataset.heatwaveNightSummaries.slice(-6),
    }),
    [dataset.heatwaveNightSummaries, dataset.metrics, latestEvents, topHeatBurden, trendData],
  );

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#04050a] text-[#f2f5ff]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(255,124,72,0.24),transparent_44%),radial-gradient(ellipse_at_80%_0%,rgba(87,176,255,0.17),transparent_48%),linear-gradient(to_bottom,#060912_0%,#04050a_38%,#050810_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[linear-gradient(to_bottom,rgba(255,163,96,0.22),rgba(0,0,0,0))]" />

      <main className="relative z-10 mx-auto flex w-full max-w-[1320px] flex-col gap-14 px-6 pb-20 pt-8 md:px-10 lg:px-14">
        <motion.section
          className="rounded-3xl border border-white/15 bg-[linear-gradient(135deg,rgba(8,10,16,0.93),rgba(5,7,12,0.82))] px-6 py-8 shadow-[0_30px_120px_rgba(0,0,0,0.55)] md:px-10 md:py-10"
          initial="hidden"
          animate="show"
          variants={sectionVariant(0)}
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#ffc18e]/45 bg-[#ff94580f] px-3 py-1 text-[11px] uppercase tracking-[0.18em] text-[#ffc18e]">
            CCM 2026 Hackathon Submission
            <ArrowUpRight size={14} />
          </div>

          <h1 className="font-display text-[clamp(2.4rem,8vw,6rem)] leading-[0.9] tracking-[0.02em] text-[#fff5ec]">
            NightBreath
          </h1>
          <p className="mt-4 max-w-3xl text-balance text-lg leading-relaxed text-[#d9e4ff] md:text-xl">
            The heat does not leave when the sun does. In Toronto, minimum nighttime temperatures are rising faster
            than daytime highs. The body loses recovery windows, and mortality concentrates where cooling access has
            always been unequal.
          </p>
          <p className="mt-3 text-xs uppercase tracking-[0.14em] text-cyan-100/85">
            Double-click any major chart or map block for a contextual AI interpretation drawer.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-[#ff9b5f3d] bg-[#ff8e5c14] p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[#ffbe95]">Night Warming</p>
              <p className="mt-2 text-3xl font-semibold text-[#fff3e8]">
                {formatSigned(dataset.metrics.nightTrendPerDecadeC, "C/decade")}
              </p>
            </div>
            <div className="rounded-2xl border border-[#6ab8ff3d] bg-[#4fa5ff14] p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[#96cbff]">Day Warming</p>
              <p className="mt-2 text-3xl font-semibold text-[#e9f4ff]">
                {formatSigned(dataset.metrics.dayTrendPerDecadeC, "C/decade")}
              </p>
            </div>
            <div className="rounded-2xl border border-[#f0df7b40] bg-[#e6cd4f14] p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[#f1e18b]">Night Acceleration</p>
              <p className="mt-2 text-3xl font-semibold text-[#fff8cc]">{dataset.metrics.trendRatio.toFixed(2)}x</p>
            </div>
            <div className="rounded-2xl border border-[#ff6d7d3d] bg-[#f74f6e1a] p-4">
              <p className="text-xs uppercase tracking-[0.14em] text-[#ffafba]">
                {dataset.metrics.latestYear} Nights above 25C
              </p>
              <p className="mt-2 text-3xl font-semibold text-[#ffeef1]">{dataset.metrics.nightsAbove25CLastYear}</p>
            </div>
          </div>
        </motion.section>

        <section className="grid items-start gap-6">
          <article className="min-w-0 rounded-3xl border border-white/12 bg-[#080c15d9] p-6">
            <h2 className="font-display text-3xl text-[#fff1e5]">Global Climate Events Right Now</h2>
            <p className="mt-2 text-sm text-[#d2ddfa]">
              NASA EONET open events streamed every five minutes while this page is open.
            </p>
            <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#060910]">
              <div className="ticker-track">
                <div className="ticker-content">
                  {tickerEvents.map((event, index) => (
                    <a
                      key={`${event.id}-${index}`}
                      href={event.link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/6 px-3 py-1.5 text-xs text-[#e8f1ff] transition hover:border-[#ffc697] hover:text-[#fff4e8]"
                    >
                      <span className="rounded-full bg-[#ff9659]/25 px-2 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#ffcb9f]">
                        {event.category}
                      </span>
                      <span>{event.title}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {latestEvents.slice(0, 6).map((event) => (
                <div
                  key={`${event.id}-row`}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 break-words text-[#ebf2ff]">{event.title}</span>
                  <span className="text-xs text-[#c6d5f7]">{formatEventUtc(event.occurredAt)}</span>
                </div>
              ))}
            </div>
          </article>

          <article className="min-w-0 rounded-3xl border border-white/12 bg-[#090d18d9] p-6">
            <h2 className="font-display text-3xl text-[#fff1e5]">Cooling Justice Roadmap</h2>
            <p className="mt-2 text-sm text-[#d2ddfa]">
              A staged intervention stack from mutual aid this week to infrastructure shifts over years.
            </p>

            <div className="mt-5 space-y-3">
              {dataset.interventions.map((item) => (
                <div key={item.title} className="rounded-xl border border-white/12 bg-white/5 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs uppercase tracking-[0.14em] text-[#95cbff]">{item.horizon}</p>
                    <p className="text-xs uppercase tracking-[0.14em] text-[#f4dc87]">Cost {item.costBand}</p>
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-[#fff4eb]">{item.title}</h3>
                  <p className="mt-1 text-sm text-[#d4def8]">{item.impact}</p>
                  <p className="mt-2 text-xs text-[#ffc79f]">Equity lens: {item.equityLens}</p>
                </div>
              ))}
            </div>
          </article>
        </section>

        <motion.section
          className="grid gap-6 lg:grid-cols-[1.6fr_1fr]"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          variants={sectionVariant(1)}
          onDoubleClick={() => {
            setAiRequest({
              mode: "signals",
              title: "Trend Acceleration Interpreter",
              subtitle: "Explains what night-vs-day trend divergence means for upcoming risk and operations.",
              context: {
                ...signalsAiContext,
                widgetType: "trend-acceleration",
                trendData,
                bodyBurden: {
                  latestYear: dataset.metrics.latestYear,
                  longestDangerousStreakLastYear: dataset.metrics.longestDangerousStreakLastYear,
                  medianWetBulbSummerC: dataset.metrics.medianWetBulbSummerC,
                  privilegedVsVulnerableGapC: dataset.metrics.privilegedVsVulnerableGapC,
                },
              },
              defaultQuestion:
                "Interpret this trend section and explain the immediate and seasonal implications for heat-health planning.",
              suggestions: [
                "What does the night/day divergence imply over the next 12 months?",
                "Which vulnerable groups should be prioritized first?",
                "Summarize this section in a decision-ready briefing.",
                "What uncertainty should we communicate with these trends?",
              ],
            });
          }}
        >
          <article className="rounded-3xl border border-white/12 bg-[#080b15d9] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.45)]">
            <h2 className="font-display text-3xl text-[#fff2e5]">Nights Rise Faster Than Days</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#cfdaf6]">
              Open-Meteo daily records (2000-2024) show summer nighttime minima climbing at a steeper rate than summer
              daytime maxima. This shrinks physiological recovery time and increases compounding heat risk across
              consecutive nights.
            </p>

            <div className="mt-6 h-[360px] w-full">
              {isMounted ? (
                <ResponsiveContainer>
                  <LineChart data={trendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(193,208,255,0.16)" />
                    <XAxis dataKey="year" stroke="rgba(232,240,255,0.62)" tick={{ fontSize: 12 }} />
                    <YAxis
                      stroke="rgba(232,240,255,0.62)"
                      tick={{ fontSize: 12 }}
                      unit="C"
                      width={58}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(10, 14, 24, 0.95)",
                        border: "1px solid rgba(255,255,255,0.15)",
                        borderRadius: "10px",
                        color: "#eef4ff",
                      }}
                    />
                    <Legend wrapperStyle={{ color: "#d8e5ff", fontSize: "12px" }} />
                    <Line
                      type="monotone"
                      dataKey="summerNight"
                      name="Summer Night Min"
                      stroke="#ff9d67"
                      strokeWidth={3}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="summerDay"
                      name="Summer Day Max"
                      stroke="#6ab8ff"
                      strokeWidth={2.5}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="annualNight"
                      name="Annual Night Min"
                      stroke="#92f5dd"
                      strokeWidth={1.8}
                      dot={false}
                      strokeDasharray="6 4"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full animate-pulse rounded-xl bg-white/5" />
              )}
            </div>
          </article>

          <aside className="space-y-5 rounded-3xl border border-white/12 bg-[#090d18cc] p-6 shadow-[0_18px_65px_rgba(0,0,0,0.4)]">
            <h3 className="font-display text-2xl text-[#fcefe3]">Body Burden Signals</h3>
            <div className="space-y-4">
              <div className="rounded-xl border border-[#ffffff17] bg-[#ffffff08] p-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#96cbff]">
                  <MoonStar size={15} />
                  Longest 25C Streak ({dataset.metrics.latestYear})
                </div>
                <p className="mt-2 text-3xl font-semibold text-[#ecf4ff]">
                  {dataset.metrics.longestDangerousStreakLastYear} nights
                </p>
              </div>
              <div className="rounded-xl border border-[#ffffff17] bg-[#ffffff08] p-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#f4df8a]">
                  <Waves size={15} />
                  Median Wet-Bulb (JJA)
                </div>
                <p className="mt-2 text-3xl font-semibold text-[#fff9d8]">{dataset.metrics.medianWetBulbSummerC}C</p>
              </div>
              <div className="rounded-xl border border-[#ffffff17] bg-[#ffffff08] p-4">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#ffb7bf]">
                  <AlertTriangle size={15} />
                  Equity Gap in Night Exposure
                </div>
                <p className="mt-2 text-3xl font-semibold text-[#ffecef]">
                  +{dataset.metrics.privilegedVsVulnerableGapC.toFixed(2)}C
                </p>
                <p className="mt-1 text-xs text-[#ffccd1]">Vulnerable minus privileged neighborhoods.</p>
              </div>
            </div>
          </aside>
        </motion.section>

        <motion.section
          className="grid gap-6 xl:grid-cols-[1.35fr_1fr]"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          variants={sectionVariant(2)}
          onDoubleClick={() => {
            setAiRequest({
              mode: "signals",
              title: "Threshold Nights Interpreter",
              subtitle: "Turns threshold-night and heatwave pulse charts into concrete adaptation priorities.",
              context: {
                ...signalsAiContext,
                widgetType: "threshold-and-heatwave",
                thresholdData,
                heatwaveNightSummaries: dataset.heatwaveNightSummaries,
              },
              defaultQuestion:
                "Interpret these threshold and heatwave charts and recommend immediate and medium-term actions.",
              suggestions: [
                "What does this imply for overnight shelter and outreach operations?",
                "How should we communicate threshold-night risk to the public?",
                "What are the top operational triggers from this section?",
                "Summarize this section for non-technical decision-makers.",
              ],
            });
          }}
        >
          <article className="rounded-3xl border border-white/12 bg-[#070a13d9] p-6">
            <h2 className="font-display text-3xl text-[#fff2e7]">Threshold Nights Per Year</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#d1dcf7]">
              Annual counts of nights staying above 20C, 25C, and 30C. These are not just warm nights. They are
              interrupted recovery windows where cardiovascular and renal strain accumulates.
            </p>

            <div className="mt-6 h-[340px] w-full">
              {isMounted ? (
                <ResponsiveContainer>
                  <BarChart data={thresholdData} margin={{ top: 0, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(193,208,255,0.16)" />
                    <XAxis
                      dataKey="year"
                      stroke="rgba(232,240,255,0.62)"
                      tick={{ fontSize: 11 }}
                      interval={2}
                    />
                    <YAxis stroke="rgba(232,240,255,0.62)" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(10, 14, 24, 0.95)",
                        border: "1px solid rgba(255,255,255,0.15)",
                        borderRadius: "10px",
                        color: "#eef4ff",
                      }}
                    />
                    <Legend wrapperStyle={{ color: "#d8e5ff", fontSize: "12px" }} />
                    <Bar
                      dataKey="over20"
                      name="Nights >= 20C"
                      stackId="hot"
                      fill="#6ab8ff"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="over25"
                      name="Nights >= 25C"
                      stackId="hot"
                      fill="#ffad5a"
                      radius={[3, 3, 0, 0]}
                    />
                    <Bar
                      dataKey="over30"
                      name="Nights >= 30C"
                      stackId="hot"
                      fill="#ff5d3f"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full animate-pulse rounded-xl bg-white/5" />
              )}
            </div>
          </article>

          <article className="rounded-3xl border border-white/12 bg-[#090d18d9] p-6">
            <h3 className="font-display text-2xl text-[#fff2e7]">Heatwave Night Pulse</h3>
            <p className="mt-2 text-sm text-[#d3def8]">
              Hourly Open-Meteo reconstruction for the June 2024 heat period, condensed to nighttime windows.
            </p>

            <div className="mt-5 h-[280px] w-full">
              {isMounted ? (
                <ResponsiveContainer>
                  <AreaChart data={dataset.heatwaveNightSummaries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(193,208,255,0.12)" />
                    <XAxis
                      dataKey="night"
                      stroke="rgba(232,240,255,0.62)"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(value: string) => value.slice(5)}
                    />
                    <YAxis stroke="rgba(232,240,255,0.62)" tick={{ fontSize: 12 }} unit="C" />
                    <Tooltip
                      labelFormatter={(value) => `Night ${String(value)}`}
                      formatter={(value, name) => [`${Number(value).toFixed(1)}C`, String(name)]}
                      contentStyle={{
                        background: "rgba(10, 14, 24, 0.95)",
                        border: "1px solid rgba(255,255,255,0.15)",
                        borderRadius: "10px",
                        color: "#eef4ff",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="minTemperatureC"
                      name="Night Min"
                      stroke="#ff9f66"
                      fill="rgba(255, 159, 102, 0.36)"
                      strokeWidth={2.5}
                    />
                    <Area
                      type="monotone"
                      dataKey="avgTemperatureC"
                      name="Night Avg"
                      stroke="#8ae7ff"
                      fill="rgba(138, 231, 255, 0.2)"
                      strokeWidth={1.8}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full w-full animate-pulse rounded-xl bg-white/5" />
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-[#ff8f5b40] bg-[#ff8f5b17] p-3">
                <p className="text-xs uppercase tracking-[0.12em] text-[#ffc4a5]">Worst Night</p>
                <p className="mt-1 text-xl font-semibold text-[#fff1e8]">
                  {worstNightMin === null ? "n/a" : `${worstNightMin.toFixed(1)}C`}
                </p>
              </div>
              <div className="rounded-xl border border-[#8bdeff45] bg-[#7cd4f915] p-3">
                <p className="text-xs uppercase tracking-[0.12em] text-[#b4eaff]">Unsafe Nights</p>
                <p className="mt-1 text-xl font-semibold text-[#ecf9ff]">
                  {dataset.heatwaveNightSummaries.filter((d) => d.unsafeNight).length}
                </p>
              </div>
            </div>
          </article>
        </motion.section>

        <motion.section
          className="space-y-5"
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.25 }}
          variants={sectionVariant(3)}
          onDoubleClick={() => {
            setAiRequest({
              mode: "map",
              title: "Neighborhood Map Interpreter",
              subtitle:
                "Reads the neighborhood burden map and hazard context to explain what is happening and what to do next.",
              context: {
                ...signalsAiContext,
                widgetType: "night-signals-neighborhood-map",
                topHeatBurden,
                latestEvents: latestEvents.slice(0, 10),
              },
              defaultQuestion:
                "Explain what this map and hotspot section is showing and recommend top actions for tonight and this season.",
              suggestions: [
                "Which neighborhoods appear most at risk and why?",
                "What immediate map-informed actions should teams take?",
                "How should this map be explained to community partners?",
                "What uncertainty caveats should accompany this interpretation?",
              ],
              visualContextTargetId: "signals-neighborhood-map",
              visualContextLabel: "Night Signals neighborhood map",
            });
          }}
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl text-[#fff2e7]">Neighborhood Night Justice Map</h2>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#d0dcf9]">
                Toggle live NASA GIBS layers and compare modeled neighborhood vulnerability from canopy deficits,
                impervious cover, AC access, and historical redlining pressure. Hotspots represent where night fails
                first.
              </p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-xs text-[#dbe7ff]">
              <p>Highest burden: {hottestNeighborhood?.name}</p>
              <p>Lowest burden: {coolestNeighborhood?.name}</p>
            </div>
          </div>

          <div id="signals-neighborhood-map">
            <NightMap
              neighborhoods={dataset.neighborhoodInsights}
              layers={dataset.gibsLayers}
              defaultDate={dataset.defaultGibsDate}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {topHeatBurden.map((neighborhood) => (
              <div
                key={neighborhood.id}
                className="rounded-2xl border border-[#ff9f6c3d] bg-[#ff8f5e13] p-4"
              >
                <p className="text-xs uppercase tracking-[0.13em] text-[#ffb995]">{neighborhood.name}</p>
                <p className="mt-2 text-3xl font-semibold text-[#fff2e7]">{neighborhood.vulnerabilityScore}</p>
                <p className="mt-1 text-sm text-[#ffd5bd]">Vulnerability score</p>
                <div className="mt-3 h-1.5 rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#ff9556]"
                    style={{ width: `${Math.min(100, neighborhood.vulnerabilityScore)}%` }}
                  />
                </div>
                <p className="mt-3 text-xs text-[#ffceb1]">{neighborhood.justiceNote}</p>
              </div>
            ))}
          </div>
        </motion.section>

        <ContextualAiDrawer request={aiRequest} onClose={() => setAiRequest(null)} />
      </main>
    </div>
  );
}
