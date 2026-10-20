import { CORRIDOR, POWER_TIERS, STATIONS, maxKw, type Station } from "./demo-data";
export type StationFilters = {
  query: string;
  brand: string;
  state: string;
  connector: string;
  power: string;
  available: boolean;
  open: boolean;
};
export const emptyFilters: StationFilters = {
  query: "",
  brand: "",
  state: "",
  connector: "",
  power: "",
  available: false,
  open: false,
};
export const CITIES = [
  "Chennai",
  "Chengalpattu",
  "Tindivanam",
  "Villupuram",
  "Perambalur",
  "Tiruchirappalli",
  "Melur",
  "Madurai",
  "Coimbatore",
  "Ooty",
];
export const matchesStation = (s: Station, f: StationFilters) => {
  const tier = POWER_TIERS.find((t) => t.id === f.power);
  return (
    `${s.name} ${s.town} ${s.brand}`.toLowerCase().includes(f.query.trim().toLowerCase()) &&
    (!f.brand || s.brand === f.brand) &&
    (!f.state || f.state === "Tamil Nadu") &&
    (!f.connector || s.connectors.some((c) => c.type === f.connector)) &&
    (!tier || (maxKw(s) >= tier.min && maxKw(s) <= tier.max)) &&
    (!f.available || s.sampleAvailable > 0) &&
    (!f.open || s.openNow)
  );
};
export function demoStops(
  range: number,
  battery: number,
  reserve: number,
  reversed: boolean,
  candidates = STATIONS,
) {
  const ordered = [...candidates].sort((a, b) => (reversed ? b.km - a.km : a.km - b.km));
  const stops: Station[] = [];
  let reach = (range * Math.max(0, battery - reserve)) / 100;
  let lastKm = 0;
  while (reach < CORRIDOR.distanceKm) {
    const possible = ordered.filter((s) => {
      const km = reversed ? CORRIDOR.distanceKm - s.km : s.km;
      return km > lastKm && km <= reach;
    });
    const stop = possible.at(-1);
    if (!stop) return { stops, feasible: false };
    stops.push(stop);
    lastKm = reversed ? CORRIDOR.distanceKm - stop.km : stop.km;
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
