import { z } from "zod";

import type {
  CityPoint,
  DailyMoisturePoint,
  DailyTemperaturePoint,
  GlobalEvent,
  HeatwaveNightSummary,
  HourlyHeatwavePoint,
  MonthlyTemperaturePoint,
  SourceStatus,
} from "@/lib/nightbreath/types";

const POWER_FILL_VALUE = -999;
const REVALIDATE_SECONDS = 60 * 60 * 6;

const nasaPowerSchema = z.object({
  properties: z.object({
    parameter: z.record(z.string(), z.record(z.string(), z.number())),
  }),
});

const openMeteoDailySchema = z.object({
  daily: z.object({
    time: z.array(z.string()),
    temperature_2m_min: z.array(z.number().nullable()),
    temperature_2m_max: z.array(z.number().nullable()),
    apparent_temperature_min: z.array(z.number().nullable()).optional(),
    apparent_temperature_max: z.array(z.number().nullable()).optional(),
  }),
});

const openMeteoHourlySchema = z.object({
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: z.array(z.number().nullable()),
    relative_humidity_2m: z.array(z.number().nullable()),
    apparent_temperature: z.array(z.number().nullable()),
  }),
});

const eonetSchema = z.object({
  events: z.array(
    z.object({
      id: z.union([z.string(), z.number()]),
      title: z.string(),
      link: z.string(),
      categories: z.array(z.object({ title: z.string() })),
      sources: z.array(z.object({ id: z.string() })),
      geometry: z.array(
        z.object({
          date: z.string(),
          coordinates: z.array(z.number()),
          magnitudeValue: z.number().nullable().optional(),
          magnitudeUnit: z.string().nullable().optional(),
        }),
      ),
    }),
  ),
});

const cmrSchema = z.object({
  feed: z.object({
    entry: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        updated: z.string().optional().default(""),
      }),
    ),
  }),
});

export type SourceFetch<T> = {
  data: T;
  status: SourceStatus;
};

async function fetchJsonSafely<T>(
  url: string,
  parser: (raw: unknown) => T,
): Promise<{ data: T | null; error: string | null }> {
  try {
    const response = await fetch(url, {
      cache: "force-cache",
      next: { revalidate: REVALIDATE_SECONDS },
    });

    if (!response.ok) {
      return {
        data: null,
        error: `HTTP ${response.status} from ${url}`,
      };
    }

    const raw = (await response.json()) as unknown;
    return {
      data: parser(raw),
      error: null,
    };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : "Unknown fetch error",
    };
  }
}

export async function fetchNasaPowerMonthly(
  point: CityPoint,
  startYear: number,
  endYear: number,
): Promise<SourceFetch<MonthlyTemperaturePoint[]>> {
  const url =
    "https://power.larc.nasa.gov/api/temporal/monthly/point" +
    `?parameters=T2M_MIN,T2M_MAX,T2M&community=RE&longitude=${point.longitude}&latitude=${point.latitude}&start=${startYear}&end=${endYear}&format=JSON`;

  const result = await fetchJsonSafely(url, (raw) => nasaPowerSchema.parse(raw));

  if (!result.data) {
    return {
      data: [],
      status: {
        id: `nasa-power-monthly-${point.name}`,
        label: `NASA POWER Monthly (${point.name})`,
        url,
        live: false,
        notes: result.error ?? "Unavailable",
      },
    };
  }

  const parameter = result.data.properties.parameter;
  const minSeries = parameter.T2M_MIN ?? {};
  const maxSeries = parameter.T2M_MAX ?? {};
  const meanSeries = parameter.T2M ?? {};

  const monthlySeries: MonthlyTemperaturePoint[] = [];

  for (const [key, value] of Object.entries(minSeries)) {
    if (!/^\d{6}$/.test(key)) {
      continue;
    }

    const month = Number(key.slice(4, 6));
    if (month < 1 || month > 12) {
      continue;
    }

    const year = Number(key.slice(0, 4));
    const max = maxSeries[key];
    const mean = meanSeries[key];

    if (
      value === POWER_FILL_VALUE ||
      max === undefined ||
      mean === undefined ||
      max === POWER_FILL_VALUE ||
      mean === POWER_FILL_VALUE
    ) {
      continue;
    }

    monthlySeries.push({
      year,
      month,
      key,
      nightMinC: value,
      dayMaxC: max,
      meanC: mean,
    });
  }

  monthlySeries.sort((a, b) => a.key.localeCompare(b.key));

  return {
    data: monthlySeries,
    status: {
      id: `nasa-power-monthly-${point.name}`,
      label: `NASA POWER Monthly (${point.name})`,
      url,
      live: true,
      notes: `Loaded ${monthlySeries.length} month records.`,
    },
  };
}

