# NightBreath

Climate change kills at night. Who gets to sleep cool is a justice question.

NightBreath is a climate intelligence prototype for neighborhood-scale nocturnal heat resilience. It maps how nighttime heat vulnerability tracks historical marginalization and delivers phased, equity-first interventions from mutual aid to cooling infrastructure.

---

## Table of Contents

- [Why NightBreath](#why-nightbreath)
- [Core Experiences](#core-experiences)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Live Data Sources](#live-data-sources)
- [Environment Variables](#environment-variables)
- [NHVI Methodology](#nhvi-methodology)
- [Four-Lens Framework](#four-lens-framework)
- [90-Day Pilot Plan](#90-day-pilot-plan)
- [Risks and Mitigations](#risks-and-mitigations)
- [Scientific Anchors](#scientific-anchors)
- [Deployment](#deployment)

---

## Why NightBreath

| Dimension | Traditional Dashboards | NightBreath |
|:---|:---|:---|
| Primary Goal | Displaying raw data | Action-oriented, hyper-local insights |
| Equity Lens | General maps | Hardcoded equity and justice tracking |
| Knowledge Base | Standard scientific datasets | Built for Two-Eyed Seeing validation |
| Implementation | Leaves users asking "What now?" | Generates implementable action plans |
| Systems Thinking | Isolated data points | Highlights systemic trade-offs and risks |
| Temporal Focus | Daytime averages | Night-first life-safety design |

---

## Core Experiences

| # | Module | Route | Description |
|:--|:---|:---|:---|
| 1 | Landing Page | `/` | Crisis framing, navigation, four-lens overview |
| 2 | Night Signals | `/nightbreath` | NASA POWER + Open-Meteo day-vs-night trends, GIBS overlays, EONET ticker |
| 3 | Canada Pulse | `/pulse` | Real-time thermal stress across top 10 Canadian cities |
| 4 | Night Heat Map | `/map` | Neighborhood vulnerability with ECCC alerts, cooling/shelter layers |
| 5 | NHVI Dashboard | `/dashboard` | Risk decomposition, radar charts, equity-gap tracking, trend viz |
| 6 | Cooling Toolkit | `/toolkit` | Filterable interventions, phased roadmap generator, cooling projections |
| 7 | PDF Briefs | (export) | One-page briefs with metrics, recommendations, confidence caveats |

---

## Tech Stack

| Layer | Technology | Purpose |
|:---|:---|:---|
| Framework | Next.js 16 (App Router, TypeScript) | Server/client rendering, API routes |
| Styling | Tailwind CSS v4 + design tokens | Responsive, accessible UI |
| Visualization | Recharts | Charts, trends, radar diagrams |
| Cartography | React Leaflet | Interactive maps with layer controls |
| Animation | Framer Motion | Narrative transitions |
| Icons | Lucide React | Iconography |
| Fetching | SWR | Client-side polling and caching |
| Validation | Zod | API payload validation |
| Dates | date-fns | Event/date formatting |
| PDF | jsPDF | One-page brief generation |

Wind vectors use custom trigonometry to map compass bearings to CSS rotation:

```
theta_css = (theta_compass - 90) mod 360
```

---

## Project Structure

```
src/
  app/
    page.tsx                            # Landing page
    nightbreath/                        # Night Signals experience
    pulse/                              # Canada Pulse experience
    map/                                # Night Heat Map experience
    dashboard/                          # NHVI Dashboard experience
    toolkit/                            # Cooling Toolkit experience
    api/
      canada-pulse/route.ts             # Real-time top-10 Canada pulse
      map-data-program/route.ts         # Provider health diagnostics
      map-operational-layers/route.ts   # Alerts + cooling + shelter overlays
      nightbreath/route.ts              # NASA/Open-Meteo aggregated dataset
      eonet/route.ts                    # Live EONET events
  components/                           # UI and experience components
  lib/
    data/                               # Mock datasets and citations
    nhvi.ts                             # NHVI scoring, tiering, trends
    nightbreath/                        # NASA/Open-Meteo adapters and types
    pdf/                                # PDF export utility
```

---

## Getting Started

```bash
git clone https://github.com/your-org/nightbreath.git
cd nightbreath
npm install
cp .env.example .env.local   # optional
npm run dev                   # runs at http://localhost:3000
```

Validate:

```bash
npm run lint
npm run build
```

---

## API Reference

Five internal routes. No API keys required for local development.

### GET /api/canada-pulse

Real-time thermal stress for top 10 Canadian cities via Open-Meteo.

| Param | Type | Required | Description |
|:---|:---|:---|:---|
| `fresh` | query | No | Set to `1` to bypass cache |

Returns error (not fallback data) if upstream is unavailable. Uses `Cache-Control: no-store`.

### GET /api/map-data-program

Runtime health check for all upstream providers.

| Provider | Source |
|:---|:---|
| Open-Meteo Weather | open-meteo.com |
| Open-Meteo Air Quality | open-meteo.com |
| ECCC GeoMet | eccc-msc.github.io |
| Toronto CKAN | ckan0.cf.opendata.inter.prod-toronto.ca |
| Statistics Canada WDS | statcan.gc.ca |
| NASA EONET | eonet.gsfc.nasa.gov |
| NASA POWER | power.larc.nasa.gov |

Emits diagnostics to stdout. Optionally POSTs to `MAP_TELEMETRY_WEBHOOK_URL`.

### GET /api/map-operational-layers

Aggregates ECCC weather alerts + Toronto cooling centre and shelter GeoJSON overlays. Bounding box configurable via `MAP_ALERTS_BBOX`.

### GET /api/nightbreath

Aggregated NASA POWER + Open-Meteo archive dataset. Cached with `s-maxage=3600`.

### GET /api/eonet

Live NASA EONET natural events. Client auto-refreshes every 5 minutes.

---

## Live Data Sources

| Source | URL | Usage |
|:---|:---|:---|
| Open-Meteo Forecast | https://open-meteo.com/en/docs | Weather for Canada Pulse |
| Open-Meteo Air Quality | https://open-meteo.com/en/docs/air-quality-api | AQI for Canada Pulse |
| Open-Meteo Archive | https://open-meteo.com/en/docs/historical-weather-api | Trends for Night Signals |
| ECCC GeoMet | https://eccc-msc.github.io/open-data/msc-geomet/readme_en/ | Alerts and overlays |
| Toronto Open Data | https://open.toronto.ca/docs/ | Cooling centres, shelters, boundaries |
| Toronto CKAN API | https://ckan0.cf.opendata.inter.prod-toronto.ca/api/3/action/ | Programmatic dataset access |
| Statistics Canada WDS | https://www.statcan.gc.ca/en/developers/wds | Demographics and census |
| NASA POWER | https://power.larc.nasa.gov/docs/services/api/ | Solar and meteorological data |
| NASA EONET | https://eonet.gsfc.nasa.gov/docs/v3 | Global natural events |
| NASA CMR | https://cmr.earthdata.nasa.gov/search/site/docs/search/api.html | MODIS LST metadata |
| NASA GIBS WMTS | https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml | Satellite tile overlays |

---

## Environment Variables

All optional. Sensible defaults are built in.

| Variable | Default | Description |
|:---|:---|:---|
| `MAP_LAYER_TIMEOUT_MS` | `9000` | Map layer fetch timeout (ms) |
| `MAP_ALERTS_BBOX` | `-80.2,43.2,-78.8,44.1` | ECCC alert bounding box |
| `MAP_TELEMETRY_WEBHOOK_URL` | -- | External observability endpoint |
| `MAP_TELEMETRY_BEARER_TOKEN` | -- | Auth token for telemetry delivery |
| `MAP_TELEMETRY_TIMEOUT_MS` | -- | Telemetry webhook timeout |

---

## NHVI Methodology

The Nighttime Heat Vulnerability Index is a composite of seven weighted inputs:

| Component | Description |
|:---|:---|
| Nighttime Temperature | Sustained overnight thermal load |
| Canopy Deficit | Lack of tree cover and shade |
| Building Age | Poor insulation and heat retention |
| Poverty Rate | Income-linked cooling barriers |
| Elderly Population | Age-related heat sensitivity |
| AC Deficit | Households without air conditioning |
| Surface Albedo | Ground reflectivity (lower = more heat) |

Logic in `src/lib/nhvi.ts`. The Equity Gap metric quantifies disparity between highest and lowest risk zones.

---

## Four-Lens Framework

| Lens | Implementation |
|:---|:---|
| Equity and Justice | Prioritizes high-burden neighborhoods for first-response allocation. Tracks distribution fairness as a measurable outcome. |
| Practical | 90-day pilot with week-one actions and quarter-end scaling decisions. Includes PDF briefs and operational overlays. |
| Two-Eyed Seeing | Indigenous-informed cooling knowledge treated as co-equal with technical evidence. Evidence Governance architecture cross-references sources. |
| Systems Approach | Evaluates cross-system effects: housing pressure, energy demand, biodiversity, governance capacity. Trade-off Watchlist surfaces unintended impacts. |

---

## 90-Day Pilot Plan

Targets a 16.5km radius over Toronto.

| Phase | Days | Key Activities |
|:---|:---|:---|
| Baseline | 0-30 | Establish operations cell, validate risk assumptions, finalize sensor API hooks, publish baselines |
| Sprint | 31-60 | Deploy low-cost interventions in highest-risk zones, launch beta overlay, run community UX sessions |
| Evaluate | 61-90 | Compare outcomes to baseline, synthesize feedback, publish insights report, produce 12-month roadmap |

---

## Risks and Mitigations

| Risk | Mitigation |
|:---|:---|
| Displacement from upgrades | Pair cooling investments with anti-displacement safeguards |
| Data overconfidence | Include confidence and freshness metadata in every recommendation |
| Single-metric bias | Require trade-off review before medium/long-term investments |
| Capacity bottlenecks | Define decision rights early across operations, policy, community |

---

## Scientific Anchors

| Reference | Relevance |
|:---|:---|
| Zhao et al. 2014 | Urban heat island and nighttime warming patterns |
| Murage et al. 2017 | Heat mortality and nocturnal exposure risk |
| Heaviside et al. 2017 | Urban climate modeling and health impacts |
| Mora et al. 2017 | Global deadly heat and exposure thresholds |
| NASA ECOSTRESS | Nighttime land surface temperature validation |

---

## Data Notes

- Includes scientifically plausible mock data for 26 Toronto neighborhoods shaped to reflect known UHI patterns and equity gradients
- Operational concept prototype designed for policy conversation and continuous data integration
- Open-Meteo free tier has non-commercial usage constraints

---

## Deployment

Recommended: Vercel

```bash
npm run build
```

Deploy via Vercel CLI or Git integration at https://vercel.com/new.

---

## Who Benefits

| Stakeholder | Value |
|:---|:---|
| Frontline residents | Identification of unsafe-night exposure in their neighborhoods |
| Public health teams | Near-term response decisions with live thermal data |
| City infrastructure teams | Adaptation investment planning with equity scoring |
| Community organizations | Outreach coordination, cooling access, mutual aid logistics |
# NightBreathV2
