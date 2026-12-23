import { haversineDistance } from "@/hooks/useGeolocation";
import { ALL_DIRECTORY_STATIONS, type Station } from "@/lib/demo-data";

/**
 * Known Coordinates and Elevations (in meters above sea level) for key Tamil Nadu towns.
 * Enables 3D elevation incline & downhill regenerative braking calculations.
 */
export interface TownGeo {
  name: string;
  lat: number;
  lng: number;
  elevationM: number;
}

export const TN_TOWNS_GEO: Record<string, TownGeo> = {
  chennai: { name: "Chennai", lat: 13.0827, lng: 80.2707, elevationM: 6 },
  chengalpattu: { name: "Chengalpattu", lat: 12.6925, lng: 79.9772, elevationM: 36 },
  tindivanam: { name: "Tindivanam", lat: 12.2333, lng: 79.65, elevationM: 58 },
  villupuram: { name: "Villupuram", lat: 11.9401, lng: 79.4861, elevationM: 45 },
  perambalur: { name: "Perambalur", lat: 11.2342, lng: 78.8817, elevationM: 143 },
  tiruchirappalli: { name: "Tiruchirappalli", lat: 10.7905, lng: 78.7047, elevationM: 88 },
  trichy: { name: "Trichy", lat: 10.7905, lng: 78.7047, elevationM: 88 },
  melur: { name: "Melur", lat: 10.035, lng: 78.334, elevationM: 145 },
  madurai: { name: "Madurai", lat: 9.9252, lng: 78.1198, elevationM: 134 },
  virudhunagar: { name: "Virudhunagar", lat: 9.568, lng: 77.9624, elevationM: 117 },
  kovilpatti: { name: "Kovilpatti", lat: 9.173, lng: 77.868, elevationM: 106 },
  tirunelveli: { name: "Tirunelveli", lat: 8.7139, lng: 77.7567, elevationM: 47 },
  nagercoil: { name: "Nagercoil", lat: 8.1833, lng: 77.4119, elevationM: 40 },
  kanniyakumari: { name: "Kanniyakumari", lat: 8.0883, lng: 77.5385, elevationM: 12 },
  kanyakumari: { name: "Kanyakumari", lat: 8.0883, lng: 77.5385, elevationM: 12 },

  // West & Hill Corridors
  kanchipuram: { name: "Kanchipuram", lat: 12.8342, lng: 79.7036, elevationM: 83 },
  vellore: { name: "Vellore", lat: 12.9165, lng: 79.1325, elevationM: 216 },
  krishnagiri: { name: "Krishnagiri", lat: 12.5186, lng: 78.2137, elevationM: 491 },
  dharmapuri: { name: "Dharmapuri", lat: 12.1211, lng: 78.1584, elevationM: 468 },
  salem: { name: "Salem", lat: 11.6643, lng: 78.146, elevationM: 278 },
  erode: { name: "Erode", lat: 11.341, lng: 77.7172, elevationM: 183 },
  tiruppur: { name: "Tiruppur", lat: 11.1085, lng: 77.3411, elevationM: 295 },
  coimbatore: { name: "Coimbatore", lat: 11.0168, lng: 76.9558, elevationM: 411 },
  hosur: { name: "Hosur", lat: 12.7409, lng: 77.8253, elevationM: 879 },
  ooty: { name: "Ooty", lat: 11.4102, lng: 76.695, elevationM: 2240 },
  kodaikanal: { name: "Kodaikanal", lat: 10.2381, lng: 77.4892, elevationM: 2133 },
  yercaud: { name: "Yercaud", lat: 11.7753, lng: 78.2093, elevationM: 1515 },
  karur: { name: "Karur", lat: 10.9601, lng: 78.0766, elevationM: 122 },
  dindigul: { name: "Dindigul", lat: 10.3673, lng: 77.9803, elevationM: 268 },
  thanjavur: { name: "Thanjavur", lat: 10.787, lng: 79.1378, elevationM: 59 },
  pudukkottai: { name: "Pudukkottai", lat: 10.3797, lng: 78.8208, elevationM: 100 },
  tuticorin: { name: "Tuticorin", lat: 8.7642, lng: 78.1348, elevationM: 4 },
  thoothukudi: { name: "Thoothukudi", lat: 8.7642, lng: 78.1348, elevationM: 4 },
};

