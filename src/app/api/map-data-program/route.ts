import { NextResponse } from "next/server";

import { mapApiCatalog } from "@/lib/data/map-api-catalog";

export const dynamic = "force-dynamic";

type ProviderRuntimeStatus = "live" | "degraded" | "requires-config" | "offline";
type OverallProgramStatus = "healthy" | "partial" | "degraded";

interface ProviderRuntimeSignal {
  id: string;
  status: ProviderRuntimeStatus;
  checkedAt: string;
  latencyMs: number | null;
  message: string;
  docsUrl: string;
  sample?: Record<string, string | number | boolean | null>;
}

interface RuntimeSummary {
  overallStatus: OverallProgramStatus;
  totalProviders: number;
  liveCount: number;
  degradedCount: number;
  requiresConfigCount: number;
  offlineCount: number;
}

interface RuntimeResponse {
  generatedAt: string;
  summary: RuntimeSummary;
  providers: ProviderRuntimeSignal[];
}

interface OpenMeteoCurrent {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    is_day?: number;
  };
  timezone?: string;
}

interface EcccAlertsResponse {
  features?: Array<{
    properties?: {
      alert_name_en?: string;
      severity?: string;
      certainty?: string;
    };
  }>;
}

interface OpenMeteoAirQualityResponse {
  hourly?: {
    time?: string[];
    european_aqi?: Array<number | null>;
    us_aqi?: Array<number | null>;
    pm2_5?: Array<number | null>;
    ozone?: Array<number | null>;
  };
}

interface TorontoCkanResponse {
  success?: boolean;
  result?: {
    count?: number;
    results?: Array<{
      title?: string;
      metadata_modified?: string;
    }>;
  };
}

type StatCanResponse = Array<{
  status?: string;
  object?: {
    responseStatusCode?: number;
    vectorDataPoint?: Array<{
      refPer?: string;
      value?: number;
    }>;
  };
}>;

interface NasaEonetResponse {
  events?: Array<{
    id?: string;
    title?: string;
    categories?: Array<{
      id?: number | string;
      title?: string;
    }>;
    geometry?: Array<{
      date?: string;
      type?: string;
      coordinates?: unknown;
    }>;
  }>;
}

interface NasaPowerResponse {
  properties?: {
    parameter?: {
      T2M?: Record<string, number>;
      WS10M?: Record<string, number>;
      WD10M?: Record<string, number>;
      RH2M?: Record<string, number>;
    };
  };
}

interface FetchConfig {
  timeoutMs: number;
  retries: number;
}

interface TimedResponse {
  response: Response;
  latencyMs: number;
}

const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_RETRIES = 1;
const DEFAULT_TELEMETRY_TIMEOUT_MS = 2500;
const TORONTO_COORDS = { latitude: 43.6532, longitude: -79.3832 };
const TORONTO_CKAN_API_BASE_DEFAULT =
  "https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action";

function readEnvNumber(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function readEnvBoolean(value: string | undefined, fallback: boolean): boolean {
  if (!value) {
    return fallback;
  }

  const normalized = value.trim().toLowerCase();

  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }

  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }

  return fallback;
}

function getDocsUrl(providerId: string): string {
  return mapApiCatalog.find((provider) => provider.id === providerId)?.docsUrl ?? "";
}

function normalizeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unknown upstream error";
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<TimedResponse> {
  const controller = new AbortController();
  const started = Date.now();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: controller.signal,
    });

    return {
      response,
      latencyMs: Date.now() - started,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchWithRetries(
  url: string,
  init: RequestInit,
  config: FetchConfig,
): Promise<TimedResponse> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= config.retries; attempt += 1) {
    try {
      const result = await fetchWithTimeout(url, init, config.timeoutMs);

      if (result.response.ok || attempt >= config.retries) {
        return result;
      }

      if (result.response.status < 500) {
        return result;
      }
    } catch (error) {
      lastError = error;

      if (attempt >= config.retries) {
        throw error;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Upstream request failed");
}

async function readJsonSafely<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

function firstNumeric(values: Array<number | null> | undefined): number | null {
  if (!values?.length) {
    return null;
  }

  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }

  return null;
}

function latestNumericPoint(
  series: Record<string, number> | undefined,
): { key: string; value: number } | null {
  if (!series) {
    return null;
  }

  const keys = Object.keys(series).sort((a, b) => b.localeCompare(a));

  for (const key of keys) {
    const value = series[key];

    if (typeof value === "number" && Number.isFinite(value)) {
      return { key, value };
    }
  }

  return null;
}

function toIsoFromPowerHour(hourKey: string | null): string | null {
  if (!hourKey || hourKey.length !== 10) {
    return null;
  }

  const year = hourKey.slice(0, 4);
  const month = hourKey.slice(4, 6);
  const day = hourKey.slice(6, 8);
  const hour = hourKey.slice(8, 10);
  const iso = `${year}-${month}-${day}T${hour}:00:00.000Z`;

  return Number.isNaN(Date.parse(iso)) ? null : iso;
}

function buildPowerDateRange(): { start: string; end: string } {
  const utcNow = new Date();
  const startDate = new Date(Date.UTC(
    utcNow.getUTCFullYear(),
    utcNow.getUTCMonth(),
    utcNow.getUTCDate() - 1,
  ));
  const yyyymmdd = `${startDate.getUTCFullYear()}${(startDate.getUTCMonth() + 1)
    .toString()
    .padStart(2, "0")}${startDate.getUTCDate().toString().padStart(2, "0")}`;

  return {
    start: yyyymmdd,
    end: yyyymmdd,
  };
}

function makeSignal(
  providerId: string,
  status: ProviderRuntimeStatus,
  latencyMs: number | null,
  message: string,
  sample?: Record<string, string | number | boolean | null>,
): ProviderRuntimeSignal {
  return {
    id: providerId,
    status,
    checkedAt: new Date().toISOString(),
    latencyMs,
    message,
    docsUrl: getDocsUrl(providerId),
    sample,
  };
}

async function checkOpenMeteo(config: FetchConfig): Promise<ProviderRuntimeSignal> {
  const providerId = "open-meteo";
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${TORONTO_COORDS.latitude}` +
    `&longitude=${TORONTO_COORDS.longitude}` +
    "&current=temperature_2m,relative_humidity_2m,wind_speed_10m,is_day&timezone=auto";

  try {
    const { response, latencyMs } = await fetchWithRetries(url, {}, config);

    if (!response.ok) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        `Open-Meteo responded with HTTP ${response.status}.`,
      );
    }

    const payload = await readJsonSafely<OpenMeteoCurrent>(response);
    const current = payload?.current;

    if (!current || typeof current.temperature_2m !== "number") {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        "Open-Meteo returned an unexpected payload structure.",
      );
    }

    return makeSignal(providerId, "live", latencyMs, "Current weather signal available.", {
      temperatureC: Number(current.temperature_2m.toFixed(1)),
      humidityPct: typeof current.relative_humidity_2m === "number"
        ? Number(current.relative_humidity_2m.toFixed(0))
        : null,
      windKmh: typeof current.wind_speed_10m === "number" ? Number(current.wind_speed_10m.toFixed(1)) : null,
      timezone: payload?.timezone ?? "Unknown",
    });
  } catch (error) {
    return makeSignal(providerId, "offline", null, `Open-Meteo unreachable: ${normalizeError(error)}`);
  }
}

async function checkEcccGeoMet(config: FetchConfig): Promise<ProviderRuntimeSignal> {
  const providerId = "eccc-geomet";
  const url = "https://api.weather.gc.ca/collections/weather-alerts/items?f=json&limit=5";

  try {
    const { response, latencyMs } = await fetchWithRetries(url, {}, config);

    if (!response.ok) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        `ECCC GeoMet responded with HTTP ${response.status}.`,
      );
    }

    const payload = await readJsonSafely<EcccAlertsResponse>(response);
    const features = payload?.features ?? [];
    const firstAlert = features[0]?.properties?.alert_name_en ?? null;

    return makeSignal(providerId, "live", latencyMs, "Weather alerts feed reachable.", {
      alertFeaturesFetched: features.length,
      firstAlert,
    });
  } catch (error) {
    return makeSignal(providerId, "offline", null, `ECCC GeoMet unreachable: ${normalizeError(error)}`);
  }
}

async function checkOpenMeteoAirQuality(config: FetchConfig): Promise<ProviderRuntimeSignal> {
  const providerId = "open-meteo-air-quality";
  const url =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${TORONTO_COORDS.latitude}` +
    `&longitude=${TORONTO_COORDS.longitude}` +
    "&hourly=pm2_5,ozone,european_aqi,us_aqi&timezone=auto&forecast_days=1";

  try {
    const { response, latencyMs } = await fetchWithRetries(url, {}, config);

    if (!response.ok) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        `Open-Meteo Air Quality responded with HTTP ${response.status}.`,
      );
    }

    const payload = await readJsonSafely<OpenMeteoAirQualityResponse>(response);
    const hourly = payload?.hourly;
    const europeanAqi = firstNumeric(hourly?.european_aqi);
    const usAqi = firstNumeric(hourly?.us_aqi);
    const pm25 = firstNumeric(hourly?.pm2_5);
    const ozone = firstNumeric(hourly?.ozone);

    if (europeanAqi === null && usAqi === null && pm25 === null && ozone === null) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        "Open-Meteo Air Quality returned an unexpected payload structure.",
      );
    }

    return makeSignal(providerId, "live", latencyMs, "Open-Meteo air-quality signal available.", {
      modelTime: hourly?.time?.[0] ?? null,
      europeanAqi,
      usAqi,
      pm25UgM3: pm25 === null ? null : Number(pm25.toFixed(1)),
      ozoneUgM3: ozone === null ? null : Number(ozone.toFixed(1)),
    });
  } catch (error) {
    return makeSignal(providerId, "offline", null, `Open-Meteo Air Quality unreachable: ${normalizeError(error)}`);
  }
}

