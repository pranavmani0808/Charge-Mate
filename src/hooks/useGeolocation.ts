import { useSyncExternalStore } from "react";

/** A town the rider picked to measure distances from, when they do not share their location. */
export interface PickedPlace {
  name: string;
  lat: number;
  lng: number;
}

interface LocationState {
  /** The device's own position, never a picked town */
  position: GeolocationPosition | null;
  error: string | null;
  enabled: boolean;
  place: PickedPlace | null;
}

const INITIAL: LocationState = { position: null, error: null, enabled: false, place: null };
let state = INITIAL;
let watchId: number | null = null;
const listeners = new Set<() => void>();

const update = (change: Partial<LocationState>) => {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
};
const stopWatching = () => {
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    // Nobody on screen uses the location any more, so stop the GPS
    if (!listeners.size) {
      stopWatching();
      state = { ...state, enabled: false };
    }
  };
};

/** Asks for permission and starts tracking. Call it from a button, never on page load. */
const request = () => {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    update({ error: "This browser cannot share your location." });
    return;
  }
  update({ error: null, enabled: true, place: null });
  if (watchId !== null) return;
  watchId = navigator.geolocation.watchPosition(
    (position) => update({ position, error: null }),
    (e) => {
      // A short signal loss while driving keeps the last position and keeps trying
      if (state.position && e.code !== e.PERMISSION_DENIED) return;
      stopWatching();
      update({
        enabled: false,
        position: null,
        error:
          e.code === e.PERMISSION_DENIED
            ? "Location is blocked. Allow it for this site in your browser settings."
            : "Could not find your location. Try again in a moment.",
      });
    },
    { enableHighAccuracy: true, maximumAge: 30_000, timeout: 10_000 },
  );
};

const pickPlace = (place: PickedPlace | null) => update({ place, error: null });

/**
 * The rider's location, shared by every screen so it is asked for once.
 * It stays in memory only and is never saved.
 */
export function useGeolocation() {
  const current = useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );
  return { ...current, request, pickPlace };
}

/**
 * Haversine formula to calculate distance between two lat/lng points.
 * Returns distance in kilometers.
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Snap a GPS position to the nearest point on the highway polyline.
 * Returns the snapped lat/lng and the index of the closest segment.
 */
export function snapToRoute(
  lat: number,
  lng: number,
  highwayPoints: [number, number][]
): { lat: number; lng: number; segmentIndex: number } {
  let minDist = Infinity;
  let closestPoint: [number, number] = highwayPoints[0];
  let segmentIndex = 0;

  for (let i = 0; i < highwayPoints.length - 1; i++) {
    const [p1Lat, p1Lng] = highwayPoints[i];
    const [p2Lat, p2Lng] = highwayPoints[i + 1];

    // Project point onto line segment
    const dx = p2Lng - p1Lng;
    const dy = p2Lat - p1Lat;
    const lenSq = dx * dx + dy * dy;

    let t = 0;
    if (lenSq > 0) {
      t = ((lng - p1Lng) * dx + (lat - p1Lat) * dy) / lenSq;
      t = Math.max(0, Math.min(1, t));
    }

    const projLng = p1Lng + t * dx;
    const projLat = p1Lat + t * dy;

    const dist = Math.sqrt((lng - projLng) ** 2 + (lat - projLat) ** 2);
    if (dist < minDist) {
      minDist = dist;
      closestPoint = [projLat, projLng];
      segmentIndex = i;
    }
  }

  return { lat: closestPoint[0], lng: closestPoint[1], segmentIndex };
}

/**
 * Calculate distance along the highway route to a waypoint.
 * Uses cumulative distance approximation along the polyline.
 */
export function getRouteDistance(
  snapResult: { lat: number; lng: number; segmentIndex: number },
  targetKm: number,
  highwayPoints: [number, number][],
  highwayKms: number[]
): { distanceKm: number; progressRatio: number } {
  // Find the nearest point in highwayKms array to the snap point's segment
  const kmAtSegment = highwayKms[snapResult.segmentIndex] || 0;
  const distanceKm = Math.abs(targetKm - kmAtSegment);
  const progressRatio = targetKm > 0 ? kmAtSegment / targetKm : 0;

  return { distanceKm, progressRatio };
}

/**
 * Calculate distance to a station from current GPS position.
 */
export function distanceToStation(
  currentLat: number,
  currentLng: number,
  stationLat: number,
  stationLng: number
): number {
  return haversineDistance(currentLat, currentLng, stationLat, stationLng);
}

export interface VehiclePosition {
  lat: number;
  lng: number;
  accuracy?: number;
}
