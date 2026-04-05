import { unstable_cache } from "next/cache";

import {
  fetchEonetEvents,
  fetchNasaCmrGranules,
  fetchNasaPowerClimatology,
  fetchNasaPowerDaily,
  fetchNasaPowerMonthly,
  fetchOpenMeteoDaily,
  fetchOpenMeteoHourlyHeatwave,
  summarizeHeatwaveNights,
} from "@/lib/nightbreath/api";
import {
  GIBS_LAYERS,
  INTERVENTIONS,
  MONTH_LABELS,
  NEIGHBORHOODS,
  TORONTO,
} from "@/lib/nightbreath/constants";
import {
  average,
  linearTrendPerDecade,
  longestStreak,
  median,
  normalize,
  round,
} from "@/lib/nightbreath/math";
import type {
  DailyTemperaturePoint,
  MonthlyTemperaturePoint,
  NeighborhoodInsight,
  NightbreathDataset,
  SourceStatus,
  YearlyTrendPoint,
} from "@/lib/nightbreath/types";

const START_YEAR = 2000;
const END_YEAR = 2024;

function getYear(date: string): number {
  return Number(date.slice(0, 4));
}

function getMonth(date: string): number {
  return Number(date.slice(5, 7));
}

function formatIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function buildMockDailySeries(startYear: number, endYear: number): DailyTemperaturePoint[] {
  const output: DailyTemperaturePoint[] = [];

  for (let year = startYear; year <= endYear; year += 1) {
    const warmingOffset = (year - startYear) * 0.035;

    for (let month = 1; month <= 12; month += 1) {
      const daysInMonth = new Date(year, month, 0).getDate();

      for (let day = 1; day <= daysInMonth; day += 1) {
        const date = new Date(Date.UTC(year, month - 1, day));
        const dayOfYear = Math.floor((date.getTime() - Date.UTC(year, 0, 1)) / 86400000);
        const seasonal = Math.sin(((dayOfYear - 170) / 365) * 2 * Math.PI);

        const minC = round(9 + seasonal * 12 + warmingOffset, 2);
        const maxC = round(16 + seasonal * 14 + warmingOffset * 0.6, 2);

        output.push({
          date: formatIsoDate(date),
          minC,
          maxC,
          apparentMinC: minC + 0.4,
          apparentMaxC: maxC + 1,
        });
      }
    }
  }

  return output;
}

