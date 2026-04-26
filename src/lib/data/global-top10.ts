export interface GlobalVulnerabilityLocation {
  id: string;
  rank: number;
  country: string; // Used actually for city name in the maps/components
  capital: string; // Used for country name or region details
  region: string;
  latitude: number;
  longitude: number;
  population: number;
  ndGainScore: number;
  ndGainGlobalRank: number;
}

export const globalTop10VulnerableLocations: GlobalVulnerabilityLocation[] = [
  {
    id: "tokyo",
    rank: 1,
    country: "Tokyo",
    capital: "Japan",
    region: "East Asia",
    latitude: 35.6762,
    longitude: 139.6503,
    population: 37400068,
    ndGainScore: 65.4,
    ndGainGlobalRank: 15,
  },
  {
    id: "delhi",
    rank: 2,
    country: "Delhi",
    capital: "India",
    region: "South Asia",
    latitude: 28.6139,
    longitude: 77.2090,
    population: 29399141,
    ndGainScore: 40.4,
    ndGainGlobalRank: 121,
  },
  {
    id: "shanghai",
    rank: 3,
    country: "Shanghai",
    capital: "China",
    region: "East Asia",
    latitude: 31.2304,
    longitude: 121.4737,
    population: 26317104,
    ndGainScore: 48.0,
    ndGainGlobalRank: 59,
  },
  {
    id: "sao-paulo",
    rank: 4,
    country: "Sao Paulo",
    capital: "Brazil",
    region: "South America",
    latitude: -23.5505,
    longitude: -46.6333,
    population: 21846507,
    ndGainScore: 49.3,
    ndGainGlobalRank: 83,
  },
  {
    id: "mexico-city",
    rank: 5,
    country: "Mexico City",
    capital: "Mexico",
    region: "North America",
    latitude: 19.4326,
    longitude: -99.1332,
    population: 21671908,
    ndGainScore: 48.2,
    ndGainGlobalRank: 87,
  },
  {
    id: "cairo",
    rank: 6,
    country: "Cairo",
    capital: "Egypt",
    region: "North Africa",
    latitude: 30.0444,
    longitude: 31.2357,
    population: 20484965,
    ndGainScore: 42.1,
    ndGainGlobalRank: 112,
  },
  {
    id: "dhaka",
    rank: 7,
    country: "Dhaka",
    capital: "Bangladesh",
    region: "South Asia",
    latitude: 23.8103,
    longitude: 90.4125,
    population: 20283552,
    ndGainScore: 37.1,
    ndGainGlobalRank: 161,
  },
  {
    id: "mumbai",
    rank: 8,
    country: "Mumbai",
    capital: "India",
    region: "South Asia",
    latitude: 19.0760,
    longitude: 72.8777,
    population: 20185064,
    ndGainScore: 40.4,
    ndGainGlobalRank: 121,
  },
  {
    id: "beijing",
    rank: 9,
    country: "Beijing",
    capital: "China",
    region: "East Asia",
    latitude: 39.9042,
    longitude: 116.4074,
    population: 20035455,
    ndGainScore: 48.0,
    ndGainGlobalRank: 59,
  },
  {
    id: "osaka",
    rank: 10,
    country: "Osaka",
    capital: "Japan",
    region: "East Asia",
    latitude: 34.6937,
    longitude: 135.5023,
    population: 19222665,
    ndGainScore: 65.4,
    ndGainGlobalRank: 15,
  },
];

export const globalTop10Methodology = {
  label: "Top 10 largest cities and their climate vulnerability",
  source:
    "ND-GAIN Country Index rankings mapped to largest global cities",
  sourceUrl: "https://gain.nd.edu/our-work/country-index/rankings/",
  downloadUrl: "https://gain.nd.edu/assets/647440/ndgain_countryindex_2026.zip",
  scoreYear: 2023,
};