async function checkTorontoOpenData(config: FetchConfig): Promise<ProviderRuntimeSignal> {
  const providerId = "toronto-open-data";
  const ckanApiBase = process.env.TORONTO_CKAN_API_BASE?.trim() || TORONTO_CKAN_API_BASE_DEFAULT;
  const url = `${ckanApiBase}/package_search?rows=1&q=climate`;

  try {
    const { response, latencyMs } = await fetchWithRetries(url, {}, config);

    if (!response.ok) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        `Toronto CKAN API responded with HTTP ${response.status}.`,
      );
    }

    const payload = await readJsonSafely<TorontoCkanResponse>(response);

    if (!payload?.success) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        "Toronto CKAN API returned success=false for package_search.",
      );
    }

    const firstDataset = payload.result?.results?.[0];

    return makeSignal(providerId, "live", latencyMs, "Toronto CKAN package search available.", {
      datasetsMatchingQuery: payload.result?.count ?? null,
      firstDatasetTitle: firstDataset?.title ?? null,
      firstDatasetUpdated: firstDataset?.metadata_modified ?? null,
    });
  } catch (error) {
    return makeSignal(providerId, "offline", null, `Toronto CKAN unreachable: ${normalizeError(error)}`);
  }
}

async function checkStatsCan(config: FetchConfig): Promise<ProviderRuntimeSignal> {
  const providerId = "statscan-wds";
  const url = "https://www150.statcan.gc.ca/t1/wds/rest/getDataFromVectorsAndLatestNPeriods";
  const body = JSON.stringify([{ vectorId: 1, latestN: 1 }]);

  try {
    const { response, latencyMs } = await fetchWithRetries(
      url,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body,
      },
      config,
    );

    if (!response.ok) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        `Statistics Canada WDS responded with HTTP ${response.status}.`,
      );
    }

    const payload = await readJsonSafely<StatCanResponse>(response);
    const first = payload?.[0];
    const latestPoint = first?.object?.vectorDataPoint?.[0];

    if (first?.status !== "SUCCESS" || first?.object?.responseStatusCode !== 0) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        "Statistics Canada WDS returned a non-success payload for vector probe.",
      );
    }

    return makeSignal(providerId, "live", latencyMs, "Statistics Canada WDS vector probe succeeded.", {
      referencePeriod: latestPoint?.refPer ?? null,
      sampleValue: typeof latestPoint?.value === "number" ? latestPoint.value : null,
    });
  } catch (error) {
    return makeSignal(providerId, "offline", null, `Statistics Canada WDS unreachable: ${normalizeError(error)}`);
  }
}

