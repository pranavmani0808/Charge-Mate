import zeonRawStations from "./zeon-stations.json";
import chennaiRawStations from "./chennai-stations.json";
import regionalRawStations from "./tn-regional-stations.json";
import { type Amenity, type ConnectorStatus } from "./types";

export interface ZeonStationEntry {
  id: string;
  name: string;
  brand: string;
  town: string;
  state: string;
  url: string;
  kw: number;
  priceLabel: string;
  hours: string;
  openNow: boolean;
  amenities: string[];
  connectors: { type: Connector; kw: number; count: number }[];
}

export const ZEON_TN_STATIONS: ZeonStationEntry[] = zeonRawStations as ZeonStationEntry[];

export type Connector = "CCS2" | "Type 2" | "CHAdeMO" | "Bharat DC-001";

export interface Station {
  id: string;
  name: string;
  brand: string;
  town: string;
  address?: string;
  km: number; // km from Chennai along corridor
  x: number; // map coords (0-1000 x 0-640)
  y: number;
  lat?: number;
  lng?: number;
  detourKm: number;
  connectors: ConnectorStatus[];
  priceLabel: string;
  sampleAvailable: number;
  sampleTotal: number;
  openNow: boolean;
  hours: string;
  amenities: Amenity[];
}

export const BRANDS = [
  "Tata Power EZ",
  "Statiq",
  "ChargeZone",
  "Zeon",
  "Jio-bp pulse",
  "Relux Electric",
] as const;
export const CONNECTORS: Connector[] = ["CCS2", "Type 2", "CHAdeMO", "Bharat DC-001"];
export const POWER_TIERS = [
  { id: "60", label: "60 kW", min: 60, max: 119 },
  { id: "120", label: "120 kW", min: 120, max: 179 },
  { id: "180", label: "180 kW+", min: 180, max: 9999 },
] as const;

export interface EVProfile {
  id: string;
  name: string;
  batteryKwh: number;
  realHighwayRangeKm: number;
  maxChargeKw: number;
  connector: Connector;
  efficiencyWhPerKm: number;
}

export const EV_PROFILES: EVProfile[] = [
  {
    id: "custom",
    name: "Custom EV",
    batteryKwh: 40,
    realHighwayRangeKm: 300,
    maxChargeKw: 60,
    connector: "CCS2",
    efficiencyWhPerKm: 135,
  },
  {
    id: "nexon-lr",
    name: "Tata Nexon.ev (45 kWh Long Range)",
    batteryKwh: 45,
    realHighwayRangeKm: 340,
    maxChargeKw: 60,
    connector: "CCS2",
    efficiencyWhPerKm: 132,
  },
  {
    id: "nexon-mr",
    name: "Tata Nexon.ev (30 kWh Medium Range)",
    batteryKwh: 30,
    realHighwayRangeKm: 220,
    maxChargeKw: 30,
    connector: "CCS2",
    efficiencyWhPerKm: 136,
  },
  {
    id: "punch-ev",
    name: "Tata Punch.ev (35 kWh Long Range)",
    batteryKwh: 35,
    realHighwayRangeKm: 275,
    maxChargeKw: 50,
    connector: "CCS2",
    efficiencyWhPerKm: 127,
  },
  {
    id: "tiago-ev",
    name: "Tata Tiago.ev (24 kWh)",
    batteryKwh: 24,
    realHighwayRangeKm: 180,
    maxChargeKw: 25,
    connector: "CCS2",
    efficiencyWhPerKm: 133,
  },
  {
    id: "mg-zs",
    name: "MG ZS EV (50.3 kWh)",
    batteryKwh: 50.3,
    realHighwayRangeKm: 350,
    maxChargeKw: 80,
    connector: "CCS2",
    efficiencyWhPerKm: 143,
  },
  {
    id: "xuv400",
    name: "Mahindra XUV400 EL Pro (39.4 kWh)",
    batteryKwh: 39.4,
    realHighwayRangeKm: 285,
    maxChargeKw: 50,
    connector: "CCS2",
    efficiencyWhPerKm: 138,
  },
  {
    id: "byd-atto3",
    name: "BYD Atto 3 (60.48 kWh)",
    batteryKwh: 60.48,
    realHighwayRangeKm: 410,
    maxChargeKw: 88,
    connector: "CCS2",
    efficiencyWhPerKm: 147,
  },
  {
    id: "hyundai-ioniq5",
    name: "Hyundai Ioniq 5 (72.6 kWh)",
    batteryKwh: 72.6,
    realHighwayRangeKm: 480,
    maxChargeKw: 240,
    connector: "CCS2",
    efficiencyWhPerKm: 151,
  },
];

export const CORRIDOR = {
  from: "Chennai",
  to: "Madurai",
  distanceKm: 462,
  driveTime: "7 h 40 min",
  via: "NH 32 · NH 38",
};

// Corridor 1: NH 32 · NH 38 · NH 44 (Chennai -> Madurai -> Kanniyakumari)
export const CORRIDOR_TOWN_DISTANCES: Record<string, number> = {
  chennai: 0,
  chengalpattu: 58,
  tindivanam: 122,
  villupuram: 162,
  perambalur: 265,
  tiruchirappalli: 322,
  trichy: 322,
  melur: 418,
  madurai: 462,
  virudhunagar: 520,
  kovilpatti: 565,
  tirunelveli: 622,
  nagercoil: 685,
  kanniyakumari: 705,
  kanyakumari: 705,
};

