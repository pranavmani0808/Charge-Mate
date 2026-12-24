import { haversineDistance } from "@/hooks/useGeolocation";
import {
  ALL_DIRECTORY_STATIONS,
  CONNECTORS,
  CORRIDOR,
  POWER_TIERS,
  STATIONS,
  maxKw,
  type Station,
} from "./demo-data";
export type StationFilters = {
  query: string;
  brand: string;
  city: string;
  state: string;
  connector: string;
  power: string;
  maxPrice?: string;
  available: boolean;
  open: boolean;
};
export const emptyFilters: StationFilters = {
  query: "",
  brand: "",
  city: "",
  state: "",
  connector: "",
  power: "",
  maxPrice: "",
  available: false,
  open: false,
};
export const CITIES = [
  "Coimbatore",
  "Chennai",
  "Madurai",
  "Salem",
  "Vellore",
  "Tiruppur",
  "Erode",
  "Hosur",
  "Tiruchirappalli",
  "Thiruvallur",
  "Auroville",
  "Kanchipuram",
  "Chengalpattu",
  "Krishnagiri",
  "Namakkal",
  "Tirupathur",
  "Kallakurichi",
  "Karur",
  "Pollachi",
  "Ooty",
  "Ariyalur",
  "Dharmapuri",
  "Thanjavur",
  "Tuticorin",
  "Tirunelveli",
  "Villupuram",
  "Cuddalore",
  "Karaikudi",
  "Nagapattinam",
  "Pudukkottai",
  "Tiruvarur",
  "Tenkasi",
  "Virudhunagar",
  "Kanniyakumari",
  "Tiruvannamalai",
];
const byCount = (values: string[]): [string, number][] => {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};
const townOf = (s: Station) => s.town.replace(/^Near /, "");
const median = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]!;

/** States with at least one listing, most stations first. */
export const STATE_COUNTS = byCount(ALL_DIRECTORY_STATIONS.map((s) => s.state));

/** Networks as the listings spell them, most stations first. */
export const OPERATORS = byCount(ALL_DIRECTORY_STATIONS.map((s) => s.brand))
  .filter(([brand, n]) => n > 1 && !/unknown|not listed|business owner/i.test(brand))
  .map(([brand]) => brand);

// Listings often name a suburb, so a city also covers stations close to its centre.
export const CITY_RADIUS_KM = 15;
const CITY_CENTRES = new Map<string, { lat: number; lng: number }>();
{
  const groups = new Map<string, Station[]>();
  for (const s of ALL_DIRECTORY_STATIONS) {
    const key = s.town.toLowerCase(); // "Near X" pins are not used to place X
    groups.set(key, [...(groups.get(key) ?? []), s]);
  }
  for (const [key, group] of groups) {
    CITY_CENTRES.set(key, { lat: median(group.map((s) => s.lat!)), lng: median(group.map((s) => s.lng!)) });
  }
}

export const inCity = (s: Station, city: string) => {
  const key = city.trim().toLowerCase();
  if (s.town.toLowerCase().includes(key)) return true;
  const centre = CITY_CENTRES.get(key);
  return Boolean(
    centre && s.lat && s.lng && haversineDistance(centre.lat, centre.lng, s.lat, s.lng) <= CITY_RADIUS_KM,
  );
};

