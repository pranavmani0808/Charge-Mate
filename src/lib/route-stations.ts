import { haversineDistance } from "@/hooks/useGeolocation";
import { type Station } from "@/lib/demo-data";

/**
 * Places real stations along a road polyline ([lat, lng] points starting at the origin city).
 * shortcut: uses the nearest polyline vertex, not the exact perpendicular foot, so km is approximate to about 2 km; upgrade with a segment projection if precision matters.
 */
export function stationsAlongRoute(line: [number, number][], stations: Station[], maxOffKm = 5): Station[] {
  const cumKm: number[] = [0];
  for (let i = 1; i < line.length; i++) {
    const [aLat, aLng] = line[i - 1]!;
    const [bLat, bLng] = line[i]!;
    cumKm.push(cumKm[i - 1]! + haversineDistance(aLat, aLng, bLat, bLng));
  }
  const placed: Station[] = [];
  for (const s of stations) {
    if (s.lat === undefined || s.lng === undefined) continue;
    let best = Infinity;
    let km = 0;
    line.forEach(([lat, lng], i) => {
      const d = haversineDistance(s.lat!, s.lng!, lat, lng);
      if (d < best) {
        best = d;
        km = cumKm[i]!;
      }
    });
    if (best <= maxOffKm) {
      placed.push({ ...s, km: Math.round(km), detourKm: Math.round(best * 10) / 10 });
    }
  }
  return placed.sort((a, b) => a.km - b.km);
}
