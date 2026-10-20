export type Connector = "CCS2" | "Type 2" | "CHAdeMO" | "Bharat DC-001";

export interface Station {
  id: string;
  name: string;
  brand: string;
  town: string;
  km: number; // km from Chennai along corridor
  x: number; // map coords (0-1000 x 0-640)
  y: number;
  detourKm: number;
  connectors: { type: Connector; kw: number; count: number }[];
  priceLabel: string;
  sampleAvailable: number;
  sampleTotal: number;
  openNow: boolean;
  hours: string;
  amenities: string[];
}

export const BRANDS = ["Tata Power EZ", "Statiq", "ChargeZone", "Zeon", "Jio-bp pulse"] as const;
export const CONNECTORS: Connector[] = ["CCS2", "Type 2", "CHAdeMO", "Bharat DC-001"];
export const POWER_TIERS = [
  { id: "60", label: "60 kW", min: 60, max: 119 },
  { id: "120", label: "120 kW", min: 120, max: 179 },
  { id: "180", label: "180 kW+", min: 180, max: 9999 },
] as const;

export const CORRIDOR = {
  from: "Chennai",
  to: "Madurai",
  distanceKm: 462,
  driveTime: "7 h 40 min",
  via: "NH 32 · NH 38",
};

// Route polyline in map space (Chennai top-right → Madurai bottom-left)
export const ROUTE_POINTS: [number, number][] = [
  [840, 80], [810, 140], [770, 190], [720, 250], [670, 300], [610, 330],
  [540, 360], [470, 380], [410, 410], [350, 450], [300, 500], [250, 560],
];

export const TOWNS = [
  { name: "Chennai", x: 840, y: 80, major: true },
  { name: "Chengalpattu", x: 790, y: 165 },
  { name: "Tindivanam", x: 735, y: 235 },
  { name: "Villupuram", x: 685, y: 288 },
  { name: "Perambalur", x: 545, y: 358 },
  { name: "Tiruchirappalli", x: 445, y: 392, major: true },
  { name: "Melur", x: 300, y: 500 },
  { name: "Madurai", x: 250, y: 560, major: true },
];

export const STATIONS: Station[] = [
  {
    id: "cgl-01", name: "GST Road Highway Plaza", brand: "Tata Power EZ", town: "Chengalpattu",
    km: 58, x: 800, y: 150, detourKm: 0.4,
    connectors: [{ type: "CCS2", kw: 60, count: 2 }, { type: "Type 2", kw: 22, count: 1 }],
    priceLabel: "₹18–22 / kWh", sampleAvailable: 2, sampleTotal: 3, openNow: true, hours: "24 hours",
    amenities: ["Restrooms", "Café", "Parking"],
  },
  {
    id: "cgl-02", name: "Mahindra World City Hub", brand: "Statiq", town: "Chengalpattu",
    km: 64, x: 775, y: 180, detourKm: 3.2,
    connectors: [{ type: "CCS2", kw: 120, count: 2 }],
    priceLabel: "₹20–24 / kWh", sampleAvailable: 1, sampleTotal: 2, openNow: true, hours: "6 am – 11 pm",
    amenities: ["Parking", "Wi-Fi"],
  },
  {
    id: "vpm-01", name: "Villupuram Bypass Food Court", brand: "ChargeZone", town: "Villupuram",
    km: 162, x: 692, y: 282, detourKm: 0.8,
    connectors: [{ type: "CCS2", kw: 180, count: 2 }, { type: "CHAdeMO", kw: 50, count: 1 }],
    priceLabel: "₹22–26 / kWh", sampleAvailable: 3, sampleTotal: 3, openNow: true, hours: "24 hours",
    amenities: ["Restaurant", "Restrooms", "Shaded parking"],
  },
  {
    id: "vpm-02", name: "Tindivanam Toll Rest Stop", brand: "Jio-bp pulse", town: "Tindivanam",
    km: 122, x: 732, y: 228, detourKm: 0.2,
    connectors: [{ type: "CCS2", kw: 60, count: 1 }, { type: "Bharat DC-001", kw: 15, count: 1 }],
    priceLabel: "₹19–23 / kWh", sampleAvailable: 0, sampleTotal: 2, openNow: true, hours: "24 hours",
    amenities: ["Fuel station", "Restrooms"],
  },
  {
    id: "pmb-01", name: "Perambalur NH Motel", brand: "Zeon", town: "Perambalur",
    km: 265, x: 560, y: 352, detourKm: 1.1,
    connectors: [{ type: "CCS2", kw: 120, count: 2 }],
    priceLabel: "₹21–25 / kWh", sampleAvailable: 1, sampleTotal: 2, openNow: false, hours: "7 am – 10 pm",
    amenities: ["Restaurant", "Parking"],
  },
  {
    id: "try-01", name: "Trichy Ring Road Charging Bay", brand: "Tata Power EZ", town: "Tiruchirappalli",
    km: 322, x: 452, y: 380, detourKm: 2.4,
    connectors: [{ type: "CCS2", kw: 180, count: 4 }, { type: "Type 2", kw: 22, count: 2 }],
    priceLabel: "₹22–26 / kWh", sampleAvailable: 4, sampleTotal: 6, openNow: true, hours: "24 hours",
    amenities: ["Mall", "Food court", "Restrooms", "Wi-Fi"],
  },
  {
    id: "try-02", name: "Samayapuram Temple Road", brand: "Statiq", town: "Tiruchirappalli",
    km: 310, x: 478, y: 372, detourKm: 1.6,
    connectors: [{ type: "CCS2", kw: 60, count: 2 }, { type: "CHAdeMO", kw: 50, count: 1 }],
    priceLabel: "₹18–22 / kWh", sampleAvailable: 2, sampleTotal: 3, openNow: true, hours: "5 am – 11 pm",
    amenities: ["Tea stall", "Parking"],
  },
  {
    id: "mdu-01", name: "Madurai Mattuthavani Hub", brand: "ChargeZone", town: "Madurai",
    km: 452, x: 262, y: 548, detourKm: 1.9,
    connectors: [{ type: "CCS2", kw: 120, count: 3 }],
    priceLabel: "₹20–24 / kWh", sampleAvailable: 2, sampleTotal: 3, openNow: true, hours: "24 hours",
    amenities: ["Bus terminus", "Restrooms", "Food"],
  },
  {
    id: "mdu-02", name: "Melur Road EV Point", brand: "Zeon", town: "Melur",
    km: 418, x: 305, y: 492, detourKm: 0.6,
    connectors: [{ type: "CCS2", kw: 60, count: 2 }, { type: "Type 2", kw: 22, count: 1 }],
    priceLabel: "₹18–21 / kWh", sampleAvailable: 1, sampleTotal: 3, openNow: true, hours: "6 am – 10 pm",
    amenities: ["Parking", "Restrooms"],
  },
];

export const maxKw = (s: Station) => Math.max(...s.connectors.map((c) => c.kw));

export const isDemoCorridor = (from: string, to: string) => {
  const f = from.trim().toLowerCase();
  const t = to.trim().toLowerCase();
  const ok = (a: string, b: string) => a.startsWith("chennai") && b.startsWith("madurai");
  return ok(f, t) || ok(t, f);
};

// Stable along-route numbering (Chennai = start)
export const STATION_NUMBER: Record<string, number> = Object.fromEntries(
  [...STATIONS].sort((a, b) => a.km - b.km).map((s, i) => [s.id, i + 1]),
);