export async function fetchNasaPowerDaily(
  point: CityPoint,
  startDate: string,
  endDate: string,
): Promise<SourceFetch<DailyMoisturePoint[]>> {
  const url =
    "https://power.larc.nasa.gov/api/temporal/daily/point" +
    `?parameters=T2MDEW,T2MWET,RH2M,WS2M,ALLSKY_SFC_SW_DWN&community=RE&longitude=${point.longitude}&latitude=${point.latitude}&start=${startDate}&end=${endDate}&format=JSON`;

  const result = await fetchJsonSafely(url, (raw) => nasaPowerSchema.parse(raw));

  if (!result.data) {
    return {
      data: [],
      status: {
        id: `nasa-power-daily-${point.name}`,
        label: `NASA POWER Daily (${point.name})`,
        url,
        live: false,
        notes: result.error ?? "Unavailable",
      },
    };
  }

  const parameter = result.data.properties.parameter;
  const dew = parameter.T2MDEW ?? {};
  const wet = parameter.T2MWET ?? {};
  const humidity = parameter.RH2M ?? {};
  const wind = parameter.WS2M ?? {};
  const solar = parameter.ALLSKY_SFC_SW_DWN ?? {};

  const series: DailyMoisturePoint[] = [];

  for (const [dateKey, dewValue] of Object.entries(dew)) {
    if (!/^\d{8}$/.test(dateKey)) {
      continue;
    }

    const wetValue = wet[dateKey];
    const humidityValue = humidity[dateKey];
    const windValue = wind[dateKey];
    const solarValue = solar[dateKey];

    if (
      dewValue === POWER_FILL_VALUE ||
      wetValue === undefined ||
      humidityValue === undefined ||
      windValue === undefined ||
      solarValue === undefined ||
      wetValue === POWER_FILL_VALUE ||
      humidityValue === POWER_FILL_VALUE ||
      windValue === POWER_FILL_VALUE ||
      solarValue === POWER_FILL_VALUE
    ) {
      continue;
    }

    const date = `${dateKey.slice(0, 4)}-${dateKey.slice(4, 6)}-${dateKey.slice(6, 8)}`;

    series.push({
      date,
      dewPointC: dewValue,
      wetBulbC: wetValue,
      humidityPct: humidityValue,
      windSpeedMs: windValue,
      solarKwhM2: solarValue,
    });
  }

  series.sort((a, b) => a.date.localeCompare(b.date));

  return {
    data: series,
    status: {
      id: `nasa-power-daily-${point.name}`,
      label: `NASA POWER Daily (${point.name})`,
      url,
      live: true,
      notes: `Loaded ${series.length} daily moisture records.`,
    },
  };
}

export async function fetchNasaPowerClimatology(
  point: CityPoint,
): Promise<
  SourceFetch<{
    monthlyNightMinC: Record<string, number>;
    monthlyDayMaxC: Record<string, number>;
    monthlyHumidityPct: Record<string, number>;
  }>
> {
  const url =
    "https://power.larc.nasa.gov/api/temporal/climatology/point" +
    `?parameters=T2M_MIN,T2M_MAX,T2M,RH2M&community=RE&longitude=${point.longitude}&latitude=${point.latitude}&start=2001&end=2020&format=JSON`;

  const result = await fetchJsonSafely(url, (raw) => nasaPowerSchema.parse(raw));

  const empty = {
    monthlyNightMinC: {},
    monthlyDayMaxC: {},
    monthlyHumidityPct: {},
  };

  if (!result.data) {
    return {
      data: empty,
      status: {
        id: `nasa-power-climatology-${point.name}`,
        label: `NASA POWER Climatology (${point.name})`,
        url,
        live: false,
        notes: result.error ?? "Unavailable",
      },
    };
  }

  const parameter = result.data.properties.parameter;

  return {
    data: {
      monthlyNightMinC: parameter.T2M_MIN ?? {},
      monthlyDayMaxC: parameter.T2M_MAX ?? {},
      monthlyHumidityPct: parameter.RH2M ?? {},
    },
    status: {
      id: `nasa-power-climatology-${point.name}`,
      label: `NASA POWER Climatology (${point.name})`,
      url,
      live: true,
      notes: "Loaded monthly climatology baseline (2001-2020).",
    },
  };
}