async function checkNasaEonet(config: FetchConfig): Promise<ProviderRuntimeSignal> {
  const providerId = "nasa-eonet";
  const bbox = process.env.MAP_NASA_EVENT_BBOX?.trim() || "-80.2,43.2,-78.8,44.1";
  const url = `https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=45&bbox=${bbox}&limit=10`;

  try {
    const { response, latencyMs } = await fetchWithRetries(url, {}, config);

    if (!response.ok) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        `NASA EONET responded with HTTP ${response.status}.`,
      );
    }

    const payload = await readJsonSafely<NasaEonetResponse>(response);
    const firstEvent = payload?.events?.[0];
    const firstEventGeometry = firstEvent?.geometry ?? [];
    const latestGeometry = firstEventGeometry[firstEventGeometry.length - 1];

    return makeSignal(providerId, "live", latencyMs, "NASA EONET event feed reachable.", {
      openEventsReturned: payload?.events?.length ?? 0,
      firstEventId: firstEvent?.id ?? null,
      firstEventTitle: firstEvent?.title ?? null,
      firstEventCategory: firstEvent?.categories?.[0]?.title ?? null,
      firstEventUpdated: latestGeometry?.date ?? null,
    });
  } catch (error) {
    return makeSignal(providerId, "offline", null, `NASA EONET unreachable: ${normalizeError(error)}`);
  }
}

async function checkNasaPower(config: FetchConfig): Promise<ProviderRuntimeSignal> {
  const providerId = "nasa-power";
  const dateRange = buildPowerDateRange();
  const url =
    "https://power.larc.nasa.gov/api/temporal/hourly/point" +
    `?parameters=T2M,WS10M,WD10M,RH2M&community=RE&longitude=${TORONTO_COORDS.longitude}` +
    `&latitude=${TORONTO_COORDS.latitude}&format=JSON&start=${dateRange.start}&end=${dateRange.end}` +
    "&time-standard=UTC";

  try {
    const { response, latencyMs } = await fetchWithRetries(url, {}, config);

    if (!response.ok) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        `NASA POWER responded with HTTP ${response.status}.`,
      );
    }

    const payload = await readJsonSafely<NasaPowerResponse>(response);
    const parameter = payload?.properties?.parameter;
    const tempPoint = latestNumericPoint(parameter?.T2M);
    const windPoint = latestNumericPoint(parameter?.WS10M);
    const directionPoint = latestNumericPoint(parameter?.WD10M);
    const humidityPoint = latestNumericPoint(parameter?.RH2M);
    const observedHour = tempPoint?.key ?? windPoint?.key ?? directionPoint?.key ?? humidityPoint?.key ?? null;

    if (!observedHour) {
      return makeSignal(
        providerId,
        "degraded",
        latencyMs,
        "NASA POWER returned no numeric hourly samples for Toronto.",
      );
    }

    return makeSignal(providerId, "live", latencyMs, "NASA POWER hourly point feed reachable.", {
      observedAt: toIsoFromPowerHour(observedHour),
      temperatureC: tempPoint ? Number(tempPoint.value.toFixed(1)) : null,
      windSpeedMs: windPoint ? Number(windPoint.value.toFixed(1)) : null,
      windDirectionDeg: directionPoint ? Number(directionPoint.value.toFixed(0)) : null,
      relativeHumidityPct: humidityPoint ? Number(humidityPoint.value.toFixed(0)) : null,
    });
  } catch (error) {
    return makeSignal(providerId, "offline", null, `NASA POWER unreachable: ${normalizeError(error)}`);
  }
}

