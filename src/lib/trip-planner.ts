import { haversineDistance } from "@/hooks/useGeolocation";
import { CONNECTORS, type Connector, type Station } from "@/lib/demo-data";

export interface TripVehicle {
  /** Distance on a full battery, km. */
  rangeKm: number;
  batteryKwh: number;
  maxDcKw: number;
  maxAcKw: number;
  connector: Connector;
}

export interface PlannedStop {
  station: Station;
  /** Distance from the start, including detours to earlier stops. */
  arrivePct: number;
  departPct: number;
  chargeMinutes: number;
  chargeKw: number;
}

export type TripPlan =
  | { ok: true; stops: PlannedStop[]; arrivePct: number; chargeMinutes: number; chargedKwh: number }
  | { ok: false; reason: "low-battery" }
  | { ok: false; reason: "gap"; fromKm: number; toKm: number };

/** Parking, plugging in and paying. */
const STOP_OVERHEAD_MIN = 8;
/** Average charging speed up to 80% compared with the peak on the label. */
const AVERAGE_OF_PEAK = 0.8;
const DETOUR_WINDING = 1.3;
const DETOUR_KMH = 25;
const AC: string[] = ["Type 2"];

/** Best power this car can draw at a station, or 0 when it cannot use any plug there. */
export function usableKw(s: Station, v: TripVehicle): number {
  let best = 0;
  for (const c of s.connectors) {
    if (!c.kw || !(CONNECTORS as string[]).includes(c.type)) continue;
    if (AC.includes(c.type)) best = Math.max(best, Math.min(c.kw, v.maxAcKw));
    else if (c.type === v.connector) best = Math.max(best, Math.min(c.kw, v.maxDcKw));
  }
  return best;
}

/**
 * Picks the charging stops that add the least time to a trip, never letting the battery fall
 * below the reserve. Stations must carry `km` along the route and `detourKm` off it.
 */
export function planStops({
  distanceKm,
  vehicle,
  startPct,
  reservePct,
  targetPct = 80,
  stations,
}: {
  distanceKm: number;
  vehicle: TripVehicle;
  startPct: number;
  reservePct: number;
  targetPct?: number;
  stations: Station[];
}): TripPlan {
  const pctPerKm = 100 / vehicle.rangeKm;
  if (startPct <= reservePct) return { ok: false, reason: "low-battery" };

  const sites = stations
    .map((station) => ({
      station,
      km: station.km,
      off: station.detourKm * DETOUR_WINDING,
      kw: usableKw(station, vehicle),
    }))
    .filter((s) => s.kw > 0)
    .sort((a, b) => a.km - b.km);

  const minutes = (kw: number, fromPct: number, toPct: number) =>
    (((Math.max(0, toPct - fromPct) / 100) * vehicle.batteryKwh) / (kw * AVERAGE_OF_PEAK)) * 60;

  // added[i]: least extra minutes to leave site i charged to the target
  const added = sites.map(() => Infinity);
  const previous = sites.map(() => -1);
  const arrive = sites.map(() => 0);
  let finish = Infinity;
  let last = -2;
  let furthest = 0;

  // -1 is the origin
  for (let i = -1; i < sites.length; i++) {
    const here = i < 0 ? { km: 0, off: 0 } : sites[i]!;
    const soFar = i < 0 ? 0 : added[i]!;
    if (soFar === Infinity) continue;
    const reach = ((i < 0 ? startPct : targetPct) - reservePct) / pctPerKm;
    furthest = Math.max(furthest, here.km + reach - here.off);

    const toEnd = distanceKm - here.km + here.off;
    if (toEnd <= reach) {
      // Charge at the last stop only needs to cover what is left, but compare at full target
      if (soFar < finish) {
        finish = soFar;
        last = i;
      }
    }
    for (let j = i + 1; j < sites.length; j++) {
      const next = sites[j]!;
      if (next.km - here.km > reach) break;
      const leg = next.km - here.km + here.off + next.off;
      if (leg > reach) continue;
      const pct = (i < 0 ? startPct : targetPct) - leg * pctPerKm;
      const cost =
        soFar +
        STOP_OVERHEAD_MIN +
        ((next.off * 2) / DETOUR_KMH) * 60 +
        minutes(next.kw, pct, targetPct);
      if (cost < added[j]!) {
        added[j] = cost;
        previous[j] = i;
        arrive[j] = pct;
      }
    }
  }

  if (last === -2) {
    const next = sites.find((s, i) => added[i] === Infinity && s.km > furthest);
    return {
      ok: false,
      reason: "gap",
      fromKm: Math.round(Math.max(0, furthest)),
      toKm: Math.round(next?.km ?? distanceKm),
    };
  }

  const order: number[] = [];
  for (let i = last; i >= 0; i = previous[i]!) order.unshift(i);
  const lastSite = last >= 0 ? sites[last]! : null;
  const finalLegPct = (distanceKm - (lastSite?.km ?? 0) + (lastSite?.off ?? 0)) * pctPerKm;

  const stops = order.map((i, n): PlannedStop => {
    const { station, kw } = sites[i]!;
    const arrivePct = arrive[i]!;
    // At the last stop, charge just enough to finish above the reserve with a small margin
    const departPct =
      n === order.length - 1
        ? Math.max(arrivePct, Math.min(targetPct, finalLegPct + reservePct + 5))
        : targetPct;
    return {
      station,
      arrivePct,
      departPct,
      chargeKw: kw,
      chargeMinutes: Math.max(5, Math.round(minutes(kw, arrivePct, departPct))),
    };
  });
  return {
    ok: true,
    stops,
    arrivePct: (stops.at(-1)?.departPct ?? startPct) - finalLegPct,
    chargeMinutes: stops.reduce((sum, s) => sum + s.chargeMinutes, 0),
    chargedKwh: stops.reduce(
      (sum, s) => sum + ((s.departPct - s.arrivePct) / 100) * vehicle.batteryKwh,
      0,
    ),
  };
}

