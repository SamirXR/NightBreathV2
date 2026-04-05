export type Coordinates = [number, number];

export type TimelineTier =
  | "Immediate"
  | "Short-Term"
  | "Seasonal"
  | "Medium-Term"
  | "Long-Term"
  | "Infrastructure";

export type RiskTier = "Low Risk" | "Moderate" | "High Risk" | "Critical";

export interface NeighborhoodBaseData {
  id: string;
  name: string;
  borough: string;
  center: Coordinates;
  nighttimeMinC: number;
  canopyPct: number;
  povertyPct: number;
  elderlyPct: number;
  medianIncomeK: number;
  buildingAgeYears: number;
  housingQuality: number;
  acOwnershipPct: number;
  albedo: number;
  marginalizationScore: number;
  historicalMarginalization: boolean;
  trendSensitivity: number;
  notes: string;
}

export interface Neighborhood extends NeighborhoodBaseData {
  footprint: Coordinates[];
}

export interface NhviBreakdown {
  neighborhoodId: string;
  NighttimeTemp: number;
  CanopyDeficit: number;
  BuildingAge: number;
  PovertyRate: number;
  ElderlyPop: number;
  ACDeficit: number;
  SurfaceAlbedo: number;
  score: number;
}

export interface Intervention {
  id: string;
  name: string;
  timeline: TimelineTier;
  description: string;
  coolingImpactC: [number, number];
  costLabel: string;
  costPerUnit: number;
  equityImpact: 1 | 2 | 3 | 4 | 5;
  complexity: 1 | 2 | 3 | 4 | 5;
  scientificBasis: string;
  indigenousKnowledge: boolean;
  twoEyedSeeing: string;
}

export interface ScienceCitation {
  id: string;
  label: string;
  source: string;
  url: string;
  note: string;
}

export interface TrendPoint {
  year: number;
  value: number;
}
