import { NextRequest, NextResponse } from "next/server";

import { globalTop10Methodology, globalTop10VulnerableLocations } from "@/lib/data/global-top10";

export const dynamic = "force-dynamic";

const parsedTimeoutMs = Number.parseInt(process.env.PULSE_UPSTREAM_TIMEOUT_MS ?? "", 10);
const REQUEST_TIMEOUT_MS = Number.isFinite(parsedTimeoutMs) && parsedTimeoutMs > 0 ? parsedTimeoutMs : 10000;
const parsedRetries = Number.parseInt(process.env.PULSE_UPSTREAM_RETRIES ?? "", 10);
const REQUEST_RETRIES = Number.isFinite(parsedRetries) && parsedRetries >= 0 ? parsedRetries : 1;

type RiskBand = "Low" | "Elevated" | "High" | "Critical";

interface OpenMeteoWeatherEntry {
  location_id?: number;
  timezone?: string;
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    is_day?: number;
  };
}

interface OpenMeteoAirEntry {
  location_id?: number;
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    ozone?: number;
    nitrogen_dioxide?: number;
  };
}

interface LocationLiveMetrics {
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
  provider: "open-meteo";
}

function toArray<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function asNumber(value: number | undefined, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

async function fetchWithTimeout(url: string): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= REQUEST_RETRIES; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "User-Agent": "NightBreath/1.0",
        },
      });

      if (response.ok || attempt >= REQUEST_RETRIES) {
        return response;
      }

      if (response.status >= 500) {
        continue;
      }

      return response;
    } catch (error) {
      lastError = error;

      if (attempt >= REQUEST_RETRIES) {
        throw error;
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Upstream request failed");
}

function buildLocationMap<T extends { location_id?: number }>(entries: T[]): Map<number, T> {
  const map = new Map<number, T>();

  entries.forEach((entry, index) => {
    map.set(index, entry);

    if (typeof entry.location_id === "number") {
      map.set(entry.location_id, entry);
    }
  });

  return map;
}

function hasUsableWeather(metrics: LocationLiveMetrics): boolean {
  return (
    metrics.localObservationTime !== null &&
    Number.isFinite(metrics.temperatureC) &&
    Number.isFinite(metrics.apparentTemperatureC)
  );
}

function hasUsableAir(metrics: LocationLiveMetrics): boolean {
  return metrics.usAqi > 0 || metrics.pm25 > 0 || metrics.pm10 > 0;
}

function computeThermalStress(
  apparentTemperature: number,
  humidity: number,
  usAqi: number,
  isDay: number,
  windKmh: number,
): number {
  const heatLoad = clamp((apparentTemperature - 5) * 3.6, 0, 65);
  const humidityPenalty = clamp((humidity - 35) * 0.35, 0, 18);
  const aqiPenalty = clamp((usAqi - 20) * 0.28, 0, 22);
  const nightPenalty = isDay === 0 ? 6 : 1.5;
  const windRelief = clamp((windKmh - 5) * 0.22, 0, 10);

  return Number(clamp(heatLoad + humidityPenalty + aqiPenalty + nightPenalty - windRelief, 0, 100).toFixed(1));
}

function toRiskBand(score: number): RiskBand {
  if (score < 30) {
    return "Low";
  }

  if (score < 50) {
    return "Elevated";
  }

  if (score < 70) {
    return "High";
  }

  return "Critical";
}

function buildActionMessage(riskBand: RiskBand, isDay: number): string {
  if (riskBand === "Critical") {
    return isDay === 0
      ? "Activate overnight check-ins, cooling shelters, and vulnerable resident outreach immediately."
      : "Prepare sunset interventions now: hydration checks, cooling spaces, and evening outreach.";
  }

  if (riskBand === "High") {
    return isDay === 0
      ? "Prioritize cool-sleep guidance and high-risk household support through the night."
      : "Deploy heat-health messages now and stage nighttime support before peak overnight exposure.";
  }

  if (riskBand === "Elevated") {
    return "Monitor conditions and prioritize low-cost community cooling and communication measures.";
  }

  return "Maintain readiness and continue long-term equity-first cooling investments.";
}

export async function GET(request: NextRequest) {
  const latitudes = globalTop10VulnerableLocations.map((location) => location.latitude).join(",");
  const longitudes = globalTop10VulnerableLocations.map((location) => location.longitude).join(",");
  const forceRefresh = request.nextUrl.searchParams.get("fresh") === "1";

  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitudes}&longitude=${longitudes}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,is_day&timezone=auto`;
  const airUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitudes}&longitude=${longitudes}&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&timezone=auto`;

  let weatherResponse: Response;
  let airResponse: Response;

  try {
    [weatherResponse, airResponse] = await Promise.all([
      fetchWithTimeout(weatherUrl),
      fetchWithTimeout(airUrl),
    ]);
  } catch (error) {
    return NextResponse.json(
      {
        message: "Open-Meteo upstream request failed.",
        detail: error instanceof Error ? error.message : "Unknown upstream error",
      },
      {
        status: 502,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  if (!weatherResponse.ok || !airResponse.ok) {
    return NextResponse.json(
      {
        message: "Open-Meteo upstream responded with an error status.",
        statuses: {
          weather: weatherResponse.status,
          air: airResponse.status,
        },
      },
      {
        status: 502,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  let weatherRaw: OpenMeteoWeatherEntry | OpenMeteoWeatherEntry[];
  let airRaw: OpenMeteoAirEntry | OpenMeteoAirEntry[];

  try {
    [weatherRaw, airRaw] = await Promise.all([
      weatherResponse.json() as Promise<OpenMeteoWeatherEntry | OpenMeteoWeatherEntry[]>,
      airResponse.json() as Promise<OpenMeteoAirEntry | OpenMeteoAirEntry[]>,
    ]);
  } catch {
    return NextResponse.json(
      {
        message: "Open-Meteo returned an unreadable payload.",
      },
      {
        status: 502,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }

  const weatherEntries = toArray(weatherRaw);
  const airEntries = toArray(airRaw);

  const weatherByLocation = buildLocationMap(weatherEntries);
  const airByLocation = buildLocationMap(airEntries);

  const locationMetrics: LocationLiveMetrics[] = globalTop10VulnerableLocations.map((_, index) => {
    const weather = weatherByLocation.get(index);
    const air = airByLocation.get(index);

    const temperatureC = asNumber(weather?.current?.temperature_2m);

    return {
      timezone: weather?.timezone ?? "Unknown",
      localObservationTime: weather?.current?.time ?? null,
      isDay: asNumber(weather?.current?.is_day, 1),
      temperatureC,
      apparentTemperatureC: asNumber(weather?.current?.apparent_temperature, temperatureC),
      humidityPct: asNumber(weather?.current?.relative_humidity_2m),
      windKmh: asNumber(weather?.current?.wind_speed_10m),
      usAqi: asNumber(air?.current?.us_aqi),
      pm25: asNumber(air?.current?.pm2_5),
      pm10: asNumber(air?.current?.pm10),
      ozone: asNumber(air?.current?.ozone),
      no2: asNumber(air?.current?.nitrogen_dioxide),
      provider: "open-meteo",
    };
  });

  const unresolvedLocationCount = locationMetrics.filter(
    (location) => !hasUsableWeather(location) || !hasUsableAir(location),
  ).length;

  const locations = globalTop10VulnerableLocations
    .map((location, index) => {
      const metrics = locationMetrics[index];
      const thermalStress = computeThermalStress(
        metrics.apparentTemperatureC,
        metrics.humidityPct,
        metrics.usAqi,
        metrics.isDay,
        metrics.windKmh,
      );
      const riskBand = toRiskBand(thermalStress);

      return {
        ...location,
        ...metrics,
        thermalStress,
        riskBand,
        actionMessage: buildActionMessage(riskBand, metrics.isDay),
      };
    })
    .sort((left, right) => right.thermalStress - left.thermalStress);

  const averageThermalStress = Number(
    (locations.reduce((total, location) => total + location.thermalStress, 0) / locations.length).toFixed(1),
  );
  const criticalCount = locations.filter((location) => location.riskBand === "Critical").length;

  return NextResponse.json(
    {
      generatedAt: new Date().toISOString(),
      sources: {
        vulnerabilityRank: globalTop10Methodology,
        weatherApi: {
          label: "Open-Meteo Forecast API",
          url: "https://open-meteo.com/en/docs",
          note: "Free non-commercial use with stated daily limits.",
        },
        airApi: {
          label: "Open-Meteo Air Quality API",
          url: "https://open-meteo.com/en/docs/air-quality-api",
          note: "CAMS-based AQI and pollutant estimates.",
        },
      },
      summary: {
        averageThermalStress,
        highestStressLocation: locations[0]?.country ?? null,
        highestVulnerabilityLocation: globalTop10VulnerableLocations[0]?.country ?? null,
        criticalCount,
        unresolvedLocationCount,
      },
      locations,
      errors: {
        weather: null,
        air: null,
        dataCompleteness:
          unresolvedLocationCount > 0
            ? `${unresolvedLocationCount} locations had partial weather or air fields.`
            : null,
        freshness: forceRefresh ? "Forced refresh requested via ?fresh=1" : null,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
