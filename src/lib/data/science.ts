import { ScienceCitation } from "@/lib/types";

export const scienceCitations: ScienceCitation[] = [
  {
    id: "zhao-2014",
    label: "Zhao et al. 2014",
    source: "Environmental Research Letters",
    url: "https://doi.org/10.1088/1748-9326/9/11/114002",
    note: "Global evidence that nighttime warming is outpacing daytime warming in many urbanized regions.",
  },
  {
    id: "murage-2017",
    label: "Murage et al. 2017",
    source: "Epidemiology",
    url: "https://doi.org/10.1097/EDE.0000000000000677",
    note: "Heat-related mortality burden concentrates in overnight and early morning windows.",
  },
  {
    id: "heaviside-2017",
    label: "Heaviside et al. 2017",
    source: "Nature Climate Change",
    url: "https://doi.org/10.1038/nclimate3416",
    note: "Urban heat island amplification contributes materially to excess heat mortality.",
  },
  {
    id: "mora-2017",
    label: "Mora et al. 2017",
    source: "Nature Climate Change",
    url: "https://doi.org/10.1038/nclimate3322",
    note: "Deadly heat thresholds emerge when high temperature and humidity persist without nighttime recovery.",
  },
  {
    id: "ecostress",
    label: "NASA ECOSTRESS Nighttime Thermal",
    source: "NASA JPL",
    url: "https://ecostress.jpl.nasa.gov/",
    note: "Thermal remote sensing confirms strong intra-urban nighttime temperature contrast.",
  },
  {
    id: "toronto-open-data",
    label: "Toronto Open Data",
    source: "City of Toronto",
    url: "https://open.toronto.ca/",
    note: "Neighborhood, canopy, housing, and demographic fields informed mock-data structure and ranges.",
  },
];
