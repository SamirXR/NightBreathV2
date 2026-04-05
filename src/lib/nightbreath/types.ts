export type CityPoint = {
  name: string;
  latitude: number;
  longitude: number;
};

export type MonthlyTemperaturePoint = {
  year: number;
  month: number;
  key: string;
  nightMinC: number;
  dayMaxC: number;
  meanC: number;
};

export type DailyTemperaturePoint = {
  date: string;
  minC: number;
  maxC: number;
  apparentMinC?: number;
  apparentMaxC?: number;
};

export type DailyMoisturePoint = {
  date: string;
  dewPointC: number;
  wetBulbC: number;
  humidityPct: number;
  windSpeedMs: number;
  solarKwhM2: number;
};

export type HourlyHeatwavePoint = {
  timestamp: string;
  temperatureC: number;
  apparentTemperatureC: number;
  humidityPct: number;
};

export type YearlyTrendPoint = {
  year: number;
  summerNightMinC: number;
  summerDayMaxC: number;
  annualNightMinC: number;
  annualDayMaxC: number;
  nightsOver20C: number;
  nightsOver25C: number;
  nightsOver30C: number;
};

export type HeatwaveNightSummary = {
  night: string;
  minTemperatureC: number;
  avgTemperatureC: number;
  avgHumidityPct: number;
  minApparentC: number;
  unsafeNight: boolean;
};

export type NeighborhoodProfile = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  canopyShare: number;
  acAccessShare: number;
  imperviousShare: number;
  redliningLegacy: number;
  justiceNote: string;
};

export type NeighborhoodInsight = NeighborhoodProfile & {
  baselineSummerNightMinC: number;
  currentSummerNightMinC: number;
  warmingSince2000C: number;
  modeledExposureNightC: number;
  vulnerabilityScore: number;
};

export type GlobalEvent = {
  id: string;
  title: string;
  category: string;
  occurredAt: string;
  source: string;
  link: string;
  latitude: number | null;
  longitude: number | null;
  magnitude: string | null;
};

export type NasaGibsLayer = {
  id: string;
  label: string;
  layerId: string;
  description: string;
};

export type SourceStatus = {
  id: string;
  label: string;
  url: string;
  live: boolean;
  notes: string;
};

export type Intervention = {
  horizon: "Now" | "This Season" | "1-3 Years" | "3-10 Years";
  title: string;
  impact: string;
  equityLens: string;
  costBand: "$" | "$$" | "$$$";
};

export type NightbreathMetrics = {
  nightTrendPerDecadeC: number;
  dayTrendPerDecadeC: number;
  trendRatio: number;
  latestYear: number;
  nightsAbove25CLastYear: number;
  longestDangerousStreakLastYear: number;
  medianWetBulbSummerC: number;
  privilegedVsVulnerableGapC: number;
};

export type NightbreathDataset = {
  generatedAt: string;
  defaultGibsDate: string;
  city: CityPoint;
  monthlySeries: MonthlyTemperaturePoint[];
  yearlySeries: YearlyTrendPoint[];
  heatwaveHourlySeries: HourlyHeatwavePoint[];
  heatwaveNightSummaries: HeatwaveNightSummary[];
  neighborhoodInsights: NeighborhoodInsight[];
  climatology: {
    monthlyNightMinC: Record<string, number>;
    monthlyDayMaxC: Record<string, number>;
    monthlyHumidityPct: Record<string, number>;
  };
  metrics: NightbreathMetrics;
  globalEvents: GlobalEvent[];
  gibsLayers: NasaGibsLayer[];
  interventions: Intervention[];
  sourceStatus: SourceStatus[];
  cmrGranules: {
    collection: string;
    sample: Array<{
      id: string;
      title: string;
      updated: string;
    }>;
  };
};
