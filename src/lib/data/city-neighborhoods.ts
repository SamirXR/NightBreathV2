/**
 * Synthetic neighborhood-level data for each global top-10 city.
 * Modeled after the Toronto neighborhood structure so the map can
 * render the same detailed overlays (polygons, canopy, heat hotspots, etc.)
 * for every city in the atlas.
 */

export interface CityNeighborhood {
  id: string;
  name: string;
  district: string;
  center: [number, number];
  nighttimeMinC: number;
  canopyPct: number;
  povertyPct: number;
  acOwnershipPct: number;
  buildingAgeYears: number;
  vulnerabilityScore: number;
  historicalMarginalization: boolean;
  footprint: [number, number][];
}

function buildFootprint(center: [number, number], seed: number): [number, number][] {
  const [lat, lng] = center;
  const latR = 0.012 + (seed % 3) * 0.003;
  const lngR = 0.014 + (seed % 4) * 0.004;
  return [
    [lat + latR, lng],
    [lat + latR * 0.48, lng + lngR],
    [lat - latR * 0.5, lng + lngR * 0.92],
    [lat - latR, lng - lngR * 0.18],
    [lat - latR * 0.2, lng - lngR],
    [lat + latR * 0.72, lng - lngR * 0.7],
  ];
}

const rawCityNeighborhoods: Record<string, Omit<CityNeighborhood, "footprint">[]> = {
  tokyo: [
    { id: "shinjuku", name: "Shinjuku", district: "Central Tokyo", center: [35.6938, 139.7034], nighttimeMinC: 29.2, canopyPct: 8, povertyPct: 12, acOwnershipPct: 92, buildingAgeYears: 45, vulnerabilityScore: 62, historicalMarginalization: false },
    { id: "adachi", name: "Adachi", district: "Northern Tokyo", center: [35.7756, 139.8046], nighttimeMinC: 30.1, canopyPct: 11, povertyPct: 22, acOwnershipPct: 78, buildingAgeYears: 52, vulnerabilityScore: 78, historicalMarginalization: true },
    { id: "edogawa", name: "Edogawa", district: "Eastern Tokyo", center: [35.7068, 139.8684], nighttimeMinC: 29.8, canopyPct: 14, povertyPct: 19, acOwnershipPct: 80, buildingAgeYears: 48, vulnerabilityScore: 72, historicalMarginalization: true },
    { id: "setagaya", name: "Setagaya", district: "Western Tokyo", center: [35.6462, 139.6532], nighttimeMinC: 27.8, canopyPct: 22, povertyPct: 8, acOwnershipPct: 90, buildingAgeYears: 38, vulnerabilityScore: 42, historicalMarginalization: false },
    { id: "sumida", name: "Sumida", district: "Central Tokyo", center: [35.7107, 139.8013], nighttimeMinC: 30.4, canopyPct: 6, povertyPct: 18, acOwnershipPct: 82, buildingAgeYears: 58, vulnerabilityScore: 76, historicalMarginalization: true },
    { id: "nerima", name: "Nerima", district: "Northern Tokyo", center: [35.7355, 139.6517], nighttimeMinC: 28.4, canopyPct: 19, povertyPct: 11, acOwnershipPct: 86, buildingAgeYears: 42, vulnerabilityScore: 48, historicalMarginalization: false },
  ],
  delhi: [
    { id: "chandni-chowk", name: "Chandni Chowk", district: "Old Delhi", center: [28.6564, 77.2311], nighttimeMinC: 33.2, canopyPct: 4, povertyPct: 42, acOwnershipPct: 18, buildingAgeYears: 120, vulnerabilityScore: 95, historicalMarginalization: true },
    { id: "shahdara", name: "Shahdara", district: "East Delhi", center: [28.6741, 77.2932], nighttimeMinC: 32.8, canopyPct: 7, povertyPct: 38, acOwnershipPct: 22, buildingAgeYears: 55, vulnerabilityScore: 91, historicalMarginalization: true },
    { id: "dwarka", name: "Dwarka", district: "Southwest Delhi", center: [28.5921, 77.0460], nighttimeMinC: 30.1, canopyPct: 15, povertyPct: 14, acOwnershipPct: 65, buildingAgeYears: 20, vulnerabilityScore: 52, historicalMarginalization: false },
    { id: "najafgarh", name: "Najafgarh", district: "West Delhi", center: [28.6094, 76.9799], nighttimeMinC: 31.5, canopyPct: 10, povertyPct: 34, acOwnershipPct: 28, buildingAgeYears: 45, vulnerabilityScore: 84, historicalMarginalization: true },
    { id: "saket", name: "Saket", district: "South Delhi", center: [28.5244, 77.2066], nighttimeMinC: 29.8, canopyPct: 20, povertyPct: 9, acOwnershipPct: 78, buildingAgeYears: 30, vulnerabilityScore: 38, historicalMarginalization: false },
    { id: "rohini", name: "Rohini", district: "North Delhi", center: [28.7321, 77.1186], nighttimeMinC: 31.2, canopyPct: 12, povertyPct: 24, acOwnershipPct: 45, buildingAgeYears: 35, vulnerabilityScore: 68, historicalMarginalization: false },
  ],
  shanghai: [
    { id: "huangpu", name: "Huangpu", district: "Central Shanghai", center: [31.2311, 121.4690], nighttimeMinC: 30.5, canopyPct: 7, povertyPct: 10, acOwnershipPct: 88, buildingAgeYears: 60, vulnerabilityScore: 58, historicalMarginalization: false },
    { id: "yangpu", name: "Yangpu", district: "Northeast Shanghai", center: [31.2793, 121.5264], nighttimeMinC: 30.8, canopyPct: 9, povertyPct: 18, acOwnershipPct: 75, buildingAgeYears: 55, vulnerabilityScore: 72, historicalMarginalization: true },
    { id: "putuo", name: "Putuo", district: "Northwest Shanghai", center: [31.2527, 121.3960], nighttimeMinC: 30.2, canopyPct: 12, povertyPct: 16, acOwnershipPct: 80, buildingAgeYears: 48, vulnerabilityScore: 64, historicalMarginalization: false },
    { id: "minhang", name: "Minhang", district: "Southwest Shanghai", center: [31.1122, 121.3816], nighttimeMinC: 29.4, canopyPct: 18, povertyPct: 12, acOwnershipPct: 84, buildingAgeYears: 25, vulnerabilityScore: 46, historicalMarginalization: false },
    { id: "baoshan", name: "Baoshan", district: "Northern Shanghai", center: [31.3980, 121.4891], nighttimeMinC: 30.9, canopyPct: 10, povertyPct: 22, acOwnershipPct: 70, buildingAgeYears: 50, vulnerabilityScore: 74, historicalMarginalization: true },
    { id: "pudong-south", name: "Pudong South", district: "Eastern Shanghai", center: [31.1594, 121.5442], nighttimeMinC: 29.1, canopyPct: 16, povertyPct: 8, acOwnershipPct: 90, buildingAgeYears: 15, vulnerabilityScore: 36, historicalMarginalization: false },
  ],
  "sao-paulo": [
    { id: "se", name: "Sé", district: "Centro", center: [-23.5505, -46.6333], nighttimeMinC: 24.8, canopyPct: 5, povertyPct: 35, acOwnershipPct: 20, buildingAgeYears: 75, vulnerabilityScore: 88, historicalMarginalization: true },
    { id: "brasilandia", name: "Brasilândia", district: "North Zone", center: [-23.4751, -46.6870], nighttimeMinC: 25.2, canopyPct: 14, povertyPct: 42, acOwnershipPct: 12, buildingAgeYears: 40, vulnerabilityScore: 92, historicalMarginalization: true },
    { id: "pinheiros", name: "Pinheiros", district: "West Zone", center: [-23.5614, -46.6913], nighttimeMinC: 23.1, canopyPct: 24, povertyPct: 6, acOwnershipPct: 72, buildingAgeYears: 35, vulnerabilityScore: 32, historicalMarginalization: false },
    { id: "cidade-tiradentes", name: "Cidade Tiradentes", district: "East Zone", center: [-23.5918, -46.3879], nighttimeMinC: 25.6, canopyPct: 10, povertyPct: 48, acOwnershipPct: 8, buildingAgeYears: 30, vulnerabilityScore: 95, historicalMarginalization: true },
    { id: "campo-limpo", name: "Campo Limpo", district: "South Zone", center: [-23.6458, -46.7583], nighttimeMinC: 24.4, canopyPct: 16, povertyPct: 32, acOwnershipPct: 15, buildingAgeYears: 38, vulnerabilityScore: 82, historicalMarginalization: true },
    { id: "moema", name: "Moema", district: "South-Central", center: [-23.6031, -46.6697], nighttimeMinC: 22.8, canopyPct: 28, povertyPct: 4, acOwnershipPct: 85, buildingAgeYears: 32, vulnerabilityScore: 28, historicalMarginalization: false },
  ],
  "mexico-city": [
    { id: "iztapalapa", name: "Iztapalapa", district: "Eastern CDMX", center: [19.3575, -99.0911], nighttimeMinC: 20.8, canopyPct: 6, povertyPct: 42, acOwnershipPct: 10, buildingAgeYears: 48, vulnerabilityScore: 90, historicalMarginalization: true },
    { id: "gustavo-madero", name: "Gustavo A. Madero", district: "Northern CDMX", center: [19.4826, -99.1181], nighttimeMinC: 20.2, canopyPct: 8, povertyPct: 35, acOwnershipPct: 14, buildingAgeYears: 55, vulnerabilityScore: 84, historicalMarginalization: true },
    { id: "coyoacan", name: "Coyoacán", district: "Southern CDMX", center: [19.3467, -99.1617], nighttimeMinC: 18.5, canopyPct: 26, povertyPct: 12, acOwnershipPct: 45, buildingAgeYears: 60, vulnerabilityScore: 48, historicalMarginalization: false },
    { id: "miguel-hidalgo", name: "Miguel Hidalgo", district: "Western CDMX", center: [19.4342, -99.2036], nighttimeMinC: 17.8, canopyPct: 30, povertyPct: 8, acOwnershipPct: 58, buildingAgeYears: 50, vulnerabilityScore: 34, historicalMarginalization: false },
    { id: "tlahuac", name: "Tláhuac", district: "Southeast CDMX", center: [19.2795, -99.0028], nighttimeMinC: 21.1, canopyPct: 12, povertyPct: 38, acOwnershipPct: 8, buildingAgeYears: 35, vulnerabilityScore: 86, historicalMarginalization: true },
    { id: "cuauhtemoc", name: "Cuauhtémoc", district: "Central CDMX", center: [19.4360, -99.1471], nighttimeMinC: 19.6, canopyPct: 10, povertyPct: 20, acOwnershipPct: 30, buildingAgeYears: 72, vulnerabilityScore: 62, historicalMarginalization: false },
  ],
  cairo: [
    { id: "bulaq", name: "Bulaq", district: "Central Cairo", center: [30.0565, 31.2310], nighttimeMinC: 31.8, canopyPct: 3, povertyPct: 45, acOwnershipPct: 15, buildingAgeYears: 90, vulnerabilityScore: 94, historicalMarginalization: true },
    { id: "shubra", name: "Shubra El-Kheima", district: "Northern Cairo", center: [30.1237, 31.2427], nighttimeMinC: 32.2, canopyPct: 5, povertyPct: 40, acOwnershipPct: 18, buildingAgeYears: 55, vulnerabilityScore: 90, historicalMarginalization: true },
    { id: "maadi", name: "Maadi", district: "Southern Cairo", center: [29.9626, 31.2579], nighttimeMinC: 29.5, canopyPct: 18, povertyPct: 10, acOwnershipPct: 65, buildingAgeYears: 45, vulnerabilityScore: 42, historicalMarginalization: false },
    { id: "heliopolis", name: "Heliopolis", district: "Eastern Cairo", center: [30.0875, 31.3230], nighttimeMinC: 30.2, canopyPct: 14, povertyPct: 14, acOwnershipPct: 55, buildingAgeYears: 50, vulnerabilityScore: 52, historicalMarginalization: false },
    { id: "imbaba", name: "Imbaba", district: "Western Cairo", center: [30.0744, 31.2087], nighttimeMinC: 31.5, canopyPct: 4, povertyPct: 42, acOwnershipPct: 12, buildingAgeYears: 65, vulnerabilityScore: 92, historicalMarginalization: true },
    { id: "new-cairo", name: "New Cairo", district: "New Cities", center: [30.0291, 31.4732], nighttimeMinC: 29.0, canopyPct: 10, povertyPct: 6, acOwnershipPct: 82, buildingAgeYears: 12, vulnerabilityScore: 30, historicalMarginalization: false },
  ],
  dhaka: [
    { id: "old-dhaka", name: "Old Dhaka", district: "South Dhaka", center: [23.7104, 90.4074], nighttimeMinC: 32.5, canopyPct: 3, povertyPct: 52, acOwnershipPct: 8, buildingAgeYears: 100, vulnerabilityScore: 97, historicalMarginalization: true },
    { id: "mirpur", name: "Mirpur", district: "North Dhaka", center: [23.8041, 90.3685], nighttimeMinC: 31.8, canopyPct: 8, povertyPct: 38, acOwnershipPct: 15, buildingAgeYears: 40, vulnerabilityScore: 88, historicalMarginalization: true },
    { id: "gulshan", name: "Gulshan", district: "North Dhaka", center: [23.7913, 90.4142], nighttimeMinC: 30.2, canopyPct: 16, povertyPct: 8, acOwnershipPct: 72, buildingAgeYears: 25, vulnerabilityScore: 38, historicalMarginalization: false },
    { id: "mohammadpur", name: "Mohammadpur", district: "West Dhaka", center: [23.7662, 90.3590], nighttimeMinC: 31.5, canopyPct: 6, povertyPct: 34, acOwnershipPct: 18, buildingAgeYears: 45, vulnerabilityScore: 84, historicalMarginalization: true },
    { id: "uttara", name: "Uttara", district: "Far North", center: [23.8679, 90.3981], nighttimeMinC: 30.8, canopyPct: 12, povertyPct: 16, acOwnershipPct: 45, buildingAgeYears: 20, vulnerabilityScore: 56, historicalMarginalization: false },
    { id: "kamrangirchar", name: "Kamrangirchar", district: "South Dhaka", center: [23.7254, 90.3856], nighttimeMinC: 33.0, canopyPct: 2, povertyPct: 62, acOwnershipPct: 4, buildingAgeYears: 50, vulnerabilityScore: 98, historicalMarginalization: true },
  ],
  mumbai: [
    { id: "dharavi", name: "Dharavi", district: "Central Mumbai", center: [19.0432, 72.8526], nighttimeMinC: 30.8, canopyPct: 2, povertyPct: 55, acOwnershipPct: 5, buildingAgeYears: 60, vulnerabilityScore: 96, historicalMarginalization: true },
    { id: "bandra-west", name: "Bandra West", district: "Western Mumbai", center: [19.0596, 72.8295], nighttimeMinC: 28.5, canopyPct: 18, povertyPct: 10, acOwnershipPct: 72, buildingAgeYears: 40, vulnerabilityScore: 40, historicalMarginalization: false },
    { id: "govandi", name: "Govandi", district: "Eastern Mumbai", center: [19.0522, 72.9131], nighttimeMinC: 31.2, canopyPct: 4, povertyPct: 48, acOwnershipPct: 8, buildingAgeYears: 45, vulnerabilityScore: 92, historicalMarginalization: true },
    { id: "andheri-east", name: "Andheri East", district: "Western Mumbai", center: [19.1136, 72.8697], nighttimeMinC: 29.8, canopyPct: 10, povertyPct: 22, acOwnershipPct: 42, buildingAgeYears: 35, vulnerabilityScore: 66, historicalMarginalization: false },
    { id: "powai", name: "Powai", district: "Central Mumbai", center: [19.1189, 72.9068], nighttimeMinC: 28.8, canopyPct: 22, povertyPct: 8, acOwnershipPct: 78, buildingAgeYears: 20, vulnerabilityScore: 34, historicalMarginalization: false },
    { id: "mankhurd", name: "Mankhurd", district: "Eastern Mumbai", center: [19.0629, 72.9323], nighttimeMinC: 31.5, canopyPct: 5, povertyPct: 50, acOwnershipPct: 6, buildingAgeYears: 42, vulnerabilityScore: 94, historicalMarginalization: true },
  ],
  beijing: [
    { id: "dongcheng", name: "Dongcheng", district: "Inner Beijing", center: [39.9281, 116.4161], nighttimeMinC: 29.8, canopyPct: 12, povertyPct: 10, acOwnershipPct: 85, buildingAgeYears: 55, vulnerabilityScore: 52, historicalMarginalization: false },
    { id: "fengtai", name: "Fengtai", district: "South Beijing", center: [39.8585, 116.2870], nighttimeMinC: 30.4, canopyPct: 9, povertyPct: 20, acOwnershipPct: 72, buildingAgeYears: 42, vulnerabilityScore: 68, historicalMarginalization: true },
    { id: "haidian", name: "Haidian", district: "Northwest Beijing", center: [39.9599, 116.2983], nighttimeMinC: 28.5, canopyPct: 22, povertyPct: 8, acOwnershipPct: 88, buildingAgeYears: 30, vulnerabilityScore: 38, historicalMarginalization: false },
    { id: "tongzhou", name: "Tongzhou", district: "East Beijing", center: [39.9021, 116.6563], nighttimeMinC: 30.8, canopyPct: 14, povertyPct: 18, acOwnershipPct: 74, buildingAgeYears: 20, vulnerabilityScore: 58, historicalMarginalization: false },
    { id: "daxing", name: "Daxing", district: "South Beijing", center: [39.7265, 116.3385], nighttimeMinC: 31.2, canopyPct: 8, povertyPct: 24, acOwnershipPct: 65, buildingAgeYears: 35, vulnerabilityScore: 72, historicalMarginalization: true },
    { id: "shijingshan", name: "Shijingshan", district: "West Beijing", center: [39.9056, 116.2225], nighttimeMinC: 29.5, canopyPct: 16, povertyPct: 16, acOwnershipPct: 76, buildingAgeYears: 48, vulnerabilityScore: 56, historicalMarginalization: false },
  ],
  osaka: [
    { id: "nishinari", name: "Nishinari", district: "Southern Osaka", center: [34.6332, 135.4943], nighttimeMinC: 29.5, canopyPct: 5, povertyPct: 35, acOwnershipPct: 68, buildingAgeYears: 55, vulnerabilityScore: 82, historicalMarginalization: true },
    { id: "ikuno", name: "Ikuno", district: "Eastern Osaka", center: [34.6548, 135.5317], nighttimeMinC: 29.2, canopyPct: 8, povertyPct: 28, acOwnershipPct: 72, buildingAgeYears: 52, vulnerabilityScore: 74, historicalMarginalization: true },
    { id: "kita", name: "Kita", district: "Northern Osaka", center: [34.7057, 135.5022], nighttimeMinC: 28.2, canopyPct: 14, povertyPct: 10, acOwnershipPct: 88, buildingAgeYears: 35, vulnerabilityScore: 44, historicalMarginalization: false },
    { id: "sumiyoshi", name: "Sumiyoshi", district: "South Osaka", center: [34.6121, 135.5087], nighttimeMinC: 28.8, canopyPct: 16, povertyPct: 18, acOwnershipPct: 80, buildingAgeYears: 45, vulnerabilityScore: 58, historicalMarginalization: false },
    { id: "higashiyodogawa", name: "Higashiyodogawa", district: "North Osaka", center: [34.7359, 135.5207], nighttimeMinC: 28.5, canopyPct: 12, povertyPct: 20, acOwnershipPct: 76, buildingAgeYears: 48, vulnerabilityScore: 62, historicalMarginalization: false },
    { id: "taisho", name: "Taishō", district: "Western Osaka", center: [34.6483, 135.4697], nighttimeMinC: 29.8, canopyPct: 6, povertyPct: 32, acOwnershipPct: 65, buildingAgeYears: 60, vulnerabilityScore: 80, historicalMarginalization: true },
  ],
};

export const cityNeighborhoods: Record<string, CityNeighborhood[]> = {};

for (const [cityId, hoods] of Object.entries(rawCityNeighborhoods)) {
  cityNeighborhoods[cityId] = hoods.map((h, i) => ({
    ...h,
    footprint: buildFootprint(h.center, i + 1),
  }));
}