export async function fetchOpenMeteoDaily(
  point: CityPoint,
  startDate: string,
  endDate: string,
): Promise<SourceFetch<DailyTemperaturePoint[]>> {
  const url =
    "https://archive-api.open-meteo.com/v1/archive" +
    `?latitude=${point.latitude}&longitude=${point.longitude}&start_date=${startDate}&end_date=${endDate}&daily=temperature_2m_min,temperature_2m_max,apparent_temperature_min,apparent_temperature_max&timezone=America/Toronto`;

  const result = await fetchJsonSafely(url, (raw) => openMeteoDailySchema.parse(raw));

  if (!result.data) {
    return {
      data: [],
      status: {
        id: "open-meteo-daily",
        label: "Open-Meteo Historical Daily",
        url,
        live: false,
        notes: result.error ?? "Unavailable",
      },
    };
  }

  const { time, temperature_2m_min: min, temperature_2m_max: max } = result.data.daily;
  const apparentMin = result.data.daily.apparent_temperature_min;
  const apparentMax = result.data.daily.apparent_temperature_max;

  const series: DailyTemperaturePoint[] = [];

  for (let i = 0; i < time.length; i += 1) {
    const minValue = min[i];
    const maxValue = max[i];

    if (minValue === null || maxValue === null) {
      continue;
    }

    series.push({
      date: time[i],
      minC: minValue,
      maxC: maxValue,
      apparentMinC: apparentMin?.[i] ?? undefined,
      apparentMaxC: apparentMax?.[i] ?? undefined,
    });
  }

  return {
    data: series,
    status: {
      id: "open-meteo-daily",
      label: "Open-Meteo Historical Daily",
      url,
      live: true,
      notes: `Loaded ${series.length} daily records.`,
    },
  };
}

export async function fetchOpenMeteoHourlyHeatwave(
  point: CityPoint,
  startDate: string,
  endDate: string,
): Promise<SourceFetch<HourlyHeatwavePoint[]>> {
  const url =
    "https://archive-api.open-meteo.com/v1/archive" +
    `?latitude=${point.latitude}&longitude=${point.longitude}&start_date=${startDate}&end_date=${endDate}&hourly=temperature_2m,relative_humidity_2m,apparent_temperature&timezone=America/Toronto`;

  const result = await fetchJsonSafely(url, (raw) => openMeteoHourlySchema.parse(raw));

  if (!result.data) {
    return {
      data: [],
      status: {
        id: "open-meteo-hourly",
        label: "Open-Meteo Historical Hourly",
        url,
        live: false,
        notes: result.error ?? "Unavailable",
      },
    };
  }

  const {
    time,
    temperature_2m: temperature,
    relative_humidity_2m: humidity,
    apparent_temperature: apparent,
  } = result.data.hourly;

  const series: HourlyHeatwavePoint[] = [];

  for (let i = 0; i < time.length; i += 1) {
    const temperatureValue = temperature[i];
    const humidityValue = humidity[i];
    const apparentValue = apparent[i];

    if (temperatureValue === null || humidityValue === null || apparentValue === null) {
      continue;
    }

    series.push({
      timestamp: time[i],
      temperatureC: temperatureValue,
      humidityPct: humidityValue,
      apparentTemperatureC: apparentValue,
    });
  }

  return {
    data: series,
    status: {
      id: "open-meteo-hourly",
      label: "Open-Meteo Historical Hourly",
      url,
      live: true,
      notes: `Loaded ${series.length} hourly records.`,
    },
  };
}

