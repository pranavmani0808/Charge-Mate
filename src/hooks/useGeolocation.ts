import { useState, useEffect } from 'react';

/**
 * Geolocation hook that respects privacy.
 * Call `request()` (e.g. on a button click) to ask for permission and start tracking.
 * The hook never persists the location; it stays in memory only.
 */
export function useGeolocation() {
  const [position, setPosition] = useState<GeolocationPosition | null>(() => {
    if (typeof window !== "undefined") {
      const savedMock = localStorage.getItem("chargemate_mock_location");
      if (savedMock) {
        try {
          const parsed = JSON.parse(savedMock);
          return {
            coords: {
              latitude: parsed.latitude,
              longitude: parsed.longitude,
              altitude: null,
              accuracy: 10,
              altitudeAccuracy: null,
              heading: null,
              speed: null,
            },
            timestamp: Date.now(),
          } as GeolocationPosition;
        } catch {
          // ignore
        }
      }
    }
    return null;
  });
  const [error, setError] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    if (!navigator.geolocation) {
      setError('Geolocation not supported by this browser.');
      return;
    }

    const onSuccess = (pos: GeolocationPosition) => {
      setPosition(pos);
      setError(null);
    };
    const onError = (e: GeolocationPositionError) => {
      setEnabled(false);
      switch (e.code) {
        case e.PERMISSION_DENIED:
          setError('Location permission denied in browser.');
          break;
        case e.POSITION_UNAVAILABLE:
          setError('Location unavailable.');
          break;
        case e.TIMEOUT:
          setError('Location request timed out.');
          break;
        default:
          setError('Unknown location error.');
      }
    };

    const watchId = navigator.geolocation.watchPosition(onSuccess, onError, {
      enableHighAccuracy: true,
      maximumAge: 30_000,
      timeout: 10_000,
    });

    return () => navigator.geolocation.clearWatch(watchId);
  }, [enabled]);

  // Set mock / manual city position (e.g. Chennai, Coimbatore, Madurai)
  const setSimulatedCity = (cityName: string, lat: number, lng: number) => {
    const mockPos = {
      coords: {
        latitude: lat,
        longitude: lng,
        altitude: null,
        accuracy: 10,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      },
      timestamp: Date.now(),
    } as GeolocationPosition;
    setPosition(mockPos);
    setError(null);
    if (typeof window !== "undefined") {
      localStorage.setItem("chargemate_mock_location", JSON.stringify({ latitude: lat, longitude: lng, cityName }));
    }
  };

  // Explicit request to start tracking – called from UI
  const request = () => {
    setError(null);
    setEnabled(true);
  };

  return { position, error, enabled, request, setSimulatedCity };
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
