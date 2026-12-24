import { haversineDistance } from "@/hooks/useGeolocation";
import type { Station } from "./demo-data";

// A partner's own pin and a map listing of the same site are rarely on the exact same spot
export const SAME_SITE_KM = 0.1;

const squash = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

/** "Tata Power" and "Tata Power EZ Charge" are one network; "Statiq" and "Zeon" are not. */
export const sameNetwork = (a: string, b: string) => {
  const [x, y] = [squash(a), squash(b)];
  return Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x));
};

/**
 * Finds the open-map listing of a partner's station, so the live record can take its place and keep its id.
 * The network has to match as well as the location: rival chargers often share a car park.
 */
export const findListing = (
  partner: Pick<Station, "brand" | "lat" | "lng">,
  directory: Station[],
  taken: Set<string>,
): Station | undefined => {
  if (!partner.lat || !partner.lng) return undefined;
  let best: Station | undefined;
  let bestKm = SAME_SITE_KM;
  for (const s of directory) {
    if (!s.lat || !s.lng || Math.abs(s.lat - partner.lat) > 0.002 || taken.has(s.id)) continue;
    const km = haversineDistance(partner.lat, partner.lng, s.lat, s.lng);
    if (km <= bestKm && sameNetwork(s.brand, partner.brand)) {
      best = s;
      bestKm = km;
    }
  }
  return best;
};

/** Partner stations first, then every listing they do not replace. */
export const mergeCatalog = (partners: Station[], directory: Station[]): Station[] => {
  const replaced = new Set(partners.map((s) => s.id));
  return [...partners, ...directory.filter((s) => !replaced.has(s.id))];
};