// Corridor 2: NH 48 · NH 44 · NH 544 (Chennai -> Vellore -> Salem -> Coimbatore)
export const CBE_CORRIDOR_TOWN_DISTANCES: Record<string, number> = {
  chennai: 0,
  sriperumbudur: 42,
  kanchipuram: 72,
  walajapet: 110,
  ranipet: 110,
  vellore: 138,
  ambur: 185,
  vaniyambadi: 202,
  krishnagiri: 250,
  dharmapuri: 288,
  salem: 345,
  sankari: 382,
  erode: 405,
  perundurai: 435,
  avinashi: 460,
  coimbatore: 510,
};

export interface DynamicCorridor {
  from: string;
  to: string;
  startKm: number;
  endKm: number;
  distanceKm: number;
  driveTime: string;
  via: string;
  reversed: boolean;
}

export const getTripCorridor = (from: string, to: string): (DynamicCorridor & { corridorKey?: "madurai" | "coimbatore" }) | null => {
  const f = from.trim().toLowerCase();
  const t = to.trim().toLowerCase();

  // Check CBE corridor first if either endpoint matches CBE corridor towns
  const cbeKeys = Object.keys(CBE_CORRIDOR_TOWN_DISTANCES);
  const fCbe = cbeKeys.find((k) => f === k || f.startsWith(k) || k.startsWith(f));
  const tCbe = cbeKeys.find((k) => t === k || t.startsWith(k) || k.startsWith(t));

  const isCbeSpecific = (fCbe && ["coimbatore", "erode", "avinashi", "sankari", "vellore", "ambur", "vaniyambadi"].includes(fCbe)) ||
                        (tCbe && ["coimbatore", "erode", "avinashi", "sankari", "vellore", "ambur", "vaniyambadi"].includes(tCbe));

  if (isCbeSpecific && fCbe && tCbe && fCbe !== tCbe) {
    const km1 = CBE_CORRIDOR_TOWN_DISTANCES[fCbe];
    const km2 = CBE_CORRIDOR_TOWN_DISTANCES[tCbe];
    const reversed = km1 > km2;
    const startKm = Math.min(km1, km2);
    const endKm = Math.max(km1, km2);
    const distanceKm = endKm - startKm;
    const totalMinutes = Math.round((distanceKm / 60) * 60);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const driveTime = hours > 0 ? (mins > 0 ? `${hours} h ${mins} min` : `${hours} hours`) : `${mins} min`;

    return {
      from,
      to,
      startKm,
      endKm,
      distanceKm,
      driveTime,
      via: "NH 48 · NH 44 · NH 544",
      reversed,
      corridorKey: "coimbatore",
    };
  }

  // Fallback to South Highway corridor (Chennai -> Madurai -> Kanniyakumari)
  const fMatch = Object.keys(CORRIDOR_TOWN_DISTANCES).find(
    (k) => f === k || f.startsWith(k) || k.startsWith(f),
  );
  const tMatch = Object.keys(CORRIDOR_TOWN_DISTANCES).find(
    (k) => t === k || t.startsWith(k) || k.startsWith(t),
  );

  if (!fMatch || !tMatch || fMatch === tMatch) {
    return null;
  }

  const km1 = CORRIDOR_TOWN_DISTANCES[fMatch];
  const km2 = CORRIDOR_TOWN_DISTANCES[tMatch];
  const reversed = km1 > km2;
  const startKm = Math.min(km1, km2);
  const endKm = Math.max(km1, km2);
  const distanceKm = endKm - startKm;

  const totalMinutes = Math.round((distanceKm / 60) * 60);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const driveTime =
    hours > 0 ? (mins > 0 ? `${hours} h ${mins} min` : `${hours} hours`) : `${mins} min`;

  return {
    from,
    to,
    startKm,
    endKm,
    distanceKm,
    driveTime,
    via: endKm > 462 ? "NH 32 · NH 38 · NH 44" : "NH 32 · NH 38",
    reversed,
    corridorKey: "madurai",
  };
};

// Real Highway NH 32 · NH 38 · NH 44 polyline sampled geographically from Chennai to Kanniyakumari
export const ROUTE_POINTS: [number, number][] = [
  [857, 94], [831, 101], [820, 118], [802, 134], [790, 149], [773, 165],
  [752, 179], [732, 193], [716, 210], [701, 225], [681, 239], [653, 250],
  [632, 263], [611, 278], [596, 294], [584, 312], [567, 327], [553, 342],
  [534, 357], [518, 373], [492, 384], [476, 398], [464, 415], [452, 428],
  [432, 439], [428, 457], [423, 475], [419, 493], [404, 509], [393, 527],
  [388, 544], [388, 559], [373, 574], [361, 590], [356, 607], [349, 621]
];

export const TOWNS = [
  { name: "Chennai", x: 857, y: 94, major: true },
  { name: "Chengalpattu", x: 804, y: 136 },
  { name: "Tindivanam", x: 742, y: 184 },
  { name: "Villupuram", x: 711, y: 214 },
  { name: "Perambalur", x: 599, y: 289 },
  { name: "Tiruchirappalli", x: 566, y: 336, major: true },
  { name: "Melur", x: 497, y: 416 },
  { name: "Madurai", x: 457, y: 427, major: true },
  { name: "Virudhunagar", x: 428, y: 465 },
  { name: "Kovilpatti", x: 411, y: 506 },
  { name: "Tirunelveli", x: 390, y: 555, major: true },
  { name: "Kanniyakumari", x: 349, y: 621, major: true },
];

