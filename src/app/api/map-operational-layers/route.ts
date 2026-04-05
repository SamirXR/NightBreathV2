import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type SourceStatus = "live" | "degraded" | "offline";
type OverallStatus = "healthy" | "partial" | "degraded";
type SourceId =
  | "eccc-alerts"
  | "toronto-cooling-spaces"
  | "toronto-shelter-services"
  | "open-meteo-wind"
  | "nasa-eonet"
  | "nasa-power";

interface SourceSignal {
  id: SourceId;
  status: SourceStatus;
  latencyMs: number | null;
  message: string;
}

interface OverlayAlert {
  id: string;
  title: string;
  alertType: string;
  issuedAt: string | null;
  expiresAt: string | null;
  area: string | null;
  polygons: Array<Array<[number, number]>>;
}

interface OverlaySite {
  id: string;
  name: string;
  category: string;
  position: [number, number];
  address: string | null;
  detail: string | null;
  website: string | null;
}

interface OverlayWindVector {
  id: string;
  position: [number, number];
  directionDeg: number;
  speedKmh: number;
  temperatureC: number | null;
  observedAt: string | null;
  isHotWind: boolean;
}

interface OverlayNasaEvent {
  id: string;
  title: string;
  category: string;
  status: string;
  source: string;
  updatedAt: string | null;
  position: [number, number] | null;
  detailsUrl: string | null;
}

interface OverlayNasaPowerSignal {
  observedAt: string | null;
  temperatureC: number | null;
  windSpeedMs: number | null;
  windDirectionDeg: number | null;
  relativeHumidityPct: number | null;
}

interface OverlaySummary {
  overallStatus: OverallStatus;
  sourceCount: number;
  liveSourceCount: number;
  degradedSourceCount: number;
  offlineSourceCount: number;
  alertCount: number;
  coolingSiteCount: number;
  shelterSiteCount: number;
  windVectorCount: number;
  hotWindCount: number;
  nasaEventCount: number;
}

interface OverlayResponse {
  generatedAt: string;
  summary: OverlaySummary;
  sources: SourceSignal[];
  alerts: OverlayAlert[];
  coolingSites: OverlaySite[];
  shelterSites: OverlaySite[];
  windVectors: OverlayWindVector[];
  nasaEvents: OverlayNasaEvent[];
  nasaPower: OverlayNasaPowerSignal | null;
}

interface GeoJsonGeometry {
  type?: string;
  coordinates?: unknown;
}

interface GeoJsonFeature {
  id?: string | number;
  geometry?: GeoJsonGeometry | null;
  properties?: Record<string, unknown> | null;
}

interface GeoJsonFeatureCollection {
  features?: GeoJsonFeature[];
}

type EcccAlertCollection = GeoJsonFeatureCollection;

interface OpenMeteoWindLocation {
  latitude?: number;
  longitude?: number;
  current?: {
    time?: string;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    temperature_2m?: number;
  };
}

