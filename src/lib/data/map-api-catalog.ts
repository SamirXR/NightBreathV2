export type MapApiStage = "Live" | "Next Sprint" | "Strategic";

export interface MapApiCatalogItem {
  id: string;
  provider: string;
  layer: string;
  coverage: string;
  updateCadence: string;
  authModel: string;
  costModel: string;
  stage: MapApiStage;
  integrationValue: string;
  docsUrl: string;
}

export interface ProfessionalUpgradeItem {
  id: string;
  title: string;
  timeline: string;
  detail: string;
}

export const mapApiCatalog: MapApiCatalogItem[] = [
  {
    id: "open-meteo",
    provider: "Open-Meteo",
    layer: "Current weather, humidity, and wind overlays",
    coverage: "Global, city to regional",
    updateCadence: "Every 15 to 60 minutes",
    authModel: "No key for free tier; API key for commercial customer endpoints",
    costModel: "Free non-commercial with limits; paid commercial plans",
    stage: "Live",
    integrationValue:
      "Feeds thermal stress layers and is already aligned with your pulse scoring model.",
    docsUrl: "https://open-meteo.com/en/docs",
  },
  {
    id: "eccc-geomet",
    provider: "ECCC GeoMet",
    layer: "Canadian weather alerts, radar, and forecast grids",
    coverage: "Canada",
    updateCadence: "Near real-time",
    authModel: "Anonymous open data OGC/API endpoints",
    costModel: "Free",
    stage: "Next Sprint",
    integrationValue:
      "Adds official Environment and Climate Change Canada alert polygons to map risk context.",
    docsUrl: "https://eccc-msc.github.io/open-data/msc-geomet/readme_en/",
  },
  {
    id: "open-meteo-air-quality",
    provider: "Open-Meteo Air Quality",
    layer: "Modeled PM2.5, ozone, and AQI overlays",
    coverage: "Global, point-to-regional",
    updateCadence: "Hourly model updates",
    authModel: "No key required for standard endpoints",
    costModel: "Free non-commercial with documented limits",
    stage: "Live",
    integrationValue:
      "Provides keyless air-quality diagnostics that are reliable for live demos and production health checks.",
    docsUrl: "https://open-meteo.com/en/docs/air-quality-api",
  },
  {
    id: "nasa-eonet",
    provider: "NASA EONET",
    layer: "Live natural hazards and event footprints",
    coverage: "Global, event-level",
    updateCadence: "Near real-time event feed",
    authModel: "No key required for public API",
    costModel: "Free",
    stage: "Live",
    integrationValue:
      "Adds NASA-curated hazard context (wildfires, severe storms, heat-related events) that can be layered over local vulnerability maps.",
    docsUrl: "https://eonet.gsfc.nasa.gov/docs/v3",
  },
  {
    id: "nasa-power",
    provider: "NASA POWER",
    layer: "Hourly satellite-derived temperature, humidity, and wind",
    coverage: "Global point and regional grids",
    updateCadence: "Hourly/daily time-series availability",
    authModel: "No key required for standard endpoint use",
    costModel: "Free",
    stage: "Next Sprint",
    integrationValue:
      "Improves model explainability by adding physically grounded climate reanalysis signals for heat and wind calibration.",
    docsUrl: "https://power.larc.nasa.gov/docs/services/api/",
  },
  {
    id: "toronto-open-data",
    provider: "Toronto Open Data",
    layer: "Cooling centres, tree canopy, and vulnerable facility layers",
    coverage: "Toronto",
    updateCadence: "Dataset-specific",
    authModel: "Public CKAN Action API for read access",
    costModel: "Free",
    stage: "Next Sprint",
    integrationValue:
      "Portal datasets are exposed through CKAN action endpoints, letting you add city assets directly into intervention planning.",
    docsUrl: "https://open.toronto.ca/docs/",
  },
  {
    id: "statscan-wds",
    provider: "Statistics Canada WDS",
    layer: "Census socioeconomic indicators for equity overlays",
    coverage: "Canada",
    updateCadence: "Business-day releases and table-dependent frequencies",
    authModel: "No key required; REST over HTTPS",
    costModel: "Free",
    stage: "Strategic",
    integrationValue:
      "Strengthens justice scoring with official demographic and deprivation measures, with documented request-rate limits.",
    docsUrl: "https://www.statcan.gc.ca/en/developers/wds",
  },
];

export const professionalUpgradeBacklog: ProfessionalUpgradeItem[] = [
  {
    id: "source-health",
    title: "Source health monitor",
    timeline: "1 to 2 days",
    detail:
      "Add provider uptime, latency, and freshness badges so judges can trust operational readiness.",
  },
  {
    id: "layer-composer",
    title: "Scenario layer composer",
    timeline: "2 to 4 days",
    detail:
      "Allow users to save and share map layer presets such as Overnight Emergency and Equity Focus.",
  },
  {
    id: "city-comparison",
    title: "Cross-city playback",
    timeline: "3 to 5 days",
    detail:
      "Animate historic hot-night episodes and compare intervention outcomes city to city.",
  },
];