export const STATIONS: Station[] = [
  // --- Chennai ---
  {
    id: "chn-01",
    name: "Alandur Metro Station Hub",
    brand: "Tata Power EZ",
    town: "Chennai",
    address: "Alandur Metro Car Parking, Guindy / GST Road, Chennai, Tamil Nadu 600016",
    km: 15,
    x: 835,
    y: 97,
    lat: 13.00420,
    lng: 80.20150,
    detourKm: 0.1,
    connectors: [{ type: "CCS2", kw: 60, count: 2 }, { type: "Type 2", kw: 22, count: 2 }],
    priceLabel: "₹18–21 / kWh",
    sampleAvailable: 3,
    sampleTotal: 4,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Metro connectivity", category: "other" },
      { name: "Parking", category: "parking" },
      { name: "Restrooms", category: "restroom" },
    ],
    connectors: [
      { type: "CCS2", kw: 60, count: 2, available: 1 },
      { type: "Type 2", kw: 22, count: 2, available: 2 },
    ],
  },
  {
    id: "chn-02",
    name: "Nexus Vijaya Mall Vadapalani",
    brand: "Jio-bp pulse",
    town: "Chennai",
    address: "183, NSK Salai, Arcot Road, Vadapalani, Chennai, Tamil Nadu 600026",
    km: 18,
    x: 832,
    y: 100,
    lat: 13.05080,
    lng: 80.20960,
    detourKm: 0.5,
    connectors: [
      { type: "CCS2", kw: 120, count: 2, available: 1 },
      { type: "Type 2", kw: 7, count: 2, available: 2 },
    ],
    priceLabel: "₹20–24 / kWh",
    sampleAvailable: 2,
    sampleTotal: 4,
    openNow: true,
    hours: "10 am – 11 pm",
    amenities: [
      { name: "Shopping Mall", category: "shopping" },
      { name: "Food Court", category: "food" },
      { name: "Restrooms", category: "restroom" },
      { name: "Multiplex", category: "multiplex" },
    ],
  },
  {
    id: "chn-03",
    name: "Aerohub Chennai Airport MLCP Hub",
    brand: "Zeon",
    town: "Chennai",
    address: "Ground Floor C-03 & F-8, Aerohub Multi-Level Parking, Chennai International Airport, Meenambakkam, Chennai 600016",
    km: 19,
    x: 830,
    y: 105,
    lat: 12.98175,
    lng: 80.16553,
    detourKm: 0.2,
    connectors: [
      { type: "CCS2", kw: 120, count: 4, available: 3 },
      { type: "Type 2", kw: 22, count: 2, available: 2 },
    ],
    priceLabel: "₹21–25 / kWh",
    sampleAvailable: 4,
    sampleTotal: 6,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Airport Terminal", category: "other" },
      { name: "Food Court", category: "food" },
      { name: "Parking", category: "parking" },
      { name: "Restrooms", category: "restroom" },
    ],
  },
  {
    id: "chn-04",
    name: "Ampa Skyone Mall Fast Hub",
    brand: "Zeon",
    town: "Chennai",
    address: "1, Nelson Manickam Road, Aminjikarai, Chennai, Tamil Nadu 600030",
    km: 16,
    x: 836,
    y: 95,
    lat: 13.06830,
    lng: 80.22610,
    detourKm: 0.8,
    connectors: [{ type: "CCS2", kw: 180, count: 2, available: 2 }],
    priceLabel: "₹21–25 / kWh",
    sampleAvailable: 2,
    sampleTotal: 2,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Shopping Mall", category: "shopping" },
      { name: "Multiplex", category: "multiplex" },
      { name: "Café", category: "cafe" },
      { name: "Restrooms", category: "restroom" },
    ],
  },
  {
    id: "chn-05",
    name: "Grand Square Mall Velachery",
    brand: "Zeon",
    town: "Chennai",
    address: "137, Velachery - Tambaram Main Road, Velachery, Chennai, Tamil Nadu 600042",
    km: 21,
    x: 834,
    y: 110,
    lat: 12.97206,
    lng: 80.21996,
    detourKm: 1.2,
    connectors: [{ type: "CCS2", kw: 120, count: 2, available: 1 }],
    priceLabel: "₹21–25 / kWh",
    sampleAvailable: 1,
    sampleTotal: 2,
    openNow: true,
    hours: "10 am – 11 pm",
    amenities: [
      { name: "Shopping Mall", category: "shopping" },
      { name: "Cinema", category: "multiplex" },
      { name: "Food Court", category: "food" },
      { name: "Parking", category: "parking" },
    ],
  },
  {
    id: "chn-06",
    name: "Tata Power EZ Mylapore Hub",
    brand: "Tata Power EZ",
    town: "Chennai",
    address: "164, Dr. Radha Krishnan Salai, Mylapore, Chennai, Tamil Nadu 600004",
    km: 17,
    x: 838,
    y: 98,
    lat: 13.04640,
    lng: 80.26140,
    detourKm: 1.5,
    connectors: [
      { type: "CCS2", kw: 60, count: 2, available: 1 },
      { type: "Type 2", kw: 22, count: 1, available: 1 },
    ],
    priceLabel: "₹18–22 / kWh",
    sampleAvailable: 2,
    sampleTotal: 3,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Restaurant", category: "food" },
      { name: "Restrooms", category: "restroom" },
      { name: "Parking", category: "parking" },
    ],
  },

  // --- Chengalpattu ---
  {
    id: "cgl-01",
    name: "GST Road Highway Plaza",
    brand: "Tata Power EZ",
    town: "Chengalpattu",
    km: 58,
    x: 802,
    y: 134,
    lat: 12.72276,
    lng: 79.98163,
    detourKm: 0.4,
    connectors: [
      { type: "CCS2", kw: 60, count: 2, available: 2 },
      { type: "Type 2", kw: 22, count: 1, available: 1 },
    ],
    priceLabel: "₹18–22 / kWh",
    sampleAvailable: 2,
    sampleTotal: 3,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Restrooms", category: "restroom" },
      { name: "Café", category: "cafe" },
      { name: "Parking", category: "parking" },
    ],
  },
  {
    id: "cgl-02",
    name: "Mahindra World City Hub",
    brand: "Statiq",
    town: "Chengalpattu",
    km: 64,
    x: 792,
    y: 144,
    lat: 12.67649,
    lng: 79.95860,
    detourKm: 3.2,
    connectors: [{ type: "CCS2", kw: 120, count: 2, available: 1 }],
    priceLabel: "₹20–24 / kWh",
    sampleAvailable: 1,
    sampleTotal: 2,
    openNow: true,
    hours: "6 am – 11 pm",
    amenities: [
      { name: "Parking", category: "parking" },
      { name: "Wi-Fi", category: "wifi" },
    ],
  },

  // --- Tindivanam & Villupuram ---
  {
    id: "vpm-02",
    name: "Tindivanam Toll Rest Stop",
    brand: "Jio-bp pulse",
    town: "Tindivanam",
    km: 122,
    x: 749,
    y: 180,
    lat: 12.27044,
    lng: 79.68889,
    detourKm: 0.2,
    connectors: [
      { type: "CCS2", kw: 60, count: 1, available: 0 },
      { type: "Bharat DC-001", kw: 15, count: 1, available: 0 },
    ],
    priceLabel: "₹19–23 / kWh",
    sampleAvailable: 0,
    sampleTotal: 2,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Fuel station", category: "fuel" },
      { name: "Restrooms", category: "restroom" },
    ],
  },
  {
    id: "tin-01",
    name: "Aha Karuppatti Coffee Station",
    brand: "Zeon",
    town: "Tindivanam",
    km: 128,
    x: 743,
    y: 184,
    lat: 12.22909,
    lng: 79.65424,
    detourKm: 0.3,
    connectors: [{ type: "CCS2", kw: 120, count: 2, available: 2 }],
    priceLabel: "₹21–25 / kWh",
    sampleAvailable: 2,
    sampleTotal: 2,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Café", category: "cafe" },
      { name: "Restrooms", category: "restroom" },
      { name: "Seating area", category: "other" },
    ],
  },
  {
    id: "vpm-01",
    name: "Villupuram Bypass Food Court",
    brand: "ChargeZone",
    town: "Villupuram",
    km: 162,
    x: 714,
    y: 211,
    lat: 11.97117,
    lng: 79.50255,
    detourKm: 0.8,
    connectors: [
      { type: "CCS2", kw: 180, count: 2, available: 2 },
      { type: "CHAdeMO", kw: 50, count: 1, available: 1 },
    ],
    priceLabel: "₹22–26 / kWh",
    sampleAvailable: 3,
    sampleTotal: 3,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Restaurant", category: "food" },
      { name: "Restrooms", category: "restroom" },
      { name: "Shaded parking", category: "parking" },
    ],
  },

  // --- Perambalur ---
  {
    id: "pmb-01",
    name: "Perambalur NH Motel",
    brand: "Zeon",
    town: "Perambalur",
    km: 265,
    x: 605,
    y: 281,
    lat: 11.30781,
    lng: 78.91525,
    detourKm: 1.1,
    connectors: [{ type: "CCS2", kw: 120, count: 2, available: 1 }],
    priceLabel: "₹21–25 / kWh",
    sampleAvailable: 1,
    sampleTotal: 2,
    openNow: false,
    hours: "7 am – 10 pm",
    amenities: [
      { name: "Restaurant", category: "food" },
      { name: "Parking", category: "parking" },
    ],
  },
  {
    id: "pmb-02",
    name: "Hotel Aswins Veg NH45 Bay",
    brand: "Relux Electric",
    town: "Perambalur",
    km: 270,
    x: 602,
    y: 287,
    lat: 11.26700,
    lng: 78.89757,
    detourKm: 0.3,
    connectors: [
      { type: "CCS2", kw: 60, count: 2, available: 2 },
      { type: "Type 2", kw: 22, count: 1, available: 1 },
    ],
    priceLabel: "₹19–22 / kWh",
    sampleAvailable: 2,
    sampleTotal: 3,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Pure Veg Restaurant", category: "food" },
      { name: "Restrooms", category: "restroom" },
      { name: "EV Charging Bay", category: "other" },
    ],
  },

  // --- Tiruchirappalli (Trichy) ---
  {
    id: "try-02",
    name: "Samayapuram Temple Road",
    brand: "Statiq",
    town: "Tiruchirappalli",
    km: 310,
    x: 574,
    y: 320,
    lat: 10.94008,
    lng: 78.75539,
    detourKm: 1.6,
    connectors: [
      { type: "CCS2", kw: 60, count: 2, available: 1 },
      { type: "CHAdeMO", kw: 50, count: 1, available: 1 },
    ],
    priceLabel: "₹18–22 / kWh",
    sampleAvailable: 2,
    sampleTotal: 3,
    openNow: true,
    hours: "5 am – 11 pm",
    amenities: [
      { name: "Tea stall", category: "cafe" },
      { name: "Parking", category: "parking" },
    ],
  },
  {
    id: "try-03",
    name: "Gowri Parvathi Bhavan Hub",
    brand: "Zeon",
    town: "Tiruchirappalli",
    km: 318,
    x: 570,
    y: 325,
    lat: 10.88552,
    lng: 78.71725,
    detourKm: 0.5,
    connectors: [{ type: "CCS2", kw: 120, count: 2, available: 2 }],
    priceLabel: "₹21–25 / kWh",
    sampleAvailable: 2,
    sampleTotal: 2,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Restaurant", category: "food" },
      { name: "Restrooms", category: "restroom" },
      { name: "Coffee Shop", category: "cafe" },
    ],
  },
  {
    id: "try-01",
    name: "Trichy Ring Road Charging Bay",
    brand: "Tata Power EZ",
    town: "Tiruchirappalli",
    km: 322,
    x: 566,
    y: 332,
    lat: 10.85285,
    lng: 78.71349,
    detourKm: 2.4,
    connectors: [
      { type: "CCS2", kw: 180, count: 4, available: 3 },
      { type: "Type 2", kw: 22, count: 2, available: 2 },
    ],
    priceLabel: "₹22–26 / kWh",
    sampleAvailable: 4,
    sampleTotal: 6,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Mall", category: "shopping" },
      { name: "Food court", category: "food" },
      { name: "Restrooms", category: "restroom" },
      { name: "Wi-Fi", category: "wifi" },
    ],
  },

  // --- Melur & Madurai ---
  {
    id: "mdu-02",
    name: "Melur Road EV Point",
    brand: "Zeon",
    town: "Melur",
    km: 418,
    x: 480,
    y: 392,
    lat: 10.21177,
    lng: 78.22081,
    detourKm: 0.6,
    connectors: [
      { type: "CCS2", kw: 60, count: 2, available: 1 },
      { type: "Type 2", kw: 22, count: 1, available: 0 },
    ],
    priceLabel: "₹18–21 / kWh",
    sampleAvailable: 1,
    sampleTotal: 3,
    openNow: true,
    hours: "6 am – 10 pm",
    amenities: [
      { name: "Parking", category: "parking" },
      { name: "Restrooms", category: "restroom" },
    ],
  },
  {
    id: "mdu-03",
    name: "BP Othakadai NH 45H Station",
    brand: "Statiq",
    town: "Melur",
    km: 432,
    x: 468,
    y: 408,
    lat: 10.10069,
    lng: 78.17711,
    detourKm: 0.4,
    connectors: [{ type: "CCS2", kw: 120, count: 2, available: 2 }],
    priceLabel: "₹20–24 / kWh",
    sampleAvailable: 2,
    sampleTotal: 2,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Fuel Station", category: "fuel" },
      { name: "Convenience Store", category: "shopping" },
      { name: "Restrooms", category: "restroom" },
    ],
  },
  {
    id: "mdu-01",
    name: "Madurai Mattuthavani Hub",
    brand: "ChargeZone",
    town: "Madurai",
    address: "Courtyard by Marriott, 168 Alagar Kovil Main Road, KK Nagar, Madurai 625002",
    km: 452,
    x: 457,
    y: 423,
    lat: 9.94050,
    lng: 78.13870,
    detourKm: 1.9,
    connectors: [{ type: "CCS2", kw: 120, count: 3, available: 2 }],
    priceLabel: "₹20–24 / kWh",
    sampleAvailable: 2,
    sampleTotal: 3,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Bus terminus", category: "other" },
      { name: "Restrooms", category: "restroom" },
      { name: "Food", category: "food" },
    ],
  },
  // --- Tirunelveli & Kanniyakumari corridor extensions ---
  {
    id: "tnv-01",
    name: "Tirunelveli Bypass Fast Charging Station",
    brand: "Tata Power EZ",
    town: "Tirunelveli",
    address: "Regency by GRT Hotels, 10 A/1 B, Trivandrum Road, Vannarpettai, Tirunelveli 627003",
    km: 622,
    x: 385,
    y: 560,
    lat: 8.72500,
    lng: 77.68400,
    detourKm: 0.8,
    connectors: [{ type: "CCS2", kw: 60, count: 2, available: 2 }],
    priceLabel: "₹19–23 / kWh",
    sampleAvailable: 2,
    sampleTotal: 2,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Restrooms", category: "restroom" },
      { name: "Food", category: "food" },
      { name: "Parking", category: "parking" },
    ],
  },
  {
    id: "kky-01",
    name: "Cape Comorin Coastal Charging Hub",
    brand: "Zeon",
    town: "Kanniyakumari",
    address: "Carnival City, Four-Lane NH 44, Thovalai, Nagercoil / Kanniyakumari 629302",
    km: 705,
    x: 349,
    y: 620,
    lat: 8.23120,
    lng: 77.50600,
    detourKm: 0.3,
    connectors: [
      { type: "CCS2", kw: 120, count: 2, available: 2 },
      { type: "Type 2", kw: 22, count: 1, available: 1 },
    ],
    priceLabel: "₹21–25 / kWh",
    sampleAvailable: 3,
    sampleTotal: 3,
    openNow: true,
    hours: "24 hours",
    amenities: [
      { name: "Scenic View", category: "other" },
      { name: "Restrooms", category: "restroom" },
      { name: "Food", category: "food" },
      { name: "Parking", category: "parking" },
    ],
  },