export async function fetchEonetEvents(limit = 20): Promise<SourceFetch<GlobalEvent[]>> {
  const url = `https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=${limit}`;
  const result = await fetchJsonSafely(url, (raw) => eonetSchema.parse(raw));

  if (!result.data) {
    return {
      data: [],
      status: {
        id: "nasa-eonet-open-events",
        label: "NASA EONET Open Events",
        url,
        live: false,
        notes: result.error ?? "Unavailable",
      },
    };
  }

  const events: GlobalEvent[] = result.data.events
    .map((event) => {
      const latestGeometry = [...event.geometry].sort((a, b) => b.date.localeCompare(a.date))[0];
      if (!latestGeometry) {
        return null;
      }

      const [longitude, latitude] = latestGeometry.coordinates;
      const magnitudeValue = latestGeometry.magnitudeValue;
      const magnitudeUnit = latestGeometry.magnitudeUnit;

      return {
        id: String(event.id),
        title: event.title,
        category: event.categories[0]?.title ?? "Other",
        occurredAt: latestGeometry.date,
        source: event.sources[0]?.id ?? "NASA",
        link: event.link,
        latitude: typeof latitude === "number" ? latitude : null,
        longitude: typeof longitude === "number" ? longitude : null,
        magnitude:
          typeof magnitudeValue === "number"
            ? `${magnitudeValue.toFixed(1)} ${magnitudeUnit ?? ""}`.trim()
            : null,
      };
    })
    .filter((event): event is GlobalEvent => event !== null)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));

  return {
    data: events,
    status: {
      id: "nasa-eonet-open-events",
      label: "NASA EONET Open Events",
      url,
      live: true,
      notes: `Loaded ${events.length} open events.`,
    },
  };
}

export async function fetchNasaCmrGranules(): Promise<
  SourceFetch<{
    collection: string;
    sample: Array<{ id: string; title: string; updated: string }>;
  }>
> {
  const url =
    "https://cmr.earthdata.nasa.gov/search/granules.json" +
    "?short_name=MOD11A1&version=061&page_size=4&sort_key=-start_date";

  const result = await fetchJsonSafely(url, (raw) => cmrSchema.parse(raw));

  if (!result.data) {
    return {
      data: {
        collection: "MOD11A1 (LST)",
        sample: [],
      },
      status: {
        id: "nasa-cmr-mod11a1",
        label: "NASA CMR Granules (MOD11A1)",
        url,
        live: false,
        notes: result.error ?? "Unavailable",
      },
    };
  }

  const sample = result.data.feed.entry.map((entry) => ({
    id: entry.id,
    title: entry.title,
    updated: entry.updated,
  }));

  return {
    data: {
      collection: "MOD11A1 v061",
      sample,
    },
    status: {
      id: "nasa-cmr-mod11a1",
      label: "NASA CMR Granules (MOD11A1)",
      url,
      live: true,
      notes: `Loaded ${sample.length} granule metadata entries.`,
    },
  };
}

export function buildGibsTileUrl(layerId: string, date: string): string {
  return `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/${layerId}/default/${date}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png`;
}

export function summarizeHeatwaveNights(series: HourlyHeatwavePoint[]): HeatwaveNightSummary[] {
  const grouped = new Map<string, HourlyHeatwavePoint[]>();

  for (const point of series) {
    const [day, time] = point.timestamp.split("T");
    const hour = Number(time.slice(0, 2));
    const isNightHour = hour >= 22 || hour <= 6;
    if (!isNightHour) {
      continue;
    }

    const key = hour <= 6 ? day : day;
    const bucket = grouped.get(key) ?? [];
    bucket.push(point);
    grouped.set(key, bucket);
  }

  return [...grouped.entries()]
    .map(([night, points]) => {
      const temperatures = points.map((point) => point.temperatureC);
      const apparent = points.map((point) => point.apparentTemperatureC);
      const humidity = points.map((point) => point.humidityPct);

      const minTemperatureC = Math.min(...temperatures);
      const avgTemperatureC = temperatures.reduce((sum, value) => sum + value, 0) / temperatures.length;
      const minApparentC = Math.min(...apparent);
      const avgHumidityPct = humidity.reduce((sum, value) => sum + value, 0) / humidity.length;

      return {
        night,
        minTemperatureC,
        avgTemperatureC,
        avgHumidityPct,
        minApparentC,
        unsafeNight: minTemperatureC >= 25 || minApparentC >= 27,
      };
    })
    .sort((a, b) => a.night.localeCompare(b.night));
}
