import { haversineDistance } from "@/hooks/useGeolocation";
import { type Station } from "@/lib/demo-data";

const KM_PER_DEG = 111.195;

/** Distance along a line for each of its points, starting at 0. */
export function cumulativeKm(line: [number, number][]): number[] {
  const out = [0];
  for (let i = 1; i < line.length; i++) {
    out.push(out[i - 1]! + haversineDistance(...line[i - 1]!, ...line[i]!));
  }
  return out;
}

/** Nearest position on a line: how far along it is, and how far away the point is. */
export function projectOnLine(
  line: [number, number][],
  cumKm: number[],
  lat: number,
  lng: number,
  maxOffKm = Infinity,
): { km: number; offKm: number } | null {
  const kx = Math.cos((lat * Math.PI) / 180);
  const reach = maxOffKm / KM_PER_DEG;
  let best = Infinity;
  let km = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [aLat, aLng] = line[i]!;
    const [bLat, bLng] = line[i + 1]!;
    if (Math.min(aLat, bLat) - lat > reach || lat - Math.max(aLat, bLat) > reach) continue;
    const ax = (aLng - lng) * kx;
    const ay = aLat - lat;
    const dx = (bLng - aLng) * kx;
    const dy = bLat - aLat;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
    const d = Math.hypot(ax + t * dx, ay + t * dy);
    if (d < best) {
      best = d;
      km = cumKm[i]! + t * (cumKm[i + 1]! - cumKm[i]!);
    }
  }
  const offKm = best * KM_PER_DEG;
  return offKm <= maxOffKm && best < Infinity ? { km, offKm } : null;
}

/**
 * Places real stations along a road polyline ([lat, lng] points starting at the origin city).
 * `lengthKm` rescales positions when the true road length differs from the simplified line's.
 */
export function stationsAlongRoute(
  line: [number, number][],
  stations: Station[],
  maxOffKm = 5,
  lengthKm?: number,
): Station[] {
  const cumKm = cumulativeKm(line);
  const scale = lengthKm && cumKm.at(-1) ? lengthKm / cumKm.at(-1)! : 1;
  const placed: Station[] = [];
  for (const s of stations) {
    if (s.lat === undefined || s.lng === undefined) continue;
    const at = projectOnLine(line, cumKm, s.lat, s.lng, maxOffKm);
    if (at) {
      placed.push({
        ...s,
        km: Math.round(at.km * scale),
        detourKm: Math.round(at.offKm * 10) / 10,
      });
    }
  }
  return placed.sort((a, b) => a.km - b.km);
}
