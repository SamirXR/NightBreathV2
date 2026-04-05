import { interventions, timelineOrder } from "@/lib/data/interventions";
import { Intervention, RiskTier } from "@/lib/types";

export interface PlannedIntervention extends Intervention {
  phase: number;
  incremental: number;
  cumulative: number;
}

function averageCooling(intervention: Intervention): number {
  return (intervention.coolingImpactC[0] + intervention.coolingImpactC[1]) / 2;
}

export function planByTier(tier: RiskTier): string[] {
  if (tier === "Low Risk") {
    return [
      "cool-sleep-guidance",
      "strategic-tree-planting",
      "persian-badgir",
      "ventilation-corridor-redesign",
    ];
  }

  if (tier === "Moderate") {
    return [
      "cool-sleep-guidance",
      "cool-roof-coatings",
      "strategic-tree-planting",
      "persian-badgir",
      "radiative-cooling-panels",
      "ventilation-corridor-redesign",
    ];
  }

  if (tier === "High Risk") {
    return [
      "mutual-aid-checkins",
      "cool-sleep-guidance",
      "aboriginal-thermal-reading",
      "cool-roof-coatings",
      "strategic-tree-planting",
      "persian-badgir",
      "radiative-cooling-panels",
      "ventilation-corridor-redesign",
      "phase-change-envelopes",
    ];
  }

  return [
    "mutual-aid-checkins",
    "cool-sleep-guidance",
    "aboriginal-thermal-reading",
    "cool-roof-coatings",
    "strategic-tree-planting",
    "persian-badgir",
    "north-african-courtyard",
    "radiative-cooling-panels",
    "ventilation-corridor-redesign",
    "indian-stepwell-refuge",
    "phase-change-envelopes",
  ];
}

export function buildInterventionPlan(tier: RiskTier): PlannedIntervention[] {
  const ids = planByTier(tier);

  const ordered = ids
    .map((id) => interventions.find((intervention) => intervention.id === id))
    .filter((item): item is Intervention => Boolean(item))
    .sort((left, right) => timelineOrder.indexOf(left.timeline) - timelineOrder.indexOf(right.timeline));

  return ordered.reduce<PlannedIntervention[]>((accumulator, intervention, index) => {
    const previousCumulative = accumulator[index - 1]?.cumulative ?? 0;
    const avg = averageCooling(intervention);
    const diminishingFactor = Math.max(0.42, 1 - previousCumulative / 18);
    const incremental = Number((avg * diminishingFactor * 0.7).toFixed(1));
    const cumulative = Number((previousCumulative + incremental).toFixed(1));

    return [
      ...accumulator,
      {
        ...intervention,
        phase: index + 1,
        incremental,
        cumulative,
      },
    ];
  }, []);
}