export interface Reachable {
  station: Station;
  /** Road distance to the charger, estimated for the part off the route. */
  driveKm: number;
  /** Range still showing on arrival. */
  spareKm: number;
  /** Arriving there would use up the reserve. */
  tight: boolean;
  onRoute: boolean;
}

/** A rider needs a choice, because one charger may be busy or broken. */
export const MIN_CHOICES = 4;

/**
 * Chargers this car can use and reach with the range it has left, nearest first. Stations on the way come from
 * `along` (with `km` and `detourKm`). When fewer than four of those are in safe reach, the nearest ones around the
 * car fill the list.
 */
export function stationsInReach({
  along,
  around,
  here,
  fromKm = 0,
  leftKm,
  reserveKm,
  vehicle,
}: {
  along: Station[];
  around: Station[];
  here: { lat: number; lng: number };
  fromKm?: number;
  leftKm: number;
  reserveKm: number;
  vehicle: TripVehicle;
}): Reachable[] {
  const entry = (station: Station, driveKm: number, onRoute: boolean): Reachable => ({
    station,
    driveKm,
    spareKm: leftKm - driveKm,
    tight: leftKm - driveKm < reserveKm,
    onRoute,
  });
  const usable = (s: Station) => usableKw(s, vehicle) > 0;
  const found = along
    .filter((s) => s.km >= fromKm && usable(s))
    .map((s) => entry(s, s.km - fromKm + s.detourKm * DETOUR_WINDING, true))
    .filter((r) => r.spareKm >= 0);
  const missing = MIN_CHOICES - found.filter((r) => !r.tight).length;
  if (missing > 0) {
    const onRoute = new Set(along.map((s) => s.id));
    found.push(
      ...around
        .filter(
          (s) => s.lat !== undefined && s.lng !== undefined && !onRoute.has(s.id) && usable(s),
        )
        .map((s) =>
          entry(s, haversineDistance(here.lat, here.lng, s.lat!, s.lng!) * DETOUR_WINDING, false),
        )
        .filter((r) => r.spareKm >= 0)
        .sort((a, b) => a.driveKm - b.driveKm)
        .slice(0, missing),
    );
  }
  return found.sort((a, b) => a.driveKm - b.driveKm);
}

export function formatDuration(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
}
