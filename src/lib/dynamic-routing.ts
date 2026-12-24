import { ALL_DIRECTORY_STATIONS } from "@/lib/demo-data";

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
  udhagamandalam: { name: "Ooty", lat: 11.4102, lng: 76.695, elevationM: 2240 },
  thoothukudi: { name: "Thoothukudi", lat: 8.7642, lng: 78.1348, elevationM: 4 },
};

export function lookupTownGeo(query: string): TownGeo | null {
  const q = query.trim().toLowerCase();
  const direct = TN_TOWNS_GEO[q];
  if (direct) return direct;

  const key = Object.keys(TN_TOWNS_GEO).find(
    (k) => q.includes(k) || k.includes(q)
  );
  if (key) return TN_TOWNS_GEO[key]!;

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

export interface Climb {
  fromM: number;
  toM: number;
  deltaM: number;
  /** Extra battery energy for the climb, or negative for energy regained going down. */
  energyKwh: number;
}

/**
 * Height difference between two towns whose elevation is known, or null for any other pair.
 * Assumes a 1,700 kg loaded car: 1700 * 9.81 / 3.6e6 = 0.00463 kWh per metre.
 */
export function climbBetween(from: string, to: string): Climb | null {
  const a = TN_TOWNS_GEO[from.trim().toLowerCase()];
  const b = TN_TOWNS_GEO[to.trim().toLowerCase()];
  if (!a || !b) return null;
  const deltaM = b.elevationM - a.elevationM;
  const energyKwh = deltaM * 0.00463 * (deltaM > 0 ? 1 / 0.85 : 0.65);
  return { fromM: a.elevationM, toM: b.elevationM, deltaM, energyKwh: Number(energyKwh.toFixed(2)) };
}
