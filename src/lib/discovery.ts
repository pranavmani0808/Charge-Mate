import { CONNECTORS, CORRIDOR, POWER_TIERS, STATIONS, maxKw, type Station } from "./demo-data";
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
export const parsePriceLowerBound = (priceLabel?: string): number | null => {
  if (!priceLabel) return null;
  const match = priceLabel.match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
};

export const matchesStation = (s: Station, f: StationFilters) => {
  const tier = POWER_TIERS.find((t) => t.id === f.power);
  const maxAllowedPrice = f.maxPrice ? Number(f.maxPrice) : null;
  const stationPrice = parsePriceLowerBound(s.priceLabel);
  return (
    `${s.name} ${s.town} ${s.brand}`.toLowerCase().includes(f.query.trim().toLowerCase()) &&
    (!f.brand || s.brand === f.brand) &&
    (!f.city || s.town.toLowerCase() === f.city.trim().toLowerCase() || s.town.toLowerCase().includes(f.city.trim().toLowerCase())) &&
    (!f.state || f.state === "Tamil Nadu") &&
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
