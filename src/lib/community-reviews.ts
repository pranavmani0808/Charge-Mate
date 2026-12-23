/**
 * Driver Community Check-ins and Reviews system.
 * Stored locally in localStorage with realistic seed reviews for verified corridors.
 */

export interface DriverReview {
  id: string;
  stationId: string;
  author: string;
  evModel: string;
  rating: number; // 1 to 5
  timestamp: string; // ISO date
  comment: string;
  chargerStatus: "worked_great" | "slow_charging" | "busy_queue" | "offline";
  amenityHighlights: string[]; // e.g. "Clean Washroom", "Good Food", "24/7 Security"
}

const STORAGE_KEY = "chargemate_driver_reviews";

const SEED_REVIEWS: Record<string, DriverReview[]> = {
  "station-02": [
    {
      id: "rev-seed-1",
      stationId: "station-02",
      author: "Karthik R.",
      evModel: "Tata Nexon.ev LR",
      rating: 5,
      timestamp: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
      comment: "Charged from 22% to 80% in 38 minutes. Peak power hit 57 kW. Cafe had clean restrooms and quick filter coffee.",
      chargerStatus: "worked_great",
      amenityHighlights: ["Clean Washroom", "Good Coffee", "Fast DC"],
    },
    {
      id: "rev-seed-2",
      stationId: "station-02",
      author: "Venkatesh S.",
      evModel: "MG ZS EV",
      rating: 4,
      timestamp: new Date(Date.now() - 26 * 3600 * 1000).toISOString(),
      comment: "Both guns working fine. Minor wait of 5 mins as another Nexon was finishing up. Good security.",
      chargerStatus: "worked_great",
      amenityHighlights: ["24/7 Security", "Food Court"],
    },
  ],
  "station-04": [
    {
      id: "rev-seed-3",
      stationId: "station-04",
      author: "Divya M.",
      evModel: "Hyundai Ioniq 5",
      rating: 5,
      timestamp: new Date(Date.now() - 14 * 3600 * 1000).toISOString(),
      comment: "Excellent high-speed charging. 120 kW dispenser gave steady 105 kW. Very easy highway access right beside NH.",
      chargerStatus: "worked_great",
      amenityHighlights: ["120 kW High Speed", "Highway Access", "Restaurant"],
    },
  ],
  "chn-03": [
    {
      id: "rev-seed-4",
      stationId: "chn-03",
      author: "Arun Kumar",
      evModel: "Tata Curvv EV",
      rating: 5,
      timestamp: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
      comment: "Aerohub MLCP parking spot is shaded and covered. Security helped guide to the bay. Mall food court right upstairs.",
      chargerStatus: "worked_great",
      amenityHighlights: ["Covered Parking", "Airport Mall", "Clean Washroom"],
    },
  ],
};

export function getStationReviews(stationId: string): DriverReview[] {
  if (typeof window === "undefined") return SEED_REVIEWS[stationId] || [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const stored: Record<string, DriverReview[]> = raw ? JSON.parse(raw) : {};
    const localReviews = stored[stationId] || [];
    const seed = SEED_REVIEWS[stationId] || [];
    // Combine local + seed without duplicates
    const combined = [...localReviews, ...seed.filter(s => !localReviews.some(l => l.id === s.id))];
    return combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  } catch {
    return SEED_REVIEWS[stationId] || [];
  }
}

export function addStationReview(review: Omit<DriverReview, "id" | "timestamp">): DriverReview {
  const newReview: DriverReview = {
    ...review,
    id: `rev-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const stored: Record<string, DriverReview[]> = raw ? JSON.parse(raw) : {};
      if (!stored[review.stationId]) {
        stored[review.stationId] = [];
      }
      stored[review.stationId].unshift(newReview);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    } catch {
      // ignore
    }
  }

  return newReview;
}