const cityCache = new Map<string, { name: string; count: number }[]>();
/** Main cities of a state with their station counts; suburbs are folded into the larger city. */
export const citiesIn = (state: string) => {
  const cached = cityCache.get(state);
  if (cached) return cached;
  const stations = ALL_DIRECTORY_STATIONS.filter((s) => !state || s.state === state);
  const picked: string[] = [];
  for (const [town] of byCount(stations.map(townOf))) {
    const centre = CITY_CENTRES.get(town.toLowerCase());
    if (!centre || STATE_COUNTS.some(([name]) => name === town && name !== "Delhi" && name !== "Chandigarh")) continue;
    const suburb = picked.some((p) => {
      const c = CITY_CENTRES.get(p.toLowerCase())!;
      return haversineDistance(c.lat, c.lng, centre.lat, centre.lng) <= CITY_RADIUS_KM;
    });
    if (!suburb) picked.push(town);
  }
  const cities = picked
    .map((name) => ({ name, count: stations.filter((s) => inCity(s, name)).length }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  cityCache.set(state, cities);
  return cities;
};

export const parsePriceLowerBound = (priceLabel?: string): number | null => {
  // The price filter is per kWh, so a charge by the hour cannot be compared with it
  if (!priceLabel || priceLabel.endsWith("/ hour")) return null;
  const match = priceLabel.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
};

export const matchesStation = (s: Station, f: StationFilters) => {
  const tier = POWER_TIERS.find((t) => t.id === f.power);
  const maxAllowedPrice = f.maxPrice ? Number(f.maxPrice) : null;
  const stationPrice = parsePriceLowerBound(s.priceLabel);
  return (
    `${s.name} ${s.town} ${s.state} ${s.brand}`.toLowerCase().includes(f.query.trim().toLowerCase()) &&
    (!f.brand || s.brand === f.brand) &&
    (!f.city || inCity(s, f.city)) &&
    (!f.state || s.state === f.state) &&
    (!f.connector || s.connectors.some((c) => c.type === f.connector)) &&
    (!tier || (maxKw(s) >= tier.min && maxKw(s) <= tier.max)) &&
    (!maxAllowedPrice || (stationPrice !== null && stationPrice <= maxAllowedPrice)) &&
    (!f.available || s.sampleAvailable > 0) &&
    (!f.open || s.openNow)
  );
};
// A trip may only rely on a charger with a known car connector and power.
const canPlanStop = (s: Station) =>
  s.connectors.some((c) => c.kw && (CONNECTORS as string[]).includes(c.type));
export function demoStops(
  range: number,
  battery: number,
  reserve: number,
  reversed: boolean,
  candidates = STATIONS.filter((s) => !s.corridor || s.corridor === "chennai-madurai"),
  totalDistance = CORRIDOR.distanceKm,
) {
  const ordered = candidates.filter(canPlanStop).sort((a, b) => (reversed ? b.km - a.km : a.km - b.km));
  const stops: Station[] = [];

  // Usable battery percentage above safety reserve
  let usableBatteryPct = battery - reserve;

  // CRITICAL EDGE CASE: If departure battery is at or below the reserve buffer (e.g. 15% battery with 15% reserve),
  // the vehicle CANNOT safely proceed without charging immediately!
  // Suggest the closest available charging station at or near the departure origin.
  if (usableBatteryPct <= 0) {
    const originStop = ordered.find((s) => {
      const km = reversed ? totalDistance - s.km : s.km;
      return km <= 15; // Within 15 km of departure origin
    }) || ordered[0];

    if (originStop) {
      stops.push(originStop);
      const stopKm = reversed ? totalDistance - originStop.km : originStop.km;
      // After charging to 80% at origin stop:
      let reach = stopKm + (range * (80 - reserve)) / 100;
      let lastKm = stopKm;
      while (reach < totalDistance) {
        const possible = ordered.filter((s) => {
          const km = reversed ? totalDistance - s.km : s.km;
          return km > lastKm && km <= reach;
        });
        const nextStop = possible.at(-1);
        if (!nextStop) break;
        stops.push(nextStop);
        lastKm = reversed ? totalDistance - nextStop.km : nextStop.km;
        reach = lastKm + (range * (80 - reserve)) / 100;
      }
      return { stops, feasible: false, lowBatteryWarning: true };
    }
  }

  let reach = (range * Math.max(0, usableBatteryPct)) / 100;
  let lastKm = 0;
  while (reach < totalDistance) {
    const possible = ordered.filter((s) => {
      const km = reversed ? totalDistance - s.km : s.km;
      return km > lastKm && km <= reach;
    });
    const stop = possible.at(-1);
    if (!stop) {
      // If no station falls strictly within reach, pick the nearest station ahead
      const nextAvailable = ordered.find((s) => {
        const km = reversed ? totalDistance - s.km : s.km;
        return km > lastKm;
      });
      if (nextAvailable) {
        stops.push(nextAvailable);
        lastKm = reversed ? totalDistance - nextAvailable.km : nextAvailable.km;
        reach = lastKm + (range * (80 - reserve)) / 100;
        continue;
      }
      return { stops, feasible: stops.length > 0 };
    }
    stops.push(stop);
    lastKm = reversed ? totalDistance - stop.km : stop.km;
    reach = lastKm + (range * (80 - reserve)) / 100;
  }
  return { stops, feasible: true };
}
export const pageMeta = (title: string, description: string) => ({
  meta: [
    { title: `${title} — ChargeMate` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — ChargeMate` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