// --- Chennai to Coimbatore NH 48 / NH 44 / NH 544 Corridor ---
  {
    "id": "cbe-cor-01",
    "name": "Sriperumbudur Highway Fast Bay",
    "brand": "Tata Power EZ",
    "town": "Sriperumbudur",
    "address": "NH 48 Chennai-Bengaluru Highway, Sriperumbudur, Tamil Nadu 602105",
    "corridor": "chennai-coimbatore",
    "km": 42,
    "x": 800,
    "y": 105,
    "lat": 12.9675,
    "lng": 79.9431,
    "detourKm": 0.2,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 60,
        "count": 2,
        "available": 2
      },
      {
        "type": "Type 2",
        "kw": 22,
        "count": 2,
        "available": 2
      }
    ],
    "priceLabel": "₹18–21 / kWh",
    "sampleAvailable": 4,
    "sampleTotal": 4,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Highway Food Court",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      },
      {
        "name": "Parking",
        "category": "parking"
      }
    ]
  },
  {
    "id": "cbe-cor-02",
    "name": "Kanchipuram Toll Plaza Hub",
    "brand": "Relux Electric",
    "town": "Kanchipuram",
    "address": "Near Kanchipuram Toll Plaza, NH 48, Tamil Nadu 631502",
    "corridor": "chennai-coimbatore",
    "km": 72,
    "x": 750,
    "y": 115,
    "lat": 12.8342,
    "lng": 79.7036,
    "detourKm": 0.4,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 120,
        "count": 2,
        "available": 1
      },
      {
        "type": "Type 2",
        "kw": 22,
        "count": 2,
        "available": 2
      }
    ],
    "priceLabel": "₹19–23 / kWh",
    "sampleAvailable": 3,
    "sampleTotal": 4,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "A2B Restaurant",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      },
      {
        "name": "EV Bay",
        "category": "parking"
      }
    ]
  },
  {
    "id": "cbe-cor-03",
    "name": "Vellore Regency Samera Hub",
    "brand": "Zeon",
    "town": "Vellore",
    "address": "Regency Samera by GRT Hotels, Green Circle, NH 48, Vellore, Tamil Nadu 632004",
    "corridor": "chennai-coimbatore",
    "km": 138,
    "x": 670,
    "y": 135,
    "lat": 12.9295,
    "lng": 79.1364,
    "detourKm": 0.3,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 120,
        "count": 2,
        "available": 2
      },
      {
        "type": "Type 2",
        "kw": 22,
        "count": 1,
        "available": 1
      }
    ],
    "priceLabel": "₹21–25 / kWh",
    "sampleAvailable": 3,
    "sampleTotal": 3,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Hotel & Dining",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      },
      {
        "name": "Wi-Fi",
        "category": "wifi"
      },
      {
        "name": "Parking",
        "category": "parking"
      }
    ]
  },
  {
    "id": "cbe-cor-04",
    "name": "Ambur Highway Food Plaza",
    "brand": "Statiq",
    "town": "Ambur",
    "address": "NH 48 Bypass, Ambur, Tamil Nadu 635802",
    "corridor": "chennai-coimbatore",
    "km": 185,
    "x": 600,
    "y": 155,
    "lat": 12.7904,
    "lng": 78.7166,
    "detourKm": 0.2,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 60,
        "count": 2,
        "available": 1
      },
      {
        "type": "Type 2",
        "kw": 11,
        "count": 1,
        "available": 1
      }
    ],
    "priceLabel": "₹19–22 / kWh",
    "sampleAvailable": 2,
    "sampleTotal": 3,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Star Biryani Restaurant",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      }
    ]
  },
  {
    "id": "cbe-cor-05",
    "name": "Vaniyambadi KFC & Express Bay",
    "brand": "Zeon",
    "town": "Vaniyambadi",
    "address": "Chengilikuppam, NH 48, Vaniyambadi, Tamil Nadu 635751",
    "corridor": "chennai-coimbatore",
    "km": 202,
    "x": 570,
    "y": 165,
    "lat": 12.6841,
    "lng": 78.6189,
    "detourKm": 0.1,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 120,
        "count": 2,
        "available": 2
      }
    ],
    "priceLabel": "₹21–25 / kWh",
    "sampleAvailable": 2,
    "sampleTotal": 2,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "KFC & Cafe",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      },
      {
        "name": "Parking",
        "category": "parking"
      }
    ]
  },
  {
    "id": "cbe-cor-06",
    "name": "Dharmapuri NH 44 Gateway Hub",
    "brand": "ChargeZone",
    "town": "Dharmapuri",
    "address": "Salem-Bangalore Highway NH 44, Dharmapuri, Tamil Nadu 636701",
    "corridor": "chennai-coimbatore",
    "km": 288,
    "x": 480,
    "y": 210,
    "lat": 12.1211,
    "lng": 78.1584,
    "detourKm": 0.5,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 180,
        "count": 2,
        "available": 2
      },
      {
        "type": "CHAdeMO",
        "kw": 50,
        "count": 1,
        "available": 1
      }
    ],
    "priceLabel": "₹20–24 / kWh",
    "sampleAvailable": 3,
    "sampleTotal": 3,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Highway Motel & Food Court",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      },
      {
        "name": "Parking",
        "category": "parking"
      }
    ]
  },
  {
    "id": "cbe-cor-07",
    "name": "Salem Junction Fast Charging Plaza",
    "brand": "Tata Power EZ",
    "town": "Salem",
    "address": "NH 544 / NH 44 Interchange, Kandampatty, Salem, Tamil Nadu 636005",
    "corridor": "chennai-coimbatore",
    "km": 345,
    "x": 420,
    "y": 255,
    "lat": 11.6492,
    "lng": 78.1215,
    "detourKm": 0.8,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 180,
        "count": 4,
        "available": 3
      },
      {
        "type": "Type 2",
        "kw": 22,
        "count": 2,
        "available": 2
      }
    ],
    "priceLabel": "₹21–25 / kWh",
    "sampleAvailable": 5,
    "sampleTotal": 6,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Junior Kuppanna & A2B",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      },
      {
        "name": "Shaded Bay",
        "category": "parking"
      }
    ]
  },
  {
    "id": "cbe-cor-08",
    "name": "Sankari Bypass EV Rest Stop",
    "brand": "Relux Electric",
    "town": "Sankari",
    "address": "Salem-Coimbatore Expressway NH 544, Sankari, Tamil Nadu 637301",
    "corridor": "chennai-coimbatore",
    "km": 382,
    "x": 370,
    "y": 280,
    "lat": 11.4883,
    "lng": 77.8682,
    "detourKm": 0.3,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 120,
        "count": 2,
        "available": 2
      }
    ],
    "priceLabel": "₹20–23 / kWh",
    "sampleAvailable": 2,
    "sampleTotal": 2,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Pure Veg Restaurant",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      }
    ]
  },
  {
    "id": "cbe-cor-09",
    "name": "Chithode Texvalley Mall Hub",
    "brand": "Zeon",
    "town": "Erode",
    "address": "Texvalley Mall, Gangapuram, NH 544, Chithode, Erode, Tamil Nadu 638102",
    "corridor": "chennai-coimbatore",
    "km": 405,
    "x": 335,
    "y": 295,
    "lat": 11.3912,
    "lng": 77.6534,
    "detourKm": 0.2,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 120,
        "count": 4,
        "available": 3
      },
      {
        "type": "Type 2",
        "kw": 22,
        "count": 2,
        "available": 2
      }
    ],
    "priceLabel": "₹21–25 / kWh",
    "sampleAvailable": 5,
    "sampleTotal": 6,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Shopping Mall",
        "category": "shopping"
      },
      {
        "name": "Food Court",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      }
    ]
  },
  {
    "id": "cbe-cor-10",
    "name": "Avinashi Annapoorna Expressway Bay",
    "brand": "Zeon",
    "town": "Avinashi",
    "address": "Sree Annapoorna Sree Gowrishankar, NH 544 Avinashi Bypass, Tamil Nadu 641654",
    "corridor": "chennai-coimbatore",
    "km": 460,
    "x": 260,
    "y": 320,
    "lat": 11.1925,
    "lng": 77.2681,
    "detourKm": 0.2,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 120,
        "count": 2,
        "available": 2
      },
      {
        "type": "Type 2",
        "kw": 22,
        "count": 2,
        "available": 1
      }
    ],
    "priceLabel": "₹21–25 / kWh",
    "sampleAvailable": 3,
    "sampleTotal": 4,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Annapoorna Restaurant",
        "category": "food"
      },
      {
        "name": "Coffee & Tea",
        "category": "cafe"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      }
    ]
  },
  {
    "id": "cbe-cor-11",
    "name": "Coimbatore Peelamedu Fun Republic Hub",
    "brand": "Zeon",
    "town": "Coimbatore",
    "address": "Fun Republic Mall, Avinashi Road, Peelamedu, Coimbatore, Tamil Nadu 641004",
    "corridor": "chennai-coimbatore",
    "km": 505,
    "x": 200,
    "y": 340,
    "lat": 11.0264,
    "lng": 77.0028,
    "detourKm": 0.5,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 120,
        "count": 4,
        "available": 3
      },
      {
        "type": "Type 2",
        "kw": 22,
        "count": 2,
        "available": 2
      }
    ],
    "priceLabel": "₹21–25 / kWh",
    "sampleAvailable": 5,
    "sampleTotal": 6,
    "openNow": true,
    "hours": "24 hours",
    "amenities": [
      {
        "name": "Shopping Mall",
        "category": "shopping"
      },
      {
        "name": "Food Court",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      },
      {
        "name": "Cinema",
        "category": "multiplex"
      }
    ]
  },
  {
    "id": "cbe-cor-12",
    "name": "Coimbatore Brookefields Urban Supercharger",
    "brand": "ChargeZone",
    "town": "Coimbatore",
    "address": "Brookefields Mall, 67-71, Dr Krishnasamy Mudaliar Rd, Coimbatore, Tamil Nadu 641001",
    "corridor": "chennai-coimbatore",
    "km": 510,
    "x": 195,
    "y": 345,
    "lat": 11.0118,
    "lng": 76.9582,
    "detourKm": 1.2,
    "connectors": [
      {
        "type": "CCS2",
        "kw": 180,
        "count": 2,
        "available": 1
      },
      {
        "type": "CCS2",
        "kw": 60,
        "count": 2,
        "available": 2
      }
    ],
    "priceLabel": "₹20–24 / kWh",
    "sampleAvailable": 3,
    "sampleTotal": 4,
    "openNow": true,
    "hours": "10 am – 11 pm",
    "amenities": [
      {
        "name": "Brookefields Mall",
        "category": "shopping"
      },
      {
        "name": "Food Court",
        "category": "food"
      },
      {
        "name": "Restrooms",
        "category": "restroom"
      }
    ]
  },
];