function buildSummary(signals: ProviderRuntimeSignal[]): RuntimeSummary {
  const totalProviders = signals.length;
  const liveCount = signals.filter((signal) => signal.status === "live").length;
  const degradedCount = signals.filter((signal) => signal.status === "degraded").length;
  const requiresConfigCount = signals.filter((signal) => signal.status === "requires-config").length;
  const offlineCount = signals.filter((signal) => signal.status === "offline").length;

  let overallStatus: OverallProgramStatus = "partial";

  if (liveCount === totalProviders) {
    overallStatus = "healthy";
  } else if (offlineCount > 0 || degradedCount > 2) {
    overallStatus = "degraded";
  }

  return {
    overallStatus,
    totalProviders,
    liveCount,
    degradedCount,
    requiresConfigCount,
    offlineCount,
  };
}

async function emitDiagnosticsTelemetry(payload: RuntimeResponse): Promise<void> {
  const telemetryEnabled = readEnvBoolean(process.env.MAP_TELEMETRY_ENABLED, true);

  if (!telemetryEnabled) {
    return;
  }

  const eventEnvelope = {
    event: "map_provider_diagnostics_snapshot",
    emittedAt: new Date().toISOString(),
    summary: payload.summary,
    providers: payload.providers.map((provider) => ({
      id: provider.id,
      status: provider.status,
      latencyMs: provider.latencyMs,
      checkedAt: provider.checkedAt,
    })),
  };

  // Structured logs can be drained into dashboards on Vercel or other log sinks.
  console.info(JSON.stringify(eventEnvelope));

  const webhookUrl = process.env.MAP_TELEMETRY_WEBHOOK_URL?.trim();

  if (!webhookUrl) {
    return;
  }

  const controller = new AbortController();
  const timeoutMs = readEnvNumber(
    process.env.MAP_TELEMETRY_TIMEOUT_MS,
    DEFAULT_TELEMETRY_TIMEOUT_MS,
  );
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  const bearerToken = process.env.MAP_TELEMETRY_BEARER_TOKEN?.trim();

  if (bearerToken) {
    headers.Authorization = `Bearer ${bearerToken}`;
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers,
      cache: "no-store",
      signal: controller.signal,
      body: JSON.stringify(eventEnvelope),
    });

    if (!response.ok) {
      console.warn(`Map telemetry webhook responded with HTTP ${response.status}.`);
    }
  } catch (error) {
    console.warn(`Map telemetry webhook delivery failed: ${normalizeError(error)}`);
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function GET() {
  const config: FetchConfig = {
    timeoutMs: readEnvNumber(process.env.MAP_PROVIDER_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
    retries: readEnvNumber(process.env.MAP_PROVIDER_RETRIES, DEFAULT_RETRIES),
  };

  const providers = await Promise.all([
    checkOpenMeteo(config),
    checkEcccGeoMet(config),
    checkOpenMeteoAirQuality(config),
    checkTorontoOpenData(config),
    checkStatsCan(config),
    checkNasaEonet(config),
    checkNasaPower(config),
  ]);

  const payload: RuntimeResponse = {
    generatedAt: new Date().toISOString(),
    summary: buildSummary(providers),
    providers,
  };

  await emitDiagnosticsTelemetry(payload);

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
