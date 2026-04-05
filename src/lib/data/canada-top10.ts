export interface CanadaTopCity {
  id: string;
  rank: number;
  name: string;
  province: string;
  latitude: number;
  longitude: number;
  population: number;
}

export const canadaTop10Cities: CanadaTopCity[] = [
  {
    id: "toronto",
    rank: 1,
    name: "Toronto",
    province: "Ontario",
    latitude: 43.6532,
    longitude: -79.3832,
    population: 5647656,
  },
  {
    id: "montreal",
    rank: 2,
    name: "Montreal",
    province: "Quebec",
    latitude: 45.5017,
    longitude: -73.5673,
    population: 3675219,
  },
  {
    id: "vancouver",
    rank: 3,
    name: "Vancouver",
    province: "British Columbia",
    latitude: 49.2827,
    longitude: -123.1207,
    population: 2426160,
  },
  {
    id: "calgary",
    rank: 4,
    name: "Calgary",
    province: "Alberta",
    latitude: 51.0447,
    longitude: -114.0719,
    population: 1305550,
  },
  {
    id: "edmonton",
    rank: 5,
    name: "Edmonton",
    province: "Alberta",
    latitude: 53.5461,
    longitude: -113.4938,
    population: 1151635,
  },
  {
    id: "ottawa-gatineau",
    rank: 6,
    name: "Ottawa-Gatineau",
    province: "Ontario / Quebec",
    latitude: 45.4215,
    longitude: -75.6972,
    population: 1068821,
  },
  {
    id: "winnipeg",
    rank: 7,
    name: "Winnipeg",
    province: "Manitoba",
    latitude: 49.8951,
    longitude: -97.1384,
    population: 758515,
  },
  {
    id: "quebec-city",
    rank: 8,
    name: "Quebec City",
    province: "Quebec",
    latitude: 46.8139,
    longitude: -71.208,
    population: 733156,
  },
  {
    id: "hamilton",
    rank: 9,
    name: "Hamilton",
    province: "Ontario",
    latitude: 43.2557,
    longitude: -79.8711,
    population: 729560,
  },
  {
    id: "kitchener",
    rank: 10,
    name: "Kitchener",
    province: "Ontario",
    latitude: 43.4516,
    longitude: -80.4925,
    population: 522888,
  },
];

export const canadaTop10Methodology = {
  label: "Top 10 by population centre rank",
  source: "Statistics Canada Table 98-10-0011-01 and 2026 population-centre ranking references",
  sourceUrl: "https://doi.org/10.25318/9810001101-eng",
};