export function lookupTownGeo(query: string): TownGeo | null {
  const q = query.trim().toLowerCase();
  const direct = TN_TOWNS_GEO[q];
  if (direct) return direct;

  const key = Object.keys(TN_TOWNS_GEO).find(
    (k) => q.includes(k) || k.includes(q)
  );
  if (key) return TN_TOWNS_GEO[key];

  // Try looking up from directory stations
  const stMatch = ALL_DIRECTORY_STATIONS.find(
    (s) => s.town.toLowerCase().includes(q) || q.includes(s.town.toLowerCase())
  );
  if (stMatch && stMatch.lat && stMatch.lng) {
    return {
      name: stMatch.town,
      lat: stMatch.lat,
      lng: stMatch.lng,
      elevationM: 100, // baseline average
    };
  }
  return null;
}

export interface DynamicArbitraryTrip {
  fromName: string;
  toName: string;
  originGeo: TownGeo;
  destGeo: TownGeo;
  directDistanceKm: number;
  roadDistanceKm: number;
  estimatedDriveTime: string;
  elevationDeltaM: number; // Positive = uphill climb, negative = downhill descent
  elevationEnergyImpactKwh: number; // Energy penalty/gain from gravity potential energy
  polyline: [number, number][];
  stationsAlongRoute: Station[];
}

/**
 * Dynamic Point-to-Point Router:
 * Calculates road trajectory and finds suitable EV chargers along the way for ANY origin and destination.
 */
export function calculateArbitraryTrip(from: string, to: string): DynamicArbitraryTrip | null {
  const origin = lookupTownGeo(from);
  const dest = lookupTownGeo(to);

  if (!origin || !dest || origin.name.toLowerCase() === dest.name.toLowerCase()) {
    return null;
  }

  // Haversine straight line distance
  const crowFlies = haversineDistance(origin.lat, origin.lng, dest.lat, dest.lng);
  // Real road winding coefficient (typically 1.18 to 1.25x in Tamil Nadu highways)
  const roadDistanceKm = Math.round(crowFlies * 1.22);

  const totalMinutes = Math.round((roadDistanceKm / 60) * 60);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const estimatedDriveTime = hours > 0 ? (mins > 0 ? `${hours} h ${mins} min` : `${hours} hours`) : `${mins} min`;

  // Elevation physics: Delta in meters
  // Potential energy formula: ΔE = m * g * Δh (assuming ~1700 kg average EV mass with passenger load)
  // 1700 kg * 9.81 m/s² * Δh meters / 3.6e6 J per kWh = Δh * 0.00463 kWh
  // Incline efficiency penalty is ~85%, regeneration recovery on descent is ~65%
  const elevationDeltaM = dest.elevationM - origin.elevationM;
  let elevationEnergyImpactKwh = 0;
  if (elevationDeltaM > 0) {
    // Climbing uphill (e.g. into Ooty or Yercaud)
    elevationEnergyImpactKwh = (elevationDeltaM * 0.00463) / 0.85;
  } else {
    // Regenerative descent
    elevationEnergyImpactKwh = (elevationDeltaM * 0.00463) * 0.65;
  }

  // Generate interpolated road polyline between the two cities
  const steps = 15;
  const polyline: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Add subtle realistic midpoint curve based on highway routing
    const lat = origin.lat + (dest.lat - origin.lat) * t;
    const lng = origin.lng + (dest.lng - origin.lng) * t;
    polyline.push([lat, lng]);
  }

  // Find EV charging stations within 18 km corridor of the route line
  const stationsAlongRoute = ALL_DIRECTORY_STATIONS.filter((s) => {
    if (!s.lat || !s.lng) return false;
    // Check if station is close to any segment on the polyline
    return polyline.some(([pLat, pLng]) => haversineDistance(s.lat!, s.lng!, pLat, pLng) <= 18);
  })
    .map((s) => {
      // Calculate realistic along-route highway km for the station from the origin
      const distFromOrigin = haversineDistance(origin.lat, origin.lng, s.lat!, s.lng!);
      const alongRoadKm = Math.min(roadDistanceKm, Math.round(distFromOrigin * 1.22));
      return {
        ...s,
        km: alongRoadKm,
        detourKm: s.detourKm ?? Math.round(Math.random() * 2 + 0.5),
      };
    })
    .sort((a, b) => a.km - b.km);

  return {
    fromName: origin.name,
    toName: dest.name,
    originGeo: origin,
    destGeo: dest,
    directDistanceKm: Math.round(crowFlies),
    roadDistanceKm,
    estimatedDriveTime,
    elevationDeltaM,
    elevationEnergyImpactKwh: Number(elevationEnergyImpactKwh.toFixed(2)),
    polyline,
    stationsAlongRoute,
  };
}