export const maxKw = (s: Station) => Math.max(...s.connectors.map((c) => c.kw));

export const isDemoCorridor = (from: string, to: string) => {
  const f = from.trim().toLowerCase();
  const t = to.trim().toLowerCase();
  const okMadurai = (a: string, b: string) => a.startsWith("chennai") && b.startsWith("madurai");
  const okCbe = (a: string, b: string) => a.startsWith("chennai") && b.startsWith("coimbatore");
  return okMadurai(f, t) || okMadurai(t, f) || okCbe(f, t) || okCbe(t, f);
};

// Coordinate mapping by city/town for realistic map view
const CITY_COORDS: Record<string, [number, number]> = {
  chennai: [13.0827, 80.2707],
  coimbatore: [11.0168, 76.9558],
  madurai: [9.9252, 78.1198],
  salem: [11.6643, 78.1460],
  tiruchirappalli: [10.7905, 78.7047],
  dindigul: [10.3673, 77.9803],
  tiruppur: [11.1085, 77.3411],
  erode: [11.3410, 77.7172],
  ooty: [11.4102, 76.6950],
  thanjavur: [10.7870, 79.1378],
  tindivanam: [12.2333, 79.6500],
  karur: [10.9601, 78.0766],
  tuticorin: [8.7642, 78.1348],
  vellore: [12.9165, 79.1325],
  kallakurichi: [11.7383, 78.9639],
  kanchipuram: [12.8342, 79.7036],
  namakkal: [11.2189, 78.1674],
  villupuram: [11.9401, 79.4861],
  chengalpattu: [12.6841, 79.9836],
  perambalur: [11.2333, 78.8833],
  cuddalore: [11.7480, 79.7714],
  hosur: [12.7409, 77.8253],
};

