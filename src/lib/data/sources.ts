import { canadaTop10Methodology } from "@/lib/data/canada-top10";
import { mapApiCatalog } from "@/lib/data/map-api-catalog";
import { scienceCitations } from "@/lib/data/science";

export interface SourceUsage {
  page: string;
  href: string;
  feature: string;
}

export interface SourceEntry {
  id: string;
  title: string;
  provider: string;
  url: string;
  note: string;
  status: "Live" | "Reference" | "Planned";
  usedIn: SourceUsage[];
}

export interface SourceSection {
  id: string;
  title: string;
  description: string;
  entries: SourceEntry[];
}

const usageByApiId: Record<string, SourceUsage[]> = {
  "open-meteo": [
    {
      page: "Pulse",
      href: "/pulse",
      feature: "Real-time weather inputs for thermal stress scoring across Canada.",
    },
    {
      page: "Night Signals",
      href: "/nightbreath",
      feature: "Historical daily and hourly temperature reconstruction.",
    },
    {
      page: "Map",
      href: "/map",
      feature: "Wind vectors and hot-wind overlays.",
    },
  ],
  "open-meteo-air-quality": [
    {
      page: "Pulse",
      href: "/pulse",
      feature: "AQI, PM2.5, PM10, ozone, and NO2 signals for city risk ranking.",
    },
  ],
  "nasa-eonet": [
    {
      page: "Night Signals",
      href: "/nightbreath",
      feature: "Global climate event stream used in the live hazard ticker.",
    },
    {
      page: "Map",
      href: "/map",
      feature: "Regional hazard context layer for local heat analysis.",
    },
  ],
  "nasa-power": [
    {
      page: "Night Signals",
      href: "/nightbreath",
      feature: "Monthly, daily, and climatology series for trend and moisture diagnostics.",
    },
    {
      page: "Map",
      href: "/map",
      feature: "Operational sample for live wind/temperature context.",
    },
  ],
  "toronto-open-data": [
    {
      page: "Map",
      href: "/map",
      feature: "Cooling spaces and shelter service operational overlays.",
    },
  ],
  "eccc-geomet": [
    {
      page: "Map",
      href: "/map",
      feature: "Planned integration for official Environment Canada alert polygons.",
    },
  ],
  "statscan-wds": [
    {
      page: "Map",
      href: "/map",
      feature: "Strategic census enrichment for future equity layers.",
    },
    {
      page: "Dashboard",
      href: "/dashboard",
      feature: "Strategic future enrichment for socioeconomic diagnostics.",
    },
  ],
};

const scientificEntries: SourceEntry[] = scienceCitations.map((citation) => ({
  id: `science-${citation.id}`,
  title: citation.label,
  provider: citation.source,
  url: citation.url,
  note: citation.note,
  status: "Reference",
  usedIn: [
    {
      page: "Home",
      href: "/",
      feature: "Evidence framing for the platform narrative and crisis signals.",
    },
    {
      page: "Dashboard",
      href: "/dashboard",
      feature: "Evidence anchors for NHVI interpretation and risk storytelling.",
    },
  ],
}));

const mapOperationalEntries: SourceEntry[] = mapApiCatalog.map((source) => ({
  id: `api-${source.id}`,
  title: source.layer,
  provider: source.provider,
  url: source.docsUrl,
  note: source.integrationValue,
  status: source.stage === "Live" ? "Live" : "Planned",
  usedIn: usageByApiId[source.id] ?? [
    {
      page: "Map",
      href: "/map",
      feature: "Operational and roadmap source for map program maturity.",
    },
  ],
}));

const signalsExclusiveEntries: SourceEntry[] = [
  {
    id: "nasa-gibs-wmts",
    title: "NASA GIBS WMTS",
    provider: "NASA EOSDIS GIBS",
    url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml",
    note: "Satellite layer capabilities that power Night Signals map overlays.",
    status: "Live",
    usedIn: [
      {
        page: "Night Signals",
        href: "/nightbreath",
        feature: "NASA layer stack used for nighttime temperature and vegetation context.",
      },
    ],
  },
  {
    id: "nasa-cmr-granules",
    title: "NASA CMR Granules (MOD11A1)",
    provider: "NASA CMR",
    url: "https://cmr.earthdata.nasa.gov/search/granules.json?short_name=MOD11A1&version=061&page_size=4&sort_key=-start_date",
    note: "Metadata feed used to validate ingestion freshness for thermal products.",
    status: "Live",
    usedIn: [
      {
        page: "Sources",
        href: "/sources",
        feature: "Centralized evidence panel for recent MODIS thermal granule updates.",
      },
    ],
  },
  {
    id: "nasa-sedac-reference",
    title: "NASA SEDAC Urban Heat Island Collection",
    provider: "NASA SEDAC",
    url: "https://sedac.ciesin.columbia.edu/",
    note: "Methodology reference for urban heat and justice framing in the Night Signals model.",
    status: "Reference",
    usedIn: [
      {
        page: "Night Signals",
        href: "/nightbreath",
        feature: "Methodology context for heat inequity interpretation.",
      },
    ],
  },
];

const methodologyEntries: SourceEntry[] = [
  {
    id: "canada-top10-methodology",
    title: canadaTop10Methodology.label,
    provider: "Statistics Canada",
    url: canadaTop10Methodology.sourceUrl,
    note: canadaTop10Methodology.source,
    status: "Reference",
    usedIn: [
      {
        page: "Pulse",
        href: "/pulse",
        feature: "Defines the top-10 population-centre monitoring frame.",
      },
    ],
  },
];

export const sourceSections: SourceSection[] = [
  {
    id: "scientific-evidence",
    title: "Scientific Evidence",
    description:
      "Peer-reviewed and institutional evidence used to frame risk, mortality timing, and heat-justice rationale.",
    entries: scientificEntries,
  },
  {
    id: "live-and-operational",
    title: "Live and Operational Data",
    description:
      "APIs and satellite feeds powering live pulse, signals, and map layers, including planned expansion items.",
    entries: [...mapOperationalEntries, ...signalsExclusiveEntries],
  },
  {
    id: "methodology-and-ranking",
    title: "Methodology and Ranking Inputs",
    description:
      "Reference datasets used for scope, ranking boundaries, and interpretation context.",
    entries: methodologyEntries,
  },
];
