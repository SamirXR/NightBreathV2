"use client";

import "leaflet/dist/leaflet.css";

import { divIcon } from "leaflet";
import {
  AlertTriangle,
  Building2,
  Compass,
  DollarSign,
  Flame,
  Gauge,
  Layers,
  Leaf,
  Satellite,
  Snowflake,
  Users,
  Wind,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { Circle, CircleMarker, MapContainer, Marker, Polygon, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";

import { interventions } from "@/lib/data/interventions";
import { neighborhoods, torontoCenter } from "@/lib/data/neighborhoods";
import { globalTop10VulnerableLocations } from "@/lib/data/global-top10";
import { cityNeighborhoods } from "@/lib/data/city-neighborhoods";
import {
  computePotentialCoolingC,
  getTopNhviDrivers,
  projectedNightMinC,
  scoreNeighborhood,
} from "@/lib/nhvi";
import { Neighborhood } from "@/lib/types";

import { ContextualAiDrawer, type ContextualAiRequest } from "@/components/ui/contextual-ai-drawer";
import { RiskPill } from "@/components/ui/risk-pill";

type LayerKey =
  | "temp"
  | "canopy"
  | "income"
  | "marginalization"
  | "building"
  | "ac"
  | "nhvi"
  | "alerts"
  | "coolingSites"
  | "shelterSites"
  | "windVectors"
  | "hotWinds"
  | "nasaEvents";

type LayerRuntimeStatus = "healthy" | "partial" | "degraded";
type LayerSourceStatus = "live" | "degraded" | "offline";

interface LayerSourceSignal {
  id: string;
  status: LayerSourceStatus;
  latencyMs: number | null;
  message: string;
}

interface LiveAlertOverlay {
  id: string;
  title: string;
  alertType: string;
  issuedAt: string | null;
  expiresAt: string | null;
  area: string | null;
  polygons: Array<Array<[number, number]>>;
}

interface LiveSiteOverlay {
  id: string;
  name: string;
  category: string;
  position: [number, number];
  address: string | null;
  detail: string | null;
  website: string | null;
}

interface LiveWindVectorOverlay {
  id: string;
  position: [number, number];
  directionDeg: number;
  speedKmh: number;
  temperatureC: number | null;
  observedAt: string | null;
  isHotWind: boolean;
}

interface LiveNasaEventOverlay {
  id: string;
  title: string;
  category: string;
  status: string;
  source: string;
  updatedAt: string | null;
  position: [number, number] | null;
  detailsUrl: string | null;
}

interface LiveNasaPowerSignal {
  observedAt: string | null;
  temperatureC: number | null;
  windSpeedMs: number | null;
  windDirectionDeg: number | null;
  relativeHumidityPct: number | null;
}

interface MapOperationalLayersResponse {
  generatedAt: string;
  summary: {
    overallStatus: LayerRuntimeStatus;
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
  };
  sources: LayerSourceSignal[];
  alerts: LiveAlertOverlay[];
  coolingSites: LiveSiteOverlay[];
  shelterSites: LiveSiteOverlay[];
  windVectors: LiveWindVectorOverlay[];
  nasaEvents: LiveNasaEventOverlay[];
  nasaPower: LiveNasaPowerSignal | null;
}

const layerLabels: Array<{ key: LayerKey; label: string }> = [
  { key: "temp", label: "Nighttime minimum temperature" },
  { key: "canopy", label: "Tree canopy coverage" },
  { key: "income", label: "Income and demographics" },
  { key: "marginalization", label: "Historical marginalization" },
  { key: "building", label: "Building age and quality" },
  { key: "ac", label: "AC ownership rates" },
  { key: "nhvi", label: "NHVI overlay" },
  { key: "alerts", label: "ECCC weather alerts" },
  { key: "coolingSites", label: "Cooling centres" },
  { key: "shelterSites", label: "Shelter services" },
  { key: "windVectors", label: "Wind vectors (speed + direction)" },
  { key: "hotWinds", label: "Hot-wind hotspots" },
  { key: "nasaEvents", label: "NASA EONET hazards" },
];

const TORONTO_TARGET_RADIUS_M = 16500;

const interventionIndex = new Map(interventions.map((item) => [item.id, item]));

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace("#", "");
  const normalized =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((char) => `${char}${char}`)
          .join("")
      : cleaned;
  const parsed = Number.parseInt(normalized, 16);

  return {
    r: (parsed >> 16) & 255,
    g: (parsed >> 8) & 255,
    b: parsed & 255,
  };
}

function interpolateColor(fromHex: string, toHex: string, amount: number): string {
  const from = hexToRgb(fromHex);
  const to = hexToRgb(toHex);
  const t = clamp(amount, 0, 1);

  const r = Math.round(from.r + (to.r - from.r) * t);
  const g = Math.round(from.g + (to.g - from.g) * t);
  const b = Math.round(from.b + (to.b - from.b) * t);

  return `rgb(${r}, ${g}, ${b})`;
}

function heatColor(value: number, min = 22, max = 28.5): string {
  const t = clamp((value - min) / (max - min), 0, 1);

  if (t < 0.5) {
    return interpolateColor("#0ea5e9", "#f59e0b", t / 0.5);
  }

  return interpolateColor("#f59e0b", "#dc2626", (t - 0.5) / 0.5);
}

function nhviColor(value: number, min = 18, max = 95): string {
  const t = clamp((value - min) / (max - min), 0, 1);

  if (t < 0.6) {
    return interpolateColor("#0ea5e9", "#f59e0b", t / 0.6);
  }

  return interpolateColor("#f59e0b", "#b91c1c", (t - 0.6) / 0.4);
}

function buildRecommendations(neighborhood: Neighborhood): string[] {
  const breakdown = scoreNeighborhood(neighborhood);
  const drivers = getTopNhviDrivers(breakdown, 4);

  const interventionIds = new Set<string>();

  drivers.forEach((driver) => {
    if (driver === "CanopyDeficit") {
      interventionIds.add("strategic-tree-planting");
    }

    if (driver === "ACDeficit") {
      interventionIds.add("cool-sleep-guidance");
      interventionIds.add("mutual-aid-checkins");
    }

    if (driver === "SurfaceAlbedo") {
      interventionIds.add("cool-roof-coatings");
    }

    if (driver === "NighttimeTemp") {
      interventionIds.add("radiative-cooling-panels");
      interventionIds.add("ventilation-corridor-redesign");
    }

    if (driver === "PovertyRate") {
      interventionIds.add("mutual-aid-checkins");
      interventionIds.add("aboriginal-thermal-reading");
    }
  });

  return Array.from(interventionIds)
    .map((id) => interventionIndex.get(id)?.name)
    .filter((name): name is string => Boolean(name))
    .slice(0, 4);
}

function getAlertStyle(alertType: string): {
  stroke: string;
  fill: string;
  fillOpacity: number;
  weight: number;
} {
  const normalized = alertType.toLowerCase();

  if (normalized.includes("warning")) {
    return {
      stroke: "#f97316",
      fill: "#fb923c",
      fillOpacity: 0.2,
      weight: 2,
    };
  }

  if (normalized.includes("watch")) {
    return {
      stroke: "#eab308",
      fill: "#facc15",
      fillOpacity: 0.18,
      weight: 1.8,
    };
  }

  return {
    stroke: "#60a5fa",
    fill: "#38bdf8",
    fillOpacity: 0.12,
    weight: 1.6,
  };
}

function directionToCardinal(directionDeg: number): string {
  const directions = [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ];
  const normalized = ((directionDeg % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;

  return directions[index];
}

function windFlowEndpoint(
  origin: [number, number],
  windFromDirectionDeg: number,
  speedKmh: number,
): [number, number] {
  const directionToDeg = (windFromDirectionDeg + 180) % 360;
  const distanceKm = clamp(0.45 + speedKmh / 38, 0.5, 1.8);
  const bearingRad = (directionToDeg * Math.PI) / 180;
  const latDelta = (distanceKm / 111) * Math.cos(bearingRad);
  const lonScale = Math.max(Math.cos((origin[0] * Math.PI) / 180), 0.2);
  const lonDelta = (distanceKm / (111 * lonScale)) * Math.sin(bearingRad);

  return [origin[0] + latDelta, origin[1] + lonDelta];
}

function getNasaEventStyle(category: string): { stroke: string; fill: string } {
  const normalized = category.toLowerCase();

  if (normalized.includes("wildfire") || normalized.includes("fire")) {
    return {
      stroke: "#f97316",
      fill: "#fb923c",
    };
  }

  if (normalized.includes("storm") || normalized.includes("severe")) {
    return {
      stroke: "#38bdf8",
      fill: "#0ea5e9",
    };
  }

  if (normalized.includes("heat") || normalized.includes("temperature")) {
    return {
      stroke: "#f43f5e",
      fill: "#fb7185",
    };
  }

  return {
    stroke: "#a78bfa",
    fill: "#8b5cf6",
  };
}

function buildWindArrowIcon(directionToDeg: number, color: string) {
  // Convert compass bearing (0=north, clockwise) to CSS rotation (0=right, clockwise).
  const screenRotationDeg = ((directionToDeg - 90) % 360 + 360) % 360;

  return divIcon({
    className: "nhvi-wind-arrow",
    html: `
      <div style="
        width: 18px;
        height: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        transform: rotate(${screenRotationDeg.toFixed(0)}deg);
      ">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="filter: drop-shadow(0 0 4px rgba(2,6,23,0.85));">
          <path d="M3.5 12h13" stroke="${color}" stroke-width="2.5" stroke-linecap="round" />
          <path d="M14.2 7.8 20.5 12l-6.3 4.2" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
    `,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function MapRecenter({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true, duration: 1.2 });
  }, [center, zoom, map]);
  return null;
}

const cityOptions = [
  { id: "toronto", label: "Toronto, Canada", center: [43.7001, -79.4163] as [number, number], zoom: 11 },
  ...globalTop10VulnerableLocations.map((c) => ({
    id: c.id,
    label: `${c.country}, ${c.capital}`,
    center: [c.latitude, c.longitude] as [number, number],
    zoom: 11,
  })),
];

export function NightMapExperience() {
  const [aiRequest, setAiRequest] = useState<ContextualAiRequest | null>(null);
  const [selectedCityId, setSelectedCityId] = useState("toronto");
  const activeCity = cityOptions.find((c) => c.id === selectedCityId) ?? cityOptions[0];
  const isToronto = selectedCityId === "toronto";
  const [selectedNeighborhoodId, setSelectedNeighborhoodId] = useState("moss-park");
  const implementationProgress = 100;
  const [operationalLayersData, setOperationalLayersData] =
    useState<MapOperationalLayersResponse | null>(null);
  const [operationalLayersError, setOperationalLayersError] = useState<string | null>(null);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({
    temp: true,
    canopy: true,
    income: false,
    marginalization: true,
    building: false,
    ac: true,
    nhvi: true,
    alerts: true,
    coolingSites: true,
    shelterSites: true,
    windVectors: true,
    hotWinds: true,
    nasaEvents: true,
  });

  useEffect(() => {
    let mounted = true;

    const loadOperationalLayers = async () => {
      try {
        const response = await fetch("/api/map-operational-layers", {
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error(`Operational layers unavailable (HTTP ${response.status})`);
        }

        const payload = (await response.json()) as MapOperationalLayersResponse;

        if (!mounted) {
          return;
        }

        setOperationalLayersData(payload);
        setOperationalLayersError(null);
      } catch (error) {
        if (!mounted) {
          return;
        }

        setOperationalLayersError(
          error instanceof Error ? error.message : "Failed to load live operational map layers.",
        );
      }
    };

    void loadOperationalLayers();

    const intervalId = window.setInterval(() => {
      void loadOperationalLayers();
    }, 10 * 60 * 1000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const enrichedNeighborhoods = useMemo(() => {
    return neighborhoods.map((neighborhood) => {
      const breakdown = scoreNeighborhood(neighborhood);
      const projectedTemp = projectedNightMinC(neighborhood, implementationProgress);
      const coolingPotential = computePotentialCoolingC(neighborhood);

      return {
        neighborhood,
        breakdown,
        projectedTemp,
        coolingPotential,
      };
    });
  }, [implementationProgress]);

  const selected =
    enrichedNeighborhoods.find((entry) => entry.neighborhood.id === selectedNeighborhoodId) ??
    enrichedNeighborhoods[0];

  const recommendations = useMemo(
    () => buildRecommendations(selected.neighborhood),
    [selected.neighborhood],
  );

  const heatHotspots = useMemo(
    () =>
      enrichedNeighborhoods
        .filter((entry) => entry.projectedTemp >= 26)
        .sort((left, right) => right.projectedTemp - left.projectedTemp),
    [enrichedNeighborhoods],
  );

  const currentTemp = selected.neighborhood.nighttimeMinC;
  const reducedTemp = selected.projectedTemp;
  const reduction = Number((currentTemp - reducedTemp).toFixed(1));

  const localAlerts = operationalLayersData?.alerts ?? [];
  const coolingSites = operationalLayersData?.coolingSites ?? [];
  const shelterSites = operationalLayersData?.shelterSites ?? [];
  const windVectors = useMemo(
    () => operationalLayersData?.windVectors ?? [],
    [operationalLayersData],
  );
  const hotWindVectors = useMemo(
    () => windVectors.filter((vector) => vector.isHotWind),
    [windVectors],
  );
  const nasaEvents = useMemo(
    () => operationalLayersData?.nasaEvents ?? [],
    [operationalLayersData],
  );
  const nasaEventsWithPosition = useMemo(
    () => nasaEvents.filter(
      (event): event is LiveNasaEventOverlay & { position: [number, number] } => Boolean(event.position),
    ),
    [nasaEvents],
  );
  const nasaPower = operationalLayersData?.nasaPower ?? null;

  const nearestWindVector = useMemo(() => {
    if (windVectors.length === 0) {
      return null;
    }

    const [targetLat, targetLon] = selected.neighborhood.center;

    return windVectors.reduce<LiveWindVectorOverlay | null>((nearest, vector) => {
      const latDelta = vector.position[0] - targetLat;
      const lonDelta = vector.position[1] - targetLon;
      const distanceScore = latDelta * latDelta + lonDelta * lonDelta;

      if (!nearest) {
        return vector;
      }

      const nearestLatDelta = nearest.position[0] - targetLat;
      const nearestLonDelta = nearest.position[1] - targetLon;
      const nearestScore = nearestLatDelta * nearestLatDelta + nearestLonDelta * nearestLonDelta;

      return distanceScore < nearestScore ? vector : nearest;
    }, null);
  }, [selected.neighborhood.center, windVectors]);

  const mapAiContext = useMemo(
    () => ({
      selectedNeighborhood: {
        id: selected.neighborhood.id,
        name: selected.neighborhood.name,
        borough: selected.neighborhood.borough,
        nighttimeMinC: selected.neighborhood.nighttimeMinC,
        projectedNightMinC: selected.projectedTemp,
        nhviScore: selected.breakdown.score,
        canopyPct: selected.neighborhood.canopyPct,
        povertyPct: selected.neighborhood.povertyPct,
        acOwnershipPct: selected.neighborhood.acOwnershipPct,
      },
      implementationProgress,
      coolingReductionC: reduction,
      recommendations,
      operationalSummary: {
        alertCount: localAlerts.length,
        coolingSiteCount: coolingSites.length,
        shelterSiteCount: shelterSites.length,
        windVectorCount: windVectors.length,
        hotWindCount: hotWindVectors.length,
        nasaEventCount: nasaEvents.length,
      },
      nearestWindVector: nearestWindVector
        ? {
            speedKmh: nearestWindVector.speedKmh,
            directionDeg: nearestWindVector.directionDeg,
            temperatureC: nearestWindVector.temperatureC,
            isHotWind: nearestWindVector.isHotWind,
          }
        : null,
      nasaPower: nasaPower
        ? {
            observedAt: nasaPower.observedAt,
            temperatureC: nasaPower.temperatureC,
            windSpeedMs: nasaPower.windSpeedMs,
            relativeHumidityPct: nasaPower.relativeHumidityPct,
          }
        : null,
    }),
    [
      coolingSites.length,
      hotWindVectors.length,
      implementationProgress,
      localAlerts.length,
      nasaEvents.length,
      nasaPower,
      nearestWindVector,
      recommendations,
      reduction,
      selected,
      shelterSites.length,
      windVectors.length,
    ],
  );

  return (
    <main className="space-y-6 pb-16 pt-6 md:space-y-8 md:pt-8">
      <section className="grid items-start gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <article
          className="nb-card nb-card-glow space-y-4"
          onDoubleClick={() => {
            setAiRequest({
              mode: "map",
              title: "Map Signal Interpreter",
              subtitle: "Explains what current map overlays indicate and which actions are highest priority.",
              context: {
                ...mapAiContext,
                widgetType: "toronto-map-canvas",
                activeLayers: layers,
                selectedNeighborhoodId,
              },
              defaultQuestion:
                "Interpret this map state and recommend immediate, short-term, and medium-term actions for this neighborhood.",
              suggestions: [
                "Which overlays are driving the highest risk signal right now?",
                "How should teams prioritize alerts, cooling, and outreach tonight?",
                "Summarize this map in plain language for community partners.",
                "What uncertainty caveats should be included with this interpretation?",
              ],
              visualContextTargetId: "toronto-night-map-panel",
              visualContextLabel: "Toronto night heat map",
            });
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="nb-kicker">Interactive Vulnerability Atlas</p>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white md:text-4xl">
                {activeCity.label} — Night Heat Atlas
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={selectedCityId}
                onChange={(e) => setSelectedCityId(e.target.value)}
                className="rounded-xl border border-cyan-300/30 bg-slate-900/90 px-3 py-2 text-sm text-cyan-100 outline-none transition focus:border-cyan-400/60"
              >
                {cityOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <div className="rounded-xl border border-cyan-300/20 bg-cyan-400/10 px-3 py-2 text-xs text-cyan-100">
                {isToronto ? "Full implementation scenario" : "City overview"}
              </div>
            </div>
          </div>

          <p className="text-xs text-cyan-100/90">
            Double-click the map canvas or neighborhood analytics cards to open a contextual AI explanation drawer.
          </p>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-slate-950/65 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Current Night Min</p>
              <p className="mt-2 text-3xl font-semibold text-orange-200">{currentTemp.toFixed(1)}C</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-950/65 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">After Interventions</p>
              <p className="mt-2 text-3xl font-semibold text-cyan-200">{reducedTemp.toFixed(1)}C</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-slate-950/65 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Projected Cooling</p>
              <p className="mt-2 text-3xl font-semibold text-emerald-200">-{reduction.toFixed(1)}C</p>
            </div>
          </div>

          <div
            id="toronto-night-map-panel"
            className="relative rounded-3xl border border-white/10 bg-[#050911] p-2 shadow-[0_0_70px_rgba(14,165,233,0.14)]"
          >
            <MapContainer
              center={activeCity.center}
              zoom={activeCity.zoom}
              scrollWheelZoom
              className="h-[62vh] w-full rounded-[1.25rem] md:h-[68vh]"
            >
              <MapRecenter center={activeCity.center} zoom={activeCity.zoom} />
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO'
                url="https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png"
              />
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; CARTO'
                url="https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png"
                opacity={0.82}
              />

              {/* City center marker + boundary for ALL cities */}
              <Circle
                center={activeCity.center}
                radius={16500}
                pathOptions={{
                  color: "#e2e8f0",
                  weight: 2,
                  dashArray: "8 8",
                  fillOpacity: 0,
                }}
              >
                <Tooltip direction="top" offset={[0, -6]}>
                  <span className="text-xs font-semibold">{activeCity.label} focus boundary (~16.5 km)</span>
                </Tooltip>
              </Circle>

              <Circle
                center={activeCity.center}
                radius={5000}
                pathOptions={{
                  color: "#22d3ee",
                  weight: 1.2,
                  fillColor: "#22d3ee",
                  fillOpacity: 0.07,
                }}
              />

              <CircleMarker
                center={activeCity.center}
                radius={5}
                pathOptions={{
                  color: "#0f172a",
                  weight: 1.4,
                  fillColor: "#f8fafc",
                  fillOpacity: 1,
                }}
              >
                <Tooltip direction="top" offset={[0, -6]}>
                  <span className="text-xs font-semibold">{activeCity.label} center</span>
                </Tooltip>
              </CircleMarker>

              {/* Toronto-specific neighborhood overlays */}
              {isToronto && enrichedNeighborhoods.map((entry) => {
                const fillFromTemp = heatColor(entry.projectedTemp);
                const fillFromNhvi = nhviColor(entry.breakdown.score);
                const heatIntensity = clamp((entry.projectedTemp - 23.5) / 4.5, 0, 1);
                const fillColor =
                  layers.temp && layers.nhvi
                    ? interpolateColor(fillFromTemp, fillFromNhvi, 0.2)
                    : layers.nhvi
                      ? fillFromNhvi
                      : layers.temp
                        ? fillFromTemp
                        : "rgba(71, 85, 105, 0.7)";
                const isSelected = entry.neighborhood.id === selected.neighborhood.id;
                const fillOpacity = layers.temp ? 0.45 + heatIntensity * 0.33 : 0.67;

                return (
                  <Fragment key={entry.neighborhood.id}>
                    <Polygon
                      positions={entry.neighborhood.footprint}
                      pathOptions={{
                        color: isSelected ? "#f8fafc" : layers.marginalization && entry.neighborhood.historicalMarginalization ? "#a855f7" : "#1f2937",
                        weight: isSelected ? 2.7 : 1.3,
                        fillColor,
                        fillOpacity: isSelected ? 0.9 : fillOpacity,
                        dashArray:
                          layers.marginalization && entry.neighborhood.historicalMarginalization
                            ? "5 7"
                            : undefined,
                      }}
                      eventHandlers={{
                        click: () => setSelectedNeighborhoodId(entry.neighborhood.id),
                      }}
                    >
                      <Tooltip>
                        <div className="space-y-1">
                          <p className="font-semibold">{entry.neighborhood.name}</p>
                          <p>Night min: {entry.projectedTemp.toFixed(1)}C</p>
                          <p>NHVI: {entry.breakdown.score.toFixed(1)}</p>
                        </div>
                      </Tooltip>
                    </Polygon>

                    {layers.canopy && (
                      <CircleMarker
                        key={`${entry.neighborhood.id}-canopy`}
                        center={entry.neighborhood.center}
                        radius={3 + entry.neighborhood.canopyPct / 8}
                        pathOptions={{
                          color: "#22d3ee",
                          fillColor: "#34d399",
                          fillOpacity: 0.3,
                          weight: 1.2,
                        }}
                      />
                    )}

                    {layers.income && (
                      <CircleMarker
                        key={`${entry.neighborhood.id}-income`}
                        center={[entry.neighborhood.center[0] + 0.0034, entry.neighborhood.center[1]]}
                        radius={2.5 + entry.neighborhood.povertyPct / 9}
                        pathOptions={{
                          color: "#f472b6",
                          fillColor: "#f43f5e",
                          fillOpacity: 0.35,
                          weight: 1,
                        }}
                      />
                    )}

                    {layers.building && (
                      <CircleMarker
                        key={`${entry.neighborhood.id}-building`}
                        center={[entry.neighborhood.center[0] - 0.0032, entry.neighborhood.center[1] - 0.003]}
                        radius={2.5 + entry.neighborhood.buildingAgeYears / 25}
                        pathOptions={{
                          color: "#f59e0b",
                          fillColor: "#fb7185",
                          fillOpacity: 0.25,
                          weight: 1,
                        }}
                      />
                    )}

                    {layers.ac && (
                      <CircleMarker
                        key={`${entry.neighborhood.id}-ac`}
                        center={[entry.neighborhood.center[0] - 0.0012, entry.neighborhood.center[1] + 0.004]}
                        radius={2.5 + (100 - entry.neighborhood.acOwnershipPct) / 12}
                        pathOptions={{
                          color: "#7dd3fc",
                          fillColor: "#0ea5e9",
                          fillOpacity: 0.32,
                          weight: 1,
                        }}
                      />
                    )}
                  </Fragment>
                );
              })}

              {isToronto && layers.temp &&
                heatHotspots.map((entry) => (
                  <CircleMarker
                    key={`heat-hotspot-${entry.neighborhood.id}`}
                    center={entry.neighborhood.center}
                    radius={7}
                    pathOptions={{
                      color: "#ef4444",
                      fillColor: "#ef4444",
                      fillOpacity: 0.18,
                      weight: 1.9,
                      dashArray: "2 4",
                    }}
                  >
                    <Tooltip>
                      <div className="space-y-1">
                        <p className="font-semibold">Heat hotspot</p>
                        <p>{entry.neighborhood.name}</p>
                        <p>Projected night min: {entry.projectedTemp.toFixed(1)}C</p>
                      </div>
                    </Tooltip>
                  </CircleMarker>
                ))}

              {/* Non-Toronto: render full detailed neighborhoods from city data */}
              {!isToronto && (cityNeighborhoods[selectedCityId] ?? []).map((hood, idx) => {
                const heatNorm = Math.min(1, Math.max(0, (hood.nighttimeMinC - 20) / 14));
                const fillColor = heatNorm < 0.5
                  ? interpolateColor("#0ea5e9", "#f59e0b", heatNorm / 0.5)
                  : interpolateColor("#f59e0b", "#dc2626", (heatNorm - 0.5) / 0.5);
                const fillOpacity = 0.45 + heatNorm * 0.33;

                return (
                  <Fragment key={hood.id}>
                    <Polygon
                      positions={hood.footprint}
                      pathOptions={{
                        color: hood.historicalMarginalization ? "#a855f7" : "#1f2937",
                        weight: 1.3,
                        fillColor,
                        fillOpacity,
                        dashArray: hood.historicalMarginalization ? "5 7" : undefined,
                      }}
                    >
                      <Tooltip>
                        <div className="space-y-1">
                          <p className="font-semibold">{hood.name}</p>
                          <p>Night min: {hood.nighttimeMinC.toFixed(1)}C</p>
                          <p>Vulnerability: {hood.vulnerabilityScore}</p>
                          <p>District: {hood.district}</p>
                        </div>
                      </Tooltip>
                    </Polygon>

                    {/* Canopy marker */}
                    <CircleMarker
                      center={hood.center}
                      radius={3 + hood.canopyPct / 8}
                      pathOptions={{
                        color: "#22d3ee",
                        fillColor: "#34d399",
                        fillOpacity: 0.3,
                        weight: 1.2,
                      }}
                    />

                    {/* Poverty marker */}
                    <CircleMarker
                      center={[hood.center[0] + 0.006, hood.center[1]]}
                      radius={2.5 + hood.povertyPct / 9}
                      pathOptions={{
                        color: "#f472b6",
                        fillColor: "#f43f5e",
                        fillOpacity: 0.35,
                        weight: 1,
                      }}
                    />

                    {/* AC deficit marker */}
                    <CircleMarker
                      center={[hood.center[0] - 0.004, hood.center[1] + 0.006]}
                      radius={2.5 + (100 - hood.acOwnershipPct) / 12}
                      pathOptions={{
                        color: "#7dd3fc",
                        fillColor: "#0ea5e9",
                        fillOpacity: 0.32,
                        weight: 1,
                      }}
                    />

                    {/* Heat hotspot ring for vulnerable neighborhoods */}
                    {hood.vulnerabilityScore >= 75 && (
                      <CircleMarker
                        center={hood.center}
                        radius={8}
                        pathOptions={{
                          color: "#ef4444",
                          fillColor: "#ef4444",
                          fillOpacity: 0.18,
                          weight: 1.9,
                          dashArray: "2 4",
                        }}
                      >
                        <Tooltip>
                          <div className="space-y-1">
                            <p className="font-semibold">Heat hotspot</p>
                            <p>{hood.name}</p>
                            <p>Night min: {hood.nighttimeMinC.toFixed(1)}C</p>
                            <p>Vulnerability: {hood.vulnerabilityScore}/100</p>
                          </div>
                        </Tooltip>
                      </CircleMarker>
                    )}
                  </Fragment>
                );
              })}


              {layers.alerts &&
                localAlerts.flatMap((alert) =>
                  alert.polygons.map((polygon, index) => {
                    const style = getAlertStyle(alert.alertType);

                    return (
                      <Polygon
                        key={`${alert.id}-polygon-${index}`}
                        positions={polygon}
                        pathOptions={{
                          color: style.stroke,
                          fillColor: style.fill,
                          fillOpacity: style.fillOpacity,
                          weight: style.weight,
                          dashArray: "4 6",
                        }}
                      >
                        <Tooltip>
                          <div className="space-y-1">
                            <p className="font-semibold">{alert.title}</p>
                            <p>Type: {alert.alertType}</p>
                            {alert.area && <p>Area: {alert.area}</p>}
                            {alert.expiresAt && (
                              <p>Expires: {new Date(alert.expiresAt).toLocaleString("en-CA")}</p>
                            )}
                          </div>
                        </Tooltip>
                      </Polygon>
                    );
                  }),
                )}

              {layers.coolingSites &&
                coolingSites.map((site) => (
                  <CircleMarker
                    key={`cooling-site-${site.id}`}
                    center={site.position}
                    radius={4}
                    pathOptions={{
                      color: "#22d3ee",
                      fillColor: "#67e8f9",
                      fillOpacity: 0.85,
                      weight: 1.5,
                    }}
                  >
                    <Tooltip>
                      <div className="space-y-1">
                        <p className="font-semibold">{site.name}</p>
                        <p>{site.category}</p>
                        {site.address && <p>{site.address}</p>}
                      </div>
                    </Tooltip>
                  </CircleMarker>
                ))}

              {layers.shelterSites &&
                shelterSites.map((site) => (
                  <CircleMarker
                    key={`shelter-site-${site.id}`}
                    center={site.position}
                    radius={3.6}
                    pathOptions={{
                      color: "#f59e0b",
                      fillColor: "#fde68a",
                      fillOpacity: 0.82,
                      weight: 1.5,
                    }}
                  >
                    <Tooltip>
                      <div className="space-y-1">
                        <p className="font-semibold">{site.name}</p>
                        <p>{site.category}</p>
                        {site.address && <p>{site.address}</p>}
                      </div>
                    </Tooltip>
                  </CircleMarker>
                ))}

              {layers.windVectors &&
                windVectors.map((vector) => {
                  const flowToDeg = (vector.directionDeg + 180) % 360;
                  const endpoint = windFlowEndpoint(vector.position, vector.directionDeg, vector.speedKmh);
                  const arrowPosition: [number, number] = [
                    vector.position[0] + (endpoint[0] - vector.position[0]) * 0.72,
                    vector.position[1] + (endpoint[1] - vector.position[1]) * 0.72,
                  ];
                  const directionLabel = `${vector.directionDeg} deg ${directionToCardinal(vector.directionDeg)}`;
                  const flowLabel = `${flowToDeg.toFixed(0)} deg ${directionToCardinal(flowToDeg)}`;
                  const color = vector.isHotWind ? "#fb7185" : "#60a5fa";

                  return (
                    <Fragment key={`wind-vector-${vector.id}`}>
                      <Polyline
                        positions={[vector.position, endpoint]}
                        pathOptions={{
                          color,
                          weight: vector.isHotWind ? 3.1 : 2.2,
                          opacity: vector.isHotWind ? 0.98 : 0.78,
                          dashArray: vector.isHotWind ? "3 5" : "6 6",
                        }}
                      >
                        <Tooltip>
                          <div className="space-y-1">
                            <p className="font-semibold">Wind vector</p>
                            <p>Speed: {vector.speedKmh.toFixed(1)} km/h</p>
                            <p>From: {directionLabel}</p>
                            <p>Flow direction: {flowLabel}</p>
                            {typeof vector.temperatureC === "number" && (
                              <p>Air temp: {vector.temperatureC.toFixed(1)}C</p>
                            )}
                            {vector.observedAt && (
                              <p>Observed: {new Date(vector.observedAt).toLocaleString("en-CA")}</p>
                            )}
                            {vector.isHotWind && <p className="text-rose-200">Hot-wind threshold reached</p>}
                          </div>
                        </Tooltip>
                      </Polyline>

                      <Marker
                        position={arrowPosition}
                        icon={buildWindArrowIcon(flowToDeg, vector.isHotWind ? "#fb7185" : "#7dd3fc")}
                      />

                      {vector.isHotWind && (
                        <CircleMarker
                          center={endpoint}
                          radius={3.3}
                          pathOptions={{
                            color,
                            fillColor: "#f97316",
                            fillOpacity: 0.92,
                            weight: 1.1,
                          }}
                        />
                      )}
                    </Fragment>
                  );
                })}

              {layers.hotWinds &&
                hotWindVectors.map((vector) => (
                  <CircleMarker
                    key={`hot-wind-${vector.id}`}
                    center={vector.position}
                    radius={6}
                    pathOptions={{
                      color: "#f97316",
                      fillColor: "#fb7185",
                      fillOpacity: 0.4,
                      weight: 1.7,
                      dashArray: "3 5",
                    }}
                  >
                    <Tooltip>
                      <div className="space-y-1">
                        <p className="font-semibold">Hot-wind hotspot</p>
                        <p>Speed: {vector.speedKmh.toFixed(1)} km/h</p>
                        {typeof vector.temperatureC === "number" && (
                          <p>Temp: {vector.temperatureC.toFixed(1)}C</p>
                        )}
                      </div>
                    </Tooltip>
                  </CircleMarker>
                ))}

              {layers.nasaEvents &&
                nasaEventsWithPosition.map((event) => {
                  const style = getNasaEventStyle(event.category);

                  return (
                    <CircleMarker
                      key={`nasa-event-${event.id}`}
                      center={event.position}
                      radius={4.2}
                      pathOptions={{
                        color: style.stroke,
                        fillColor: style.fill,
                        fillOpacity: 0.78,
                        weight: 1.4,
                      }}
                    >
                      <Tooltip>
                        <div className="space-y-1">
                          <p className="font-semibold">{event.title}</p>
                          <p>Category: {event.category}</p>
                          <p>Status: {event.status}</p>
                          {event.updatedAt && (
                            <p>Updated: {new Date(event.updatedAt).toLocaleString("en-CA")}</p>
                          )}
                        </div>
                      </Tooltip>
                    </CircleMarker>
                  );
                })}
            </MapContainer>

            <div className="pointer-events-none absolute left-4 top-4 max-w-[240px] rounded-xl border border-white/15 bg-slate-950/80 p-3 text-[11px] text-slate-100 shadow-[0_0_30px_rgba(15,23,42,0.55)] backdrop-blur-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300">Map legend</p>
              <p className="mt-2 text-slate-200">Heat intensity (neighborhood fill)</p>
              <div className="mt-1 h-2 rounded-full bg-gradient-to-r from-sky-400 via-amber-300 to-red-500" />
              <div className="mt-1 flex items-center justify-between text-[10px] text-slate-300">
                <span>Cooler &lt;24C</span>
                <span>24-26C</span>
                <span>Hot &gt;26C</span>
              </div>
              <p className="mt-3 text-slate-200">Wind flow</p>
              <p className="text-slate-300">Dashed lines and arrowheads show where air is moving toward.</p>
              <p className="mt-2 text-slate-200">Toronto target area</p>
              <p className="text-slate-300">White dashed ring marks the city focus boundary; white dot marks the center.</p>
            </div>

            <div className="grid gap-2 p-3 text-xs text-slate-200 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-lg border border-red-300/25 bg-red-500/10 px-2.5 py-2">
                <p className="inline-flex items-center gap-1.5 font-medium text-red-100">
                  <Flame size={12} /> Heat intensity
                </p>
                <p className="mt-1 text-slate-300">Redder zones indicate hotter projected nighttime conditions.</p>
              </div>
              <div className="rounded-lg border border-sky-300/25 bg-sky-400/10 px-2.5 py-2">
                <p className="inline-flex items-center gap-1.5 font-medium text-sky-100">
                  <Compass size={12} /> Wind vectors
                </p>
                <p className="mt-1 text-slate-300">Arrowheads show flow direction (where air is moving toward).</p>
              </div>
              <div className="rounded-lg border border-orange-300/25 bg-orange-400/10 px-2.5 py-2">
                <p className="inline-flex items-center gap-1.5 font-medium text-orange-100">
                  <Flame size={12} /> Hot winds
                </p>
                <p className="mt-1 text-slate-300">Highlighted where warm air and stronger winds overlap.</p>
              </div>
              <div className="rounded-lg border border-violet-300/25 bg-violet-500/10 px-2.5 py-2">
                <p className="inline-flex items-center gap-1.5 font-medium text-violet-100">
                  <Satellite size={12} /> NASA hazards
                </p>
                <p className="mt-1 text-slate-300">EONET events bring regional context around Toronto conditions.</p>
              </div>
            </div>
          </div>
        </article>

        <aside className="space-y-4">
          <article className="nb-card space-y-4">
            <div className="flex items-center gap-2 text-slate-200">
              <Layers size={16} className="text-cyan-300" />
              <h2 className="font-display text-xl font-semibold text-white">Layer Controls</h2>
            </div>
            <div className="space-y-2">
              {layerLabels.map((layer) => (
                <label
                  key={layer.key}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-slate-200"
                >
                  <span>{layer.label}</span>
                  <input
                    type="checkbox"
                    checked={layers[layer.key]}
                    onChange={(event) => {
                      setLayers((current) => ({
                        ...current,
                        [layer.key]: event.target.checked,
                      }));
                    }}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
              ))}
            </div>
          </article>

          <article className="nb-card space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Live Operational Layers</p>
                <h2 className="font-display text-xl font-semibold text-white">Alert, Wind, and Response Network</h2>
              </div>
              <AlertTriangle size={18} className="text-orange-200" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-200 md:grid-cols-5">
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400">Alerts</p>
                <p className="mt-1 text-base font-semibold text-orange-100">{localAlerts.length}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400">Cooling</p>
                <p className="mt-1 text-base font-semibold text-cyan-100">{coolingSites.length}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400">Shelter</p>
                <p className="mt-1 text-base font-semibold text-amber-100">{shelterSites.length}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400">Wind Vectors</p>
                <p className="mt-1 text-base font-semibold text-sky-100">{windVectors.length}</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400">NASA Events</p>
                <p className="mt-1 text-base font-semibold text-violet-100">{nasaEvents.length}</p>
              </div>
            </div>

            {operationalLayersData && (
              <p className="text-[11px] text-slate-400">
                Synced {new Date(operationalLayersData.generatedAt).toLocaleString("en-CA")}
              </p>
            )}

            {operationalLayersError && (
              <p className="rounded-lg border border-red-300/35 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                {operationalLayersError}
              </p>
            )}
          </article>

          <article
            className="nb-card space-y-4"
            onDoubleClick={() => {
              setAiRequest({
                mode: "map",
                title: "Neighborhood Diagnostics Assistant",
                subtitle: "Translates the selected neighborhood profile into practical next steps.",
                context: {
                  ...mapAiContext,
                  widgetType: "selected-neighborhood-card",
                  selectedNeighborhood: selected.neighborhood,
                  recommendations,
                },
                defaultQuestion:
                  "Interpret this selected-neighborhood panel and recommend the most effective immediate and medium-term interventions.",
                suggestions: [
                  "What are the strongest drivers of this neighborhood's risk?",
                  "Which interventions should come first and why?",
                  "How should teams communicate this profile to residents?",
                  "What confidence limits should be acknowledged?",
                ],
              });
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Selected Neighborhood</p>
                <h2 className="font-display text-2xl font-semibold text-white">{selected.neighborhood.name}</h2>
                <p className="text-sm text-slate-400">{selected.neighborhood.borough}</p>
              </div>
              <RiskPill score={selected.breakdown.score} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-xs text-slate-400">NHVI Score</p>
                <p className="mt-1 text-xl font-semibold text-white">{selected.breakdown.score.toFixed(1)}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <p className="text-xs text-slate-400">Cooling Potential</p>
                <p className="mt-1 text-xl font-semibold text-cyan-200">
                  {selected.coolingPotential.toFixed(1)}C
                </p>
              </div>
            </div>

            <div className="space-y-2 text-sm text-slate-200">
              <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <Gauge size={14} className="text-orange-300" /> Nighttime Min
                </span>
                <span>{selected.neighborhood.nighttimeMinC.toFixed(1)}C</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <Leaf size={14} className="text-emerald-300" /> Tree Canopy
                </span>
                <span>{selected.neighborhood.canopyPct.toFixed(0)}%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <DollarSign size={14} className="text-violet-300" /> Poverty Rate
                </span>
                <span>{selected.neighborhood.povertyPct.toFixed(0)}%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <Building2 size={14} className="text-amber-300" /> Building Age
                </span>
                <span>{selected.neighborhood.buildingAgeYears.toFixed(0)} years</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <Snowflake size={14} className="text-cyan-300" /> AC Ownership
                </span>
                <span>{selected.neighborhood.acOwnershipPct.toFixed(0)}%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2">
                <span className="inline-flex items-center gap-2 text-slate-300">
                  <Users size={14} className="text-fuchsia-300" /> Marginalization
                </span>
                <span>{selected.neighborhood.marginalizationScore.toFixed(0)}/100</span>
              </div>
              {nearestWindVector && (
                <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2">
                  <span className="inline-flex items-center gap-2 text-slate-300">
                    <Wind size={14} className="text-sky-300" /> Local Wind
                  </span>
                  <span>
                    {nearestWindVector.speedKmh.toFixed(1)} km/h from {directionToCardinal(nearestWindVector.directionDeg)}
                  </span>
                </div>
              )}
              {nasaPower && (
                <div className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2">
                  <span className="inline-flex items-center gap-2 text-slate-300">
                    <Satellite size={14} className="text-violet-300" /> NASA POWER
                  </span>
                  <span>
                    {typeof nasaPower.temperatureC === "number" ? `${nasaPower.temperatureC.toFixed(1)}C` : "n/a"}
                    {" / "}
                    {typeof nasaPower.windSpeedMs === "number"
                      ? `${(nasaPower.windSpeedMs * 3.6).toFixed(1)} km/h`
                      : "n/a"}
                  </span>
                </div>
              )}
            </div>

            {nasaPower?.observedAt && (
              <p className="text-xs text-slate-400">
                NASA POWER sample time: {new Date(nasaPower.observedAt).toLocaleString("en-CA")}
              </p>
            )}

            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Auto-Recommended Interventions</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-200">
                {recommendations.map((recommendation) => (
                  <li key={recommendation} className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
                    {recommendation}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-violet-300/20 bg-violet-500/10 p-3 text-sm text-violet-100">
              <p className="font-semibold">Justice Signal</p>
              <p className="mt-1 leading-relaxed text-violet-100/90">
                Historic marginalization boundaries align strongly with higher NHVI and reduced nighttime recovery.
              </p>
            </div>

          </article>

        </aside>
      </section>

      <ContextualAiDrawer request={aiRequest} onClose={() => setAiRequest(null)} />
    </main>
  );
}