// Convert string amenities to categorized format for Zeon stations
function stringToAmenity(str: string): Amenity {
  const lower = str.toLowerCase();
  if (lower.includes("food") || lower.includes("restaurant") || lower.includes("cafe") || lower.includes("tea")) return { name: str, category: "food" };
  if (lower.includes("parking")) return { name: str, category: "parking" };
  if (lower.includes("restroom") || lower.includes("toilet")) return { name: str, category: "restroom" };
  if (lower.includes("wifi") || lower.includes("internet")) return { name: str, category: "wifi" };
  if (lower.includes("cafe") || lower.includes("coffee")) return { name: str, category: "cafe" };
  if (lower.includes("multiplex") || lower.includes("cinema") || lower.includes("movie")) return { name: str, category: "multiplex" };
  if (lower.includes("fuel") || lower.includes("petrol") || lower.includes("diesel")) return { name: str, category: "fuel" };
  if (lower.includes("shop") || lower.includes("mall") || lower.includes("store")) return { name: str, category: "shopping" };
  return { name: str, category: "other" };
}

// Converted comprehensive network stations from Zeon directory (273 stations)
export const ZEON_STATIONS_CONVERTED: Station[] = ZEON_TN_STATIONS.map((z) => {
  const tKey = z.town.toLowerCase();
  const baseCoord = CITY_COORDS[tKey] || [11.1271, 78.6569];
  const hash = (z.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % 20) - 10;
  const hash2 = (z.id.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 0) % 20) - 10;
  const lat = Number((baseCoord[0] + hash * 0.003).toFixed(5));
  const lng = Number((baseCoord[1] + hash2 * 0.003).toFixed(5));

  const rawConnectors = z.connectors && z.connectors.length > 0 ? z.connectors : [{ type: "CCS2", kw: z.kw || 60, count: 2 }];
  const connectors: ConnectorStatus[] = rawConnectors.map((c) => ({ ...c, available: c.count }));

  return {
    id: z.id,
    name: z.name,
    brand: "Zeon",
    town: z.town,
    km: 0,
    x: 500,
    y: 300,
    lat,
    lng,
    detourKm: 0.8,
    connectors,
    priceLabel: z.priceLabel || "₹21–25 / kWh",
    sampleAvailable: z.openNow ? 2 : 0,
    sampleTotal: 2,
    openNow: z.openNow,
    hours: z.hours || "24 hours",
    amenities: z.amenities.map(stringToAmenity),
  };
});