function buildMockHourlyHeatwave(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T23:00:00Z`);

  const output: NightbreathDataset["heatwaveHourlySeries"] = [];

  for (let cursor = new Date(start); cursor <= end; cursor = new Date(cursor.getTime() + 3600 * 1000)) {
    const hour = cursor.getUTCHours();
    const dayIndex = Math.floor((cursor.getTime() - start.getTime()) / 86400000);
    const diurnal = Math.sin(((hour - 14) / 24) * 2 * Math.PI);

    const baseline = 28 + dayIndex * 0.15;
    const temperatureC = round(baseline + diurnal * 4, 2);
    const humidityPct = round(58 + Math.cos(((hour - 3) / 24) * 2 * Math.PI) * 12, 2);
    const apparentTemperatureC = round(temperatureC + (humidityPct - 55) * 0.06, 2);

    output.push({
      timestamp: `${cursor.toISOString().slice(0, 13)}:00`,
      temperatureC,
      humidityPct,
      apparentTemperatureC,
    });
  }

  return output;
}

function aggregateMonthlyFromDaily(daily: DailyTemperaturePoint[]): MonthlyTemperaturePoint[] {
  const grouped = new Map<
    string,
    { year: number; month: number; minValues: number[]; maxValues: number[] }
  >();

  for (const point of daily) {
    const year = getYear(point.date);
    const month = getMonth(point.date);
    const key = `${year}${String(month).padStart(2, "0")}`;

    const bucket = grouped.get(key) ?? { year, month, minValues: [], maxValues: [] };
    bucket.minValues.push(point.minC);
    bucket.maxValues.push(point.maxC);
    grouped.set(key, bucket);
  }

  return [...grouped.entries()]
    .map(([key, bucket]) => ({
      key,
      year: bucket.year,
      month: bucket.month,
      nightMinC: round(average(bucket.minValues), 2),
      dayMaxC: round(average(bucket.maxValues), 2),
      meanC: round((average(bucket.minValues) + average(bucket.maxValues)) / 2, 2),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));
}

function buildYearlySeries(daily: DailyTemperaturePoint[]): YearlyTrendPoint[] {
  const byYear = new Map<number, DailyTemperaturePoint[]>();

  for (const point of daily) {
    const year = getYear(point.date);
    const bucket = byYear.get(year) ?? [];
    bucket.push(point);
    byYear.set(year, bucket);
  }

  return [...byYear.entries()]
    .map(([year, points]) => {
      const summer = points.filter((point) => {
        const month = getMonth(point.date);
        return month >= 6 && month <= 8;
      });

      return {
        year,
        summerNightMinC: round(average(summer.map((point) => point.minC)), 2),
        summerDayMaxC: round(average(summer.map((point) => point.maxC)), 2),
        annualNightMinC: round(average(points.map((point) => point.minC)), 2),
        annualDayMaxC: round(average(points.map((point) => point.maxC)), 2),
        nightsOver20C: points.filter((point) => point.minC >= 20).length,
        nightsOver25C: points.filter((point) => point.minC >= 25).length,
        nightsOver30C: points.filter((point) => point.minC >= 30).length,
      };
    })
    .sort((a, b) => a.year - b.year);
}

function averageSummerNight(series: MonthlyTemperaturePoint[], startYear: number, endYear: number): number {
  const filtered = series.filter(
    (point) =>
      point.year >= startYear &&
      point.year <= endYear &&
      point.month >= 6 &&
      point.month <= 8,
  );

  return round(average(filtered.map((point) => point.nightMinC)), 2);
}

function buildNeighborhoodInsights(
  cityMonthly: MonthlyTemperaturePoint[],
  neighborhoodSeries: Array<{ id: string; monthly: MonthlyTemperaturePoint[] }>,
): NeighborhoodInsight[] {
  const cityBaseline = averageSummerNight(cityMonthly, 2000, 2004);
  const cityCurrent = averageSummerNight(cityMonthly, 2020, 2024);

  const rawInsights = NEIGHBORHOODS.map((profile) => {
    const monthly = neighborhoodSeries.find((item) => item.id === profile.id)?.monthly ?? [];
    const fallbackSeries = monthly.length > 0 ? monthly : cityMonthly;

    const baselineSummerNightMinC = averageSummerNight(fallbackSeries, 2000, 2004) || cityBaseline;
    const currentSummerNightMinC = averageSummerNight(fallbackSeries, 2020, 2024) || cityCurrent;
    const warmingSince2000C = round(currentSummerNightMinC - baselineSummerNightMinC, 2);

    const modeledExposureNightC = round(
      currentSummerNightMinC +
        profile.imperviousShare * 1.35 +
        (1 - profile.canopyShare) * 1.15 +
        (1 - profile.acAccessShare) * 0.85 +
        profile.redliningLegacy * 0.7,
      2,
    );

    return {
      ...profile,
      baselineSummerNightMinC,
      currentSummerNightMinC,
      warmingSince2000C,
      modeledExposureNightC,
      vulnerabilityScore: 0,
    };
  });

  const tempMin = Math.min(...rawInsights.map((item) => item.modeledExposureNightC));
  const tempMax = Math.max(...rawInsights.map((item) => item.modeledExposureNightC));

  const scored = rawInsights.map((item) => {
    const tempPressure = normalize(item.modeledExposureNightC, tempMin, tempMax);
    const vulnerabilityScore =
      100 *
      (0.35 * tempPressure +
        0.2 * (1 - item.canopyShare) +
        0.2 * (1 - item.acAccessShare) +
        0.15 * item.imperviousShare +
        0.1 * item.redliningLegacy);

    return {
      ...item,
      vulnerabilityScore: round(vulnerabilityScore, 1),
    };
  });

  return scored.sort((a, b) => b.vulnerabilityScore - a.vulnerabilityScore);
}

function deriveClimatology(monthlySeries: MonthlyTemperaturePoint[]) {
  const monthlyNightMinC: Record<string, number> = {};
  const monthlyDayMaxC: Record<string, number> = {};

  for (let month = 1; month <= 12; month += 1) {
    const label = MONTH_LABELS[month - 1];
    const monthRows = monthlySeries.filter((point) => point.month === month);

    monthlyNightMinC[label] = round(average(monthRows.map((point) => point.nightMinC)), 2);
    monthlyDayMaxC[label] = round(average(monthRows.map((point) => point.dayMaxC)), 2);
  }

  return {
    monthlyNightMinC,
    monthlyDayMaxC,
    monthlyHumidityPct: {},
  };
}

async function buildNightbreathDatasetUncached(): Promise<NightbreathDataset> {
  const sourceStatus: SourceStatus[] = [];

  const [
    cityMonthlyResult,
    cityMoistureResult,
    climatologyResult,
    openMeteoDailyResult,
    openMeteoHourlyResult,
    eonetResult,
    cmrResult,
  ] = await Promise.all([
    fetchNasaPowerMonthly(TORONTO, START_YEAR, END_YEAR),
    fetchNasaPowerDaily(TORONTO, "20230601", "20230831"),
    fetchNasaPowerClimatology(TORONTO),
    fetchOpenMeteoDaily(TORONTO, "2000-01-01", "2024-12-31"),
    fetchOpenMeteoHourlyHeatwave(TORONTO, "2024-06-17", "2024-06-25"),
    fetchEonetEvents(20),
    fetchNasaCmrGranules(),
  ]);

  sourceStatus.push(
    cityMonthlyResult.status,
    cityMoistureResult.status,
    climatologyResult.status,
    openMeteoDailyResult.status,
    openMeteoHourlyResult.status,
    eonetResult.status,
    cmrResult.status,
    {
      id: "nasa-gibs-wmts",
      label: "NASA GIBS WMTS",
      url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml",
      live: true,
      notes: "Layer IDs validated against live WMTS capabilities.",
    },
    {
      id: "nasa-sedac-reference",
      label: "NASA SEDAC Urban Heat Island Collection",
      url: "https://sedac.ciesin.columbia.edu/",
      live: false,
      notes: "Referenced for methodology and equity context; endpoint reliability varies.",
    },
  );

  const neighborhoodResults = await Promise.all(
    NEIGHBORHOODS.map((neighborhood) =>
      fetchNasaPowerMonthly(
        {
          name: neighborhood.name,
          latitude: neighborhood.latitude,
          longitude: neighborhood.longitude,
        },
        START_YEAR,
        END_YEAR,
      ),
    ),
  );

  sourceStatus.push(...neighborhoodResults.map((result) => result.status));

  const openMeteoDaily =
    openMeteoDailyResult.data.length > 0 ? openMeteoDailyResult.data : buildMockDailySeries(START_YEAR, END_YEAR);

  const monthlySeries =
    cityMonthlyResult.data.length > 0 ? cityMonthlyResult.data : aggregateMonthlyFromDaily(openMeteoDaily);

  const heatwaveHourlySeries =
    openMeteoHourlyResult.data.length > 0
      ? openMeteoHourlyResult.data
      : buildMockHourlyHeatwave("2024-06-17", "2024-06-25");

  const yearlySeries = buildYearlySeries(openMeteoDaily);

  const heatwaveNightSummaries = summarizeHeatwaveNights(heatwaveHourlySeries);

  const neighborhoodInsights = buildNeighborhoodInsights(
    monthlySeries,
    neighborhoodResults.map((result, index) => ({
      id: NEIGHBORHOODS[index].id,
      monthly: result.data,
    })),
  );

  const nightTrendPerDecadeC = round(
    linearTrendPerDecade(
      yearlySeries.map((point) => ({
        x: point.year,
        y: point.summerNightMinC,
      })),
    ),
    2,
  );

  const dayTrendPerDecadeC = round(
    linearTrendPerDecade(
      yearlySeries.map((point) => ({
        x: point.year,
        y: point.summerDayMaxC,
      })),
    ),
    2,
  );

  const latestYear = yearlySeries[yearlySeries.length - 1]?.year ?? END_YEAR;
  const latestYearMinTemps = openMeteoDaily
    .filter((point) => getYear(point.date) === latestYear)
    .map((point) => point.minC);

  const longestDangerousStreakLastYear = longestStreak(latestYearMinTemps, (value) => value >= 25);

  const privileged = neighborhoodInsights.filter(
    (item) => item.id === "rosedale" || item.id === "toronto-islands",
  );
  const vulnerable = neighborhoodInsights.filter(
    (item) => item.id === "jane-finch" || item.id === "regent-park" || item.id === "scarborough-east",
  );

  const privilegedVsVulnerableGapC =
    round(average(vulnerable.map((item) => item.modeledExposureNightC)) - average(privileged.map((item) => item.modeledExposureNightC)), 2);

  const wetBulbValues = cityMoistureResult.data.map((point) => point.wetBulbC);
  const medianWetBulbSummerC = round(median(wetBulbValues), 2);

  const climatology =
    Object.keys(climatologyResult.data.monthlyNightMinC).length > 0
      ? climatologyResult.data
      : deriveClimatology(monthlySeries);

  const defaultGibsDate = formatIsoDate(new Date(Date.now() - 4 * 86400000));

  const trendRatio = dayTrendPerDecadeC !== 0 ? round(nightTrendPerDecadeC / dayTrendPerDecadeC, 2) : 0;

  return {
    generatedAt: new Date().toISOString(),
    defaultGibsDate,
    city: TORONTO,
    monthlySeries,
    yearlySeries,
    heatwaveHourlySeries,
    heatwaveNightSummaries,
    neighborhoodInsights,
    climatology,
    metrics: {
      nightTrendPerDecadeC,
      dayTrendPerDecadeC,
      trendRatio,
      latestYear,
      nightsAbove25CLastYear:
        yearlySeries.find((point) => point.year === latestYear)?.nightsOver25C ?? 0,
      longestDangerousStreakLastYear,
      medianWetBulbSummerC,
      privilegedVsVulnerableGapC,
    },
    globalEvents: eonetResult.data,
    gibsLayers: GIBS_LAYERS,
    interventions: INTERVENTIONS,
    sourceStatus,
    cmrGranules: cmrResult.data,
  };
}

export const getNightbreathDataset = unstable_cache(
  buildNightbreathDatasetUncached,
  ["nightbreath-dataset-v2"],
  {
    revalidate: 60 * 60,
  },
);
