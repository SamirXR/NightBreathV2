import { Intervention } from "@/lib/types";

export const interventions: Intervention[] = [
  {
    id: "mutual-aid-checkins",
    name: "Night Check-In Mutual Aid Network",
    timeline: "Immediate",
    description:
      "Volunteer phone and door-knock check-ins for seniors, medically vulnerable residents, and isolated tenants during hot nights.",
    coolingImpactC: [0.5, 1.2],
    costLabel: "Near-zero operational cost",
    costPerUnit: 0.2,
    equityImpact: 5,
    complexity: 1,
    scientificBasis:
      "Nocturnal mortality spikes are reduced when exposure hours are shortened and emergency response is accelerated.",
    indigenousKnowledge: false,
    twoEyedSeeing:
      "Centers relational care and collective responsibility, aligning social resilience with formal public-health protocols.",
  },
  {
    id: "cool-sleep-guidance",
    name: "Cool Sleep Protocol",
    timeline: "Immediate",
    description:
      "Guidance on coolest room selection, pre-sleep hydration, evaporative wet-sheet methods, and fan-window timing for heat dump.",
    coolingImpactC: [2, 4],
    costLabel: "Near-zero household cost",
    costPerUnit: 0.4,
    equityImpact: 5,
    complexity: 1,
    scientificBasis:
      "Behavioral thermoregulation can reduce perceived body heat load and improve overnight recovery.",
    indigenousKnowledge: false,
    twoEyedSeeing:
      "Combines modern public-health guidance with long-standing household adaptation practices shared across cultures.",
  },
  {
    id: "cool-roof-coatings",
    name: "Cool Roof Coatings",
    timeline: "Short-Term",
    description:
      "Apply high-albedo reflective coating on vulnerable low-rise and tower roofs to reduce roof heat storage.",
    coolingImpactC: [2, 5],
    costLabel: "$1-5 per m2",
    costPerUnit: 3,
    equityImpact: 4,
    complexity: 2,
    scientificBasis:
      "Raising surface reflectance reduces absorbed shortwave radiation and lowers evening sensible heat release.",
    indigenousKnowledge: false,
    twoEyedSeeing:
      "Pairs engineered materials with local occupant knowledge about where heat accumulates indoors at night.",
  },
  {
    id: "strategic-tree-planting",
    name: "Strategic Night-Cooling Tree Planting",
    timeline: "Seasonal",
    description:
      "Target high-evapotranspiration species and canopy gaps that align with nighttime pedestrian and bedroom exposure hotspots.",
    coolingImpactC: [3, 8],
    costLabel: "$250-900 per tree with care",
    costPerUnit: 420,
    equityImpact: 5,
    complexity: 3,
    scientificBasis:
      "Canopy shade and evapotranspiration lower daytime storage and support cooler nocturnal boundary-layer conditions.",
    indigenousKnowledge: false,
    twoEyedSeeing:
      "Urban forestry design should be co-planned with local ecological knowledge and community stewardship practices.",
  },
  {
    id: "radiative-cooling-panels",
    name: "Radiative Cooling Panels",
    timeline: "Medium-Term",
    description:
      "Install passive materials tuned to the 8-13 um atmospheric window to radiate heat to space after sunset.",
    coolingImpactC: [5, 10],
    costLabel: "Emerging, falling-cost technology",
    costPerUnit: 125,
    equityImpact: 4,
    complexity: 4,
    scientificBasis:
      "Selective emissivity coatings can drive sub-ambient cooling under favorable sky conditions.",
    indigenousKnowledge: false,
    twoEyedSeeing:
      "High-tech envelope upgrades complement low-tech passive traditions rather than replacing them.",
  },
  {
    id: "ventilation-corridor-redesign",
    name: "Night Ventilation Corridor Redesign",
    timeline: "Long-Term",
    description:
      "Urban form and street-section redesign to preserve cool-air pathways from waterfront and park systems into dense blocks.",
    coolingImpactC: [2.5, 6],
    costLabel: "Policy + capital planning",
    costPerUnit: 300,
    equityImpact: 5,
    complexity: 5,
    scientificBasis:
      "Airflow corridors and reduced roughness barriers improve nighttime advection of cooler air masses.",
    indigenousKnowledge: false,
    twoEyedSeeing:
      "Treats the city as a living landscape, integrating community observations of nightly winds with CFD planning tools.",
  },
  {
    id: "phase-change-envelopes",
    name: "Phase-Change Building Envelopes",
    timeline: "Infrastructure",
    description:
      "Integrate latent-heat materials in walls and roofs to absorb daytime peaks and flatten overnight indoor temperatures.",
    coolingImpactC: [1.5, 4],
    costLabel: "Medium-high retrofit cost",
    costPerUnit: 210,
    equityImpact: 4,
    complexity: 5,
    scientificBasis:
      "Phase-change materials buffer indoor maxima and delay thermal transfer into occupied nighttime periods.",
    indigenousKnowledge: false,
    twoEyedSeeing:
      "Supports long-term retrofit pathways while preserving culturally responsive passive cooling approaches.",
  },
  {
    id: "persian-badgir",
    name: "Persian Badgir Wind Catchers",
    timeline: "Medium-Term",
    description:
      "Vertical wind towers capture higher-altitude breezes and drive stack-ventilation cooling into occupied spaces at night.",
    coolingImpactC: [3, 7],
    costLabel: "Moderate retrofit / new-build cost",
    costPerUnit: 95,
    equityImpact: 4,
    complexity: 3,
    scientificBasis:
      "Validated passive airflow engineering with measurable indoor temperature and ventilation gains.",
    indigenousKnowledge: true,
    twoEyedSeeing:
      "Positions Persian architectural science as co-equal with modern building physics under a Two-Eyed Seeing model.",
  },
  {
    id: "north-african-courtyard",
    name: "North African Courtyard Cooling",
    timeline: "Long-Term",
    description:
      "Courtyard geometry supports nocturnal radiative cooling and cool-air pooling that moderates adjacent indoor temperatures.",
    coolingImpactC: [2, 6],
    costLabel: "Design-led redevelopment",
    costPerUnit: 140,
    equityImpact: 4,
    complexity: 4,
    scientificBasis:
      "Radiative exchange and sheltered convective regimes are well-characterized in courtyard thermal studies.",
    indigenousKnowledge: true,
    twoEyedSeeing:
      "Uses vernacular architecture as advanced climate-responsive engineering, not heritage ornament.",
  },
  {
    id: "indian-stepwell-refuge",
    name: "Indian Stepwell Thermal Refuge",
    timeline: "Infrastructure",
    description:
      "Create earth-coupled cool refuge spaces inspired by stepwell thermal buffering for severe nighttime heat events.",
    coolingImpactC: [4, 9],
    costLabel: "High-capital public infrastructure",
    costPerUnit: 360,
    equityImpact: 5,
    complexity: 5,
    scientificBasis:
      "Subsurface thermal inertia provides stable low-variance temperatures across heat extremes.",
    indigenousKnowledge: true,
    twoEyedSeeing:
      "Brings long-tested South Asian thermal refuge design into contemporary resilience infrastructure planning.",
  },
  {
    id: "aboriginal-thermal-reading",
    name: "Aboriginal Thermal Landscape Reading",
    timeline: "Immediate",
    description:
      "Apply traditional knowledge of landform, vegetation, and airflow to identify safest sleeping locations and nightly movement.",
    coolingImpactC: [1, 3],
    costLabel: "Community knowledge mobilization",
    costPerUnit: 0.6,
    equityImpact: 5,
    complexity: 2,
    scientificBasis:
      "Microclimate-aware siting improves heat exposure outcomes when integrated with local weather data.",
    indigenousKnowledge: true,
    twoEyedSeeing:
      "Explicitly treats Indigenous ecological intelligence and western meteorology as equal decision systems.",
  },
];

export const timelineOrder = [
  "Immediate",
  "Short-Term",
  "Seasonal",
  "Medium-Term",
  "Long-Term",
  "Infrastructure",
] as const;
