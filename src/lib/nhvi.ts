import { Neighborhood, NhviBreakdown, RiskTier, TrendPoint } from "@/lib/types";

export const nhviWeights = {
  NighttimeTemp: 0.27,
  CanopyDeficit: 0.18,
  BuildingAge: 0.14,
  PovertyRate: 0.16,
  ElderlyPop: 0.08,
  ACDeficit: 0.12,
  SurfaceAlbedo: 0.05,
} as const;

const componentOrder: Array<keyof typeof nhviWeights> = [
  "NighttimeTemp",
  "CanopyDeficit",
  "BuildingAge",
  "PovertyRate",
  "ElderlyPop",
  "ACDeficit",
  "SurfaceAlbedo",
];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalize(value: number, min: number, max: number): number {
  if (max <= min) {
    return 0;
  }

  return clamp(((value - min) / (max - min)) * 100, 0, 100);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function scoreNeighborhood(neighborhood: Neighborhood): NhviBreakdown {
  const NighttimeTemp = normalize(neighborhood.nighttimeMinC, 21.5, 28.5);
  const CanopyDeficit = 100 - neighborhood.canopyPct;
  const BuildingAge = normalize(neighborhood.buildingAgeYears, 24, 80);
  const PovertyRate = normalize(neighborhood.povertyPct, 4, 35);
  const ElderlyPop = normalize(neighborhood.elderlyPct, 8, 24);
  const ACDeficit = 100 - neighborhood.acOwnershipPct;
  const SurfaceAlbedo = normalize(0.35 - neighborhood.albedo, 0.01, 0.25);

  const weightedScore =
    NighttimeTemp * nhviWeights.NighttimeTemp +
    CanopyDeficit * nhviWeights.CanopyDeficit +
    BuildingAge * nhviWeights.BuildingAge +
    PovertyRate * nhviWeights.PovertyRate +
    ElderlyPop * nhviWeights.ElderlyPop +
    ACDeficit * nhviWeights.ACDeficit +
    SurfaceAlbedo * nhviWeights.SurfaceAlbedo;

  return {
    neighborhoodId: neighborhood.id,
    NighttimeTemp: round1(NighttimeTemp),
    CanopyDeficit: round1(CanopyDeficit),
    BuildingAge: round1(BuildingAge),
    PovertyRate: round1(PovertyRate),
    ElderlyPop: round1(ElderlyPop),
    ACDeficit: round1(ACDeficit),
    SurfaceAlbedo: round1(SurfaceAlbedo),
    score: round1(weightedScore),
  };
}

export function getRiskTier(score: number): RiskTier {
  if (score <= 25) {
    return "Low Risk";
  }

  if (score <= 50) {
    return "Moderate";
  }

  if (score <= 75) {
    return "High Risk";
  }

  return "Critical";
}

export function getRiskTierMeta(tier: RiskTier): {
  band: string;
  accent: string;
  pulse: boolean;
} {
  if (tier === "Low Risk") {
    return { band: "0-25", accent: "var(--cool-500)", pulse: false };
  }

  if (tier === "Moderate") {
    return { band: "26-50", accent: "var(--warn-400)", pulse: false };
  }

  if (tier === "High Risk") {
    return { band: "51-75", accent: "var(--heat-500)", pulse: false };
  }

  return { band: "76-100", accent: "var(--heat-700)", pulse: true };
}

export function computePotentialCoolingC(neighborhood: Neighborhood): number {
  const canopyOpportunity = (100 - neighborhood.canopyPct) * 0.035;
  const albedoOpportunity = (0.32 - neighborhood.albedo) * 7.5;
  const socialPriorityBoost = normalize(neighborhood.povertyPct, 5, 35) * 0.02;
  const acOpportunity = (100 - neighborhood.acOwnershipPct) * 0.02;
  const baseline = 1.4;

  return round1(
    clamp(
      baseline + canopyOpportunity + albedoOpportunity + socialPriorityBoost + acOpportunity,
      2.5,
      9.5,
    ),
  );
}

export function projectedNightMinC(
  neighborhood: Neighborhood,
  implementationProgress: number,
): number {
  const potential = computePotentialCoolingC(neighborhood);
  const progressFactor = clamp(implementationProgress, 0, 100) / 100;

  return round1(neighborhood.nighttimeMinC - potential * progressFactor);
}

export function scoreAllNeighborhoods(neighborhoods: Neighborhood[]): Array<{
  neighborhood: Neighborhood;
  breakdown: NhviBreakdown;
  tier: RiskTier;
}> {
  return neighborhoods
    .map((neighborhood) => {
      const breakdown = scoreNeighborhood(neighborhood);
      return {
        neighborhood,
        breakdown,
        tier: getRiskTier(breakdown.score),
      };
    })
    .sort((left, right) => right.breakdown.score - left.breakdown.score);
}

export function getTopNhviDrivers(breakdown: NhviBreakdown, topCount = 3): string[] {
  return componentOrder
    .map((component) => ({
      component,
      score: breakdown[component],
    }))
    .sort((left, right) => right.score - left.score)
    .slice(0, topCount)
    .map(({ component }) => component);
}

export function computeEquityGap(neighborhoods: Neighborhood[]): number {
  const ranked = scoreAllNeighborhoods(neighborhoods);
  const highest = ranked[0]?.breakdown.score ?? 0;
  const lowest = ranked[ranked.length - 1]?.breakdown.score ?? 0;

  return round1(highest - lowest);
}

export function buildTrendSeries(
  neighborhood: Neighborhood,
  startYear = 2006,
  endYear = 2026,
): TrendPoint[] {
  const breakdown = scoreNeighborhood(neighborhood);
  const currentScore = breakdown.score;
  const baselineScore = clamp(
    currentScore - (15 + neighborhood.trendSensitivity * 6),
    8,
    currentScore,
  );
  const totalYears = Math.max(1, endYear - startYear);

  return Array.from({ length: totalYears + 1 }, (_, index) => {
    const year = startYear + index;
    const progress = index / totalYears;
    const accelerated = Math.pow(progress, 1.55 + neighborhood.trendSensitivity * 0.12);
    const value = baselineScore + (currentScore - baselineScore) * accelerated;

    return {
      year,
      value: round1(value),
    };
  });
}