interface NasaEonetResponse {
  events?: Array<{
    id?: string;
    title?: string;
    closed?: string | null;
    link?: string;
    categories?: Array<{
      id?: number | string;
      title?: string;
    }>;
    sources?: Array<{
      id?: string;
      url?: string;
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

const DEFAULT_TIMEOUT_MS = 9000;
const DEFAULT_ALERTS_LIMIT = 40;
const DEFAULT_COOLING_SITE_LIMIT = 220;
const DEFAULT_SHELTER_SITE_LIMIT = 120;
const DEFAULT_NASA_EVENT_LIMIT = 25;
const DEFAULT_HOT_WIND_TEMP_C = 26;
const DEFAULT_HOT_WIND_SPEED_KMH = 14;

const DEFAULT_ALERTS_BBOX = "-80.2,43.2,-78.8,44.1";
const DEFAULT_COOLING_GEOJSON_URL =
  "https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/4aab06c4-9689-4e2c-9476-18ffee312640/resource/f0d66bc3-16cb-4491-97af-0fae10913666/download/air-conditioned-and-cool-spaces-4326.geojson";
const DEFAULT_SHELTER_GEOJSON_URL =
  "https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/afa9b3d1-c082-4876-bc91-787e8821bd0a/resource/faa77edc-f525-49a8-9ecf-474fa6039185/download/refugee-housing-4326.geojson";
const TORONTO_CENTER = { lat: 43.6532, lon: -79.3832 };
const TORONTO_WIND_GRID = [
  { lat: 43.56, lon: -79.62 },
  { lat: 43.56, lon: -79.44 },
  { lat: 43.56, lon: -79.26 },
  { lat: 43.63, lon: -79.67 },
  { lat: 43.63, lon: -79.49 },
  { lat: 43.63, lon: -79.31 },
  { lat: 43.63, lon: -79.13 },
  { lat: 43.7, lon: -79.62 },
  { lat: 43.7, lon: -79.44 },
  { lat: 43.7, lon: -79.26 },
  { lat: 43.7, lon: -79.08 },
  { lat: 43.77, lon: -79.35 },
];

function readEnvNumber(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function asFiniteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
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

function toArray<T>(value: T | T[]): T[] {
  return Array.isArray(value) ? value : [value];
}

function extractFirstLonLat(value: unknown): [number, number] | null {
  if (isLonLatPair(value)) {
    return value;
  }

  if (!Array.isArray(value)) {
    return null;
  }

  for (const candidate of value) {
    const point = extractFirstLonLat(candidate);

    if (point) {
      return point;
    }
  }

  return null;
}

function buildPowerDateRange(): { start: string; end: string } {
  const utcNow = new Date();
  // NASA POWER hourly data is typically complete for the previous UTC day.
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

function cleanText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  const lowered = normalized.toLowerCase();

  if (lowered === "none" || lowered === "null") {
    return null;
  }

  return normalized;
}

function normalizeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unknown upstream error";
}

function extractWebsite(value: unknown): string | null {
  const raw = cleanText(value);

  if (!raw) {
    return null;
  }

  const hrefMatch = raw.match(/href=\"([^\"]+)\"/i);

  if (hrefMatch?.[1]) {
    return hrefMatch[1];
  }

  const stripped = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return /^https?:\/\//i.test(stripped) ? stripped : null;
}

function getStringProperty(properties: Record<string, unknown>, keys: string[]): string | null {
  for (const key of keys) {
    const value = cleanText(properties[key]);

    if (value) {
      return value;
    }
  }

  return null;
}

function isLonLatPair(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0]) &&
    typeof value[1] === "number" &&
    Number.isFinite(value[1])
  );
}

function toLatLng(point: [number, number]): [number, number] {
  return [point[1], point[0]];
}

function extractPoint(geometry: GeoJsonGeometry | null | undefined): [number, number] | null {
  if (!geometry?.type) {
    return null;
  }

  if (geometry.type === "Point" && isLonLatPair(geometry.coordinates)) {
    return toLatLng(geometry.coordinates);
  }

  if (geometry.type === "MultiPoint" && Array.isArray(geometry.coordinates)) {
    const first = geometry.coordinates.find((candidate) => isLonLatPair(candidate));
    return first ? toLatLng(first) : null;
  }

  return null;
}

function convertRingToLatLng(ring: unknown): Array<[number, number]> {
  if (!Array.isArray(ring)) {
    return [];
  }

  const output: Array<[number, number]> = [];

  for (const coordinate of ring) {
    if (!isLonLatPair(coordinate)) {
      continue;
    }

    output.push(toLatLng(coordinate));
  }

  return output.length >= 3 ? output : [];
}

function extractPolygons(geometry: GeoJsonGeometry | null | undefined): Array<Array<[number, number]>> {
  if (!geometry?.type) {
    return [];
  }

  if (geometry.type === "Polygon" && Array.isArray(geometry.coordinates)) {
    const polygon = convertRingToLatLng(geometry.coordinates[0]);
    return polygon.length > 0 ? [polygon] : [];
  }

  if (geometry.type === "MultiPolygon" && Array.isArray(geometry.coordinates)) {
    const polygons = geometry.coordinates
      .map((candidate) => {
        if (!Array.isArray(candidate)) {
          return [];
        }

        return convertRingToLatLng(candidate[0]);
      })
      .filter((polygon) => polygon.length > 0);

    return polygons;
  }

  return [];
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs: number): Promise<{
  status: number;
  latencyMs: number;
  payload: T | null;
}> {
  const controller = new AbortController();
  const startedAt = Date.now();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      cache: "no-store",
      signal: controller.signal,
      headers: {
        Accept: "application/json, application/geo+json, text/json, */*",
      },
    });

    let payload: T | null = null;

    try {
      payload = (await response.json()) as T;
    } catch {
      payload = null;
    }

    return {
      status: response.status,
      latencyMs: Date.now() - startedAt,
      payload,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

function dedupeSites(sites: OverlaySite[]): OverlaySite[] {
  const seen = new Set<string>();

  return sites.filter((site) => {
    const key = `${site.name.toLowerCase()}|${site.position[0].toFixed(5)}|${site.position[1].toFixed(5)}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

async function loadEcccAlerts(timeoutMs: number, alertLimit: number, bbox: string): Promise<{
  source: SourceSignal;
  alerts: OverlayAlert[];
}> {
  const sourceId: SourceSignal["id"] = "eccc-alerts";
  const url = `https://api.weather.gc.ca/collections/weather-alerts/items?f=json&bbox=${bbox}&limit=${alertLimit}`;

  try {
    const { status, latencyMs, payload } = await fetchJsonWithTimeout<EcccAlertCollection>(url, timeoutMs);

    if (status < 200 || status >= 300 || !payload) {
      return {
        source: {
          id: sourceId,
          status: "degraded",
          latencyMs,
          message: `ECCC alerts feed responded with HTTP ${status}.`,
        },
        alerts: [],
      };
    }

    const alerts = (payload.features ?? [])
      .map((feature, index): OverlayAlert | null => {
        const polygons = extractPolygons(feature.geometry);

        if (polygons.length === 0) {
          return null;
        }

        const properties = feature.properties ?? {};
        const title =
          getStringProperty(properties, ["alert_name_en", "alert_short_name_en"]) ?? "Weather alert";

        return {
          id: String(feature.id ?? `eccc-alert-${index}`),
          title,
          alertType: getStringProperty(properties, ["alert_type", "alert_code"]) ?? "statement",
          issuedAt: getStringProperty(properties, ["publication_datetime"]),
          expiresAt: getStringProperty(properties, ["expiration_datetime", "event_end_datetime"]),
          area: getStringProperty(properties, ["feature_name_en", "province"]),
          polygons,
        };
      })
      .filter((alert): alert is OverlayAlert => alert !== null);

    return {
      source: {
        id: sourceId,
        status: "live",
        latencyMs,
        message:
          alerts.length > 0
            ? `Loaded ${alerts.length} active local alerts from ECCC GeoMet.`
            : "ECCC feed reachable. No active alerts in configured Toronto bounding box.",
      },
      alerts,
    };
  } catch (error) {
    return {
      source: {
        id: sourceId,
        status: "offline",
        latencyMs: null,
        message: `ECCC alerts fetch failed: ${normalizeError(error)}`,
      },
      alerts: [],
    };
  }
}

async function loadCoolingSites(timeoutMs: number, siteLimit: number, sourceUrl: string): Promise<{
  source: SourceSignal;
  sites: OverlaySite[];
}> {
  const sourceId: SourceSignal["id"] = "toronto-cooling-spaces";

  try {
    const { status, latencyMs, payload } = await fetchJsonWithTimeout<GeoJsonFeatureCollection>(
      sourceUrl,
      timeoutMs,
    );

    if (status < 200 || status >= 300 || !payload) {
      return {
        source: {
          id: sourceId,
          status: "degraded",
          latencyMs,
          message: `Toronto cooling spaces feed responded with HTTP ${status}.`,
        },
        sites: [],
      };
    }

    const sites = dedupeSites(
      (payload.features ?? [])
        .map((feature, index): OverlaySite | null => {
          const position = extractPoint(feature.geometry);

          if (!position) {
            return null;
          }

          const properties = feature.properties ?? {};
          const name = getStringProperty(properties, ["locationName", "locationDesc", "locationTypeDesc"]);

          if (!name) {
            return null;
          }

          return {
            id: String(feature.id ?? properties.locationId ?? `cooling-site-${index}`),
            name,
            category: getStringProperty(properties, ["locationTypeDesc", "locationCode"]) ?? "Cooling space",
            position,
            address: getStringProperty(properties, ["address"]),
            detail:
              getStringProperty(properties, ["eligibility", "notes", "amenities"]) ??
              getStringProperty(properties, ["locationDesc"]),
            website: getStringProperty(properties, ["url"]),
          };
        })
        .filter((site): site is OverlaySite => site !== null),
    ).slice(0, siteLimit);

    return {
      source: {
        id: sourceId,
        status: "live",
        latencyMs,
        message: `Loaded ${sites.length} cooling spaces from Toronto Open Data.`,
      },
      sites,
    };
  } catch (error) {
    return {
      source: {
        id: sourceId,
        status: "offline",
        latencyMs: null,
        message: `Toronto cooling spaces fetch failed: ${normalizeError(error)}`,
      },
      sites: [],
    };
  }
}

async function loadShelterSites(timeoutMs: number, siteLimit: number, sourceUrl: string): Promise<{
  source: SourceSignal;
  sites: OverlaySite[];
}> {
  const sourceId: SourceSignal["id"] = "toronto-shelter-services";

  try {
    const { status, latencyMs, payload } = await fetchJsonWithTimeout<GeoJsonFeatureCollection>(
      sourceUrl,
      timeoutMs,
    );

    if (status < 200 || status >= 300 || !payload) {
      return {
        source: {
          id: sourceId,
          status: "degraded",
          latencyMs,
          message: `Toronto shelter services feed responded with HTTP ${status}.`,
        },
        sites: [],
      };
    }

    const sites = dedupeSites(
      (payload.features ?? [])
        .map((feature, index): OverlaySite | null => {
          const position = extractPoint(feature.geometry);

          if (!position) {
            return null;
          }

          const properties = feature.properties ?? {};
          const name = getStringProperty(properties, ["AGENCY_NAME", "ORGANIZATION_NAME", "ADDRESS_FULL"]);

          if (!name) {
            return null;
          }

          return {
            id: String(feature.id ?? properties.OBJECTID ?? `shelter-site-${index}`),
            name,
            category: "Shelter and housing service",
            position,
            address: getStringProperty(properties, ["ADDRESS_FULL", "ORGANIZATION_ADDRESS"]),
            detail:
              getStringProperty(properties, ["DESCRIPTION_SERVICE", "ELIGIBILITY", "HOURS"]) ??
              getStringProperty(properties, ["NEIGHBOURHOOD"]),
            website: extractWebsite(properties.WEBSITE),
          };
        })
        .filter((site): site is OverlaySite => site !== null),
    ).slice(0, siteLimit);

    return {
      source: {
        id: sourceId,
        status: "live",
        latencyMs,
        message: `Loaded ${sites.length} shelter service points from Toronto Open Data.`,
      },
      sites,
    };
  } catch (error) {
    return {
      source: {
        id: sourceId,
        status: "offline",
        latencyMs: null,
        message: `Toronto shelter services fetch failed: ${normalizeError(error)}`,
      },
      sites: [],
    };
  }
}

async function loadWindVectors(
  timeoutMs: number,
  hotWindTempC: number,
  hotWindSpeedKmh: number,
): Promise<{
  source: SourceSignal;
  windVectors: OverlayWindVector[];
}> {
  const sourceId: SourceSignal["id"] = "open-meteo-wind";
  const latitudes = TORONTO_WIND_GRID.map((point) => point.lat.toFixed(4)).join(",");
  const longitudes = TORONTO_WIND_GRID.map((point) => point.lon.toFixed(4)).join(",");
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitudes}` +
    `&longitude=${longitudes}` +
    "&current=temperature_2m,wind_speed_10m,wind_direction_10m&timezone=auto";

  try {
    const { status, latencyMs, payload } = await fetchJsonWithTimeout<
      OpenMeteoWindLocation | OpenMeteoWindLocation[]
    >(url, timeoutMs);

    if (status < 200 || status >= 300 || !payload) {
      return {
        source: {
          id: sourceId,
          status: "degraded",
          latencyMs,
          message: `Open-Meteo wind feed responded with HTTP ${status}.`,
        },
        windVectors: [],
      };
    }

    const windVectors = toArray(payload)
      .map((entry, index): OverlayWindVector | null => {
        const latitude = asFiniteNumber(entry.latitude);
        const longitude = asFiniteNumber(entry.longitude);
        const speedKmh = asFiniteNumber(entry.current?.wind_speed_10m);
        const directionDegRaw = asFiniteNumber(entry.current?.wind_direction_10m);

        if (latitude === null || longitude === null || speedKmh === null || directionDegRaw === null) {
          return null;
        }

        const directionDeg = Number(clamp(directionDegRaw, 0, 359.9).toFixed(0));
        const temperatureC = asFiniteNumber(entry.current?.temperature_2m);
        const normalizedSpeed = Number(clamp(speedKmh, 0, 220).toFixed(1));
        const normalizedTemp = temperatureC === null ? null : Number(temperatureC.toFixed(1));
        const isHotWind =
          normalizedTemp !== null &&
          normalizedTemp >= hotWindTempC &&
          normalizedSpeed >= hotWindSpeedKmh;

        return {
          id: `wind-${index}-${latitude.toFixed(3)}-${longitude.toFixed(3)}`,
          position: [latitude, longitude],
          directionDeg,
          speedKmh: normalizedSpeed,
          temperatureC: normalizedTemp,
          observedAt: entry.current?.time ?? null,
          isHotWind,
        };
      })
      .filter((vector): vector is OverlayWindVector => vector !== null);

    const hotWindCount = windVectors.filter((vector) => vector.isHotWind).length;

    if (windVectors.length === 0) {
      return {
        source: {
          id: sourceId,
          status: "degraded",
          latencyMs,
          message: "Open-Meteo returned no usable wind vectors for the Toronto grid.",
        },
        windVectors,
      };
    }

    return {
      source: {
        id: sourceId,
        status: "live",
        latencyMs,
        message: `Loaded ${windVectors.length} wind vectors (${hotWindCount} flagged as hot winds).`,
      },
      windVectors,
    };
  } catch (error) {
    return {
      source: {
        id: sourceId,
        status: "offline",
        latencyMs: null,
        message: `Open-Meteo wind fetch failed: ${normalizeError(error)}`,
      },
      windVectors: [],
    };
  }
}

async function loadNasaEonetEvents(
  timeoutMs: number,
  eventLimit: number,
  bbox: string,
): Promise<{
  source: SourceSignal;
  events: OverlayNasaEvent[];
}> {
  const sourceId: SourceSignal["id"] = "nasa-eonet";
  const url = `https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=45&bbox=${bbox}&limit=${eventLimit}`;

  try {
    const { status, latencyMs, payload } = await fetchJsonWithTimeout<NasaEonetResponse>(url, timeoutMs);

    if (status < 200 || status >= 300 || !payload) {
      return {
        source: {
          id: sourceId,
          status: "degraded",
          latencyMs,
          message: `NASA EONET feed responded with HTTP ${status}.`,
        },
        events: [],
      };
    }

    const events = (payload.events ?? []).map((event, index): OverlayNasaEvent => {
      const geometries = event.geometry ?? [];
      const latestGeometry = geometries.length > 0 ? geometries[geometries.length - 1] : null;
      const lonLat = extractFirstLonLat(latestGeometry?.coordinates);

      return {
        id: event.id ?? `nasa-eonet-event-${index}`,
        title: cleanText(event.title) ?? "NASA EONET Event",
        category: cleanText(event.categories?.[0]?.title) ?? "Natural event",
        status: event.closed ? "closed" : "open",
        source: cleanText(event.sources?.[0]?.id) ?? "EONET",
        updatedAt: cleanText(latestGeometry?.date),
        position: lonLat ? toLatLng(lonLat) : null,
        detailsUrl: cleanText(event.sources?.[0]?.url) ?? cleanText(event.link),
      };
    });

    return {
      source: {
        id: sourceId,
        status: "live",
        latencyMs,
        message:
          events.length > 0
            ? `Loaded ${events.length} open NASA EONET events near the Toronto region.`
            : "NASA EONET reachable. No open events returned for current Toronto bounding box.",
      },
      events,
    };
  } catch (error) {
    return {
      source: {
        id: sourceId,
        status: "offline",
        latencyMs: null,
        message: `NASA EONET fetch failed: ${normalizeError(error)}`,
      },
      events: [],
    };
  }
}

async function loadNasaPowerSignal(timeoutMs: number): Promise<{
  source: SourceSignal;
  signal: OverlayNasaPowerSignal | null;
}> {
  const sourceId: SourceSignal["id"] = "nasa-power";
  const dateRange = buildPowerDateRange();
  const url =
    "https://power.larc.nasa.gov/api/temporal/hourly/point" +
    `?parameters=T2M,WS10M,WD10M,RH2M&community=RE&longitude=${TORONTO_CENTER.lon}` +
    `&latitude=${TORONTO_CENTER.lat}&format=JSON&start=${dateRange.start}&end=${dateRange.end}` +
    "&time-standard=UTC";

  try {
    const { status, latencyMs, payload } = await fetchJsonWithTimeout<NasaPowerResponse>(url, timeoutMs);

    if (status < 200 || status >= 300 || !payload) {
      return {
        source: {
          id: sourceId,
          status: "degraded",
          latencyMs,
          message: `NASA POWER feed responded with HTTP ${status}.`,
        },
        signal: null,
      };
    }

    const parameter = payload.properties?.parameter;
    const temperaturePoint = latestNumericPoint(parameter?.T2M);
    const windSpeedPoint = latestNumericPoint(parameter?.WS10M);
    const windDirectionPoint = latestNumericPoint(parameter?.WD10M);
    const humidityPoint = latestNumericPoint(parameter?.RH2M);

    const observationKey =
      temperaturePoint?.key ?? windSpeedPoint?.key ?? windDirectionPoint?.key ?? humidityPoint?.key ?? null;

    if (!observationKey) {
      return {
        source: {
          id: sourceId,
          status: "degraded",
          latencyMs,
          message: "NASA POWER returned no usable hourly samples for the selected date range.",
        },
        signal: null,
      };
    }

    const signal: OverlayNasaPowerSignal = {
      observedAt: toIsoFromPowerHour(observationKey),
      temperatureC: temperaturePoint ? Number(temperaturePoint.value.toFixed(1)) : null,
      windSpeedMs: windSpeedPoint ? Number(windSpeedPoint.value.toFixed(1)) : null,
      windDirectionDeg: windDirectionPoint ? Number(clamp(windDirectionPoint.value, 0, 359.9).toFixed(0)) : null,
      relativeHumidityPct: humidityPoint ? Number(clamp(humidityPoint.value, 0, 100).toFixed(0)) : null,
    };

    return {
      source: {
        id: sourceId,
        status: "live",
        latencyMs,
        message: `NASA POWER hourly sample loaded for ${observationKey}.`,
      },
      signal,
    };
  } catch (error) {
    return {
      source: {
        id: sourceId,
        status: "offline",
        latencyMs: null,
        message: `NASA POWER fetch failed: ${normalizeError(error)}`,
      },
      signal: null,
    };
  }
}

function buildSummary(
  sources: SourceSignal[],
  alerts: OverlayAlert[],
  coolingSites: OverlaySite[],
  shelterSites: OverlaySite[],
  windVectors: OverlayWindVector[],
  nasaEvents: OverlayNasaEvent[],
): OverlaySummary {
  const sourceCount = sources.length;
  const liveSourceCount = sources.filter((source) => source.status === "live").length;
  const degradedSourceCount = sources.filter((source) => source.status === "degraded").length;
  const offlineSourceCount = sources.filter((source) => source.status === "offline").length;

  let overallStatus: OverallStatus = "partial";

  if (liveSourceCount === sourceCount) {
    overallStatus = "healthy";
  } else if (offlineSourceCount > 0 || degradedSourceCount > 1) {
    overallStatus = "degraded";
  }

  return {
    overallStatus,
    sourceCount,
    liveSourceCount,
    degradedSourceCount,
    offlineSourceCount,
    alertCount: alerts.length,
    coolingSiteCount: coolingSites.length,
    shelterSiteCount: shelterSites.length,
    windVectorCount: windVectors.length,
    hotWindCount: windVectors.filter((vector) => vector.isHotWind).length,
    nasaEventCount: nasaEvents.length,
  };
}

export async function GET() {
  const timeoutMs = readEnvNumber(process.env.MAP_LAYER_TIMEOUT_MS, DEFAULT_TIMEOUT_MS);
  const alertLimit = readEnvNumber(process.env.MAP_ALERTS_LIMIT, DEFAULT_ALERTS_LIMIT);
  const coolingSiteLimit = readEnvNumber(process.env.MAP_COOLING_SITE_LIMIT, DEFAULT_COOLING_SITE_LIMIT);
  const shelterSiteLimit = readEnvNumber(process.env.MAP_SHELTER_SITE_LIMIT, DEFAULT_SHELTER_SITE_LIMIT);
  const nasaEventLimit = readEnvNumber(process.env.MAP_NASA_EVENT_LIMIT, DEFAULT_NASA_EVENT_LIMIT);
  const hotWindTempC = readEnvNumber(process.env.MAP_HOT_WIND_TEMP_C, DEFAULT_HOT_WIND_TEMP_C);
  const hotWindSpeedKmh = readEnvNumber(
    process.env.MAP_HOT_WIND_SPEED_KMH,
    DEFAULT_HOT_WIND_SPEED_KMH,
  );

  const alertsBbox = process.env.MAP_ALERTS_BBOX?.trim() || DEFAULT_ALERTS_BBOX;
  const coolingGeojsonUrl = process.env.TORONTO_COOLING_GEOJSON_URL?.trim() || DEFAULT_COOLING_GEOJSON_URL;
  const shelterGeojsonUrl = process.env.TORONTO_SHELTER_GEOJSON_URL?.trim() || DEFAULT_SHELTER_GEOJSON_URL;
  const nasaEventBbox = process.env.MAP_NASA_EVENT_BBOX?.trim() || alertsBbox;

  const [alertsResult, coolingResult, shelterResult, windResult, nasaEonetResult, nasaPowerResult] = await Promise.all([
    loadEcccAlerts(timeoutMs, alertLimit, alertsBbox),
    loadCoolingSites(timeoutMs, coolingSiteLimit, coolingGeojsonUrl),
    loadShelterSites(timeoutMs, shelterSiteLimit, shelterGeojsonUrl),
    loadWindVectors(timeoutMs, hotWindTempC, hotWindSpeedKmh),
    loadNasaEonetEvents(timeoutMs, nasaEventLimit, nasaEventBbox),
    loadNasaPowerSignal(timeoutMs),
  ]);

  const sources = [
    alertsResult.source,
    coolingResult.source,
    shelterResult.source,
    windResult.source,
    nasaEonetResult.source,
    nasaPowerResult.source,
  ];

  const payload: OverlayResponse = {
    generatedAt: new Date().toISOString(),
    summary: buildSummary(
      sources,
      alertsResult.alerts,
      coolingResult.sites,
      shelterResult.sites,
      windResult.windVectors,
      nasaEonetResult.events,
    ),
    sources,
    alerts: alertsResult.alerts,
    coolingSites: coolingResult.sites,
    shelterSites: shelterResult.sites,
    windVectors: windResult.windVectors,
    nasaEvents: nasaEonetResult.events,
    nasaPower: nasaPowerResult.signal,
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