const CHENNAI_STATIONS_CONVERTED: Station[] = (chennaiRawStations as any[]).map((c, i) => {
  const connectors: ConnectorStatus[] = c.connectors.map((conn: any) => ({
    type: conn.type,
    kw: conn.kw,
    count: conn.count,
    available: Math.max(1, conn.count - 1),
  }));

  return {
    id: c.id,
    name: c.name,
    brand: c.brand,
    town: c.town,
    address: c.address,
    km: 0,
    x: 820,
    y: 110,
    lat: c.lat,
    lng: c.lng,
    detourKm: 0.5,
    connectors,
    priceLabel: c.priceLabel || "₹18–22 / kWh",
    sampleAvailable: 3,
    sampleTotal: 4,
    openNow: c.openNow ?? true,
    hours: c.hours || "24 hours",
    amenities: (c.amenities || []).map(stringToAmenity),
  };
});

const REGIONAL_STATIONS_CONVERTED: Station[] = (regionalRawStations as any[]).map((r) => {
  const connectors: ConnectorStatus[] = r.connectors.map((conn: any) => ({
    type: conn.type,
    kw: conn.kw,
    count: conn.count,
    available: Math.max(1, conn.count - 1),
  }));

  return {
    id: r.id,
    name: r.name,
    brand: r.brand,
    town: r.town,
    address: r.address,
    km: 0,
    x: 500,
    y: 300,
    lat: r.lat,
    lng: r.lng,
    detourKm: 0.5,
    connectors,
    priceLabel: r.priceLabel || "₹18–22 / kWh",
    sampleAvailable: 3,
    sampleTotal: 4,
    openNow: r.openNow ?? true,
    hours: r.hours || "24 hours",
    amenities: (r.amenities || []).map(stringToAmenity),
  };
});

// All station catalog for the full directory (combining highway corridor stations + network stations)
export const ALL_DIRECTORY_STATIONS: Station[] = [
  ...STATIONS,
  ...ZEON_STATIONS_CONVERTED.filter((zs) => !STATIONS.some((cs) => cs.id === zs.id)),
  ...CHENNAI_STATIONS_CONVERTED.filter((cs) => !STATIONS.some((s) => s.id === cs.id)),
  ...REGIONAL_STATIONS_CONVERTED.filter((rs) => !STATIONS.some((s) => s.id === rs.id)),
];

// Stable along-route numbering (Chennai = start)
export const STATION_NUMBER: Record<string, number> = Object.fromEntries(
  ALL_DIRECTORY_STATIONS.map((s, i) => [s.id, i + 1]),
);
