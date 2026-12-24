import ocmRawStations from "./ocm-stations.json";
import osmRawStations from "./osm-stations.json";
import { type Amenity, type ConnectorStatus } from "./types";

export type Connector = "CCS2" | "Type 2" | "CHAdeMO" | "Bharat DC-001";

export interface Station {
  id: string;
  name: string;
  brand: string;
  town: string;
  state: string; // "" when the source does not say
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
  access?: string;
  osmUrl?: string; // set only for OpenStreetMap records (ODbL)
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

export const STATIONS: Station[] = [];

// 0 means the listing gives no power rating
export const maxKw = (s: Station) => Math.max(0, ...s.connectors.map((c) => c.kw ?? 0));
export const powerLabel = (s: Station) => (maxKw(s) ? `${maxKw(s)} kW` : "Power unknown");
export const connectorLabel = (s: Station) =>
  Array.from(new Set(s.connectors.map((c) => c.type))).join(" / ") || "Connector unknown";

export const isDemoCorridor = (from: string, to: string) => {
  const f = from.trim().toLowerCase();
  const t = to.trim().toLowerCase();
  const okMadurai = (a: string, b: string) => a.startsWith("chennai") && b.startsWith("madurai");
  const okCbe = (a: string, b: string) => a.startsWith("chennai") && b.startsWith("coimbatore");
  return okMadurai(f, t) || okMadurai(t, f) || okCbe(f, t) || okCbe(t, f);
};

// Real charge points across India from Open Charge Map (see scripts/build-ocm-stations.py).
// Availability is not in this dataset, so sampleAvailable/sampleTotal stay 0.
interface OcmStation {
  id: string; name: string; operator: string; town: string; state: string; address: string;
  lat: number; lng: number; maxKw: number; connectors: ConnectorStatus[];
  pricePerKwh: number | null; source: { licence: string; dataProvider: string | null; name: string; poi: number };
  lastVerified: string | null;
}

const OCM_STATIONS: Station[] = (ocmRawStations as OcmStation[]).map((o) => ({
  id: o.id,
  name: o.name,
  brand: o.operator,
  town: o.town,
  state: o.state,
  address: o.address,
  km: 0,
  x: 500,
  y: 300,
  lat: o.lat,
  lng: o.lng,
  detourKm: 0,
  connectors: o.connectors,
  priceLabel: o.pricePerKwh !== null ? `₹${o.pricePerKwh} / kWh` : "Price not listed",
  sampleAvailable: 0,
  sampleTotal: 0,
  openNow: false,
  hours: "Hours not listed",
  amenities: [],
}));

// Charge points from OpenStreetMap, ODbL 1.0 (see scripts/build-osm-stations.py).
// Many records list no name, connector or power; those stay visibly unknown.
interface OsmStation {
  id: string; name: string | null; operator: string | null; town: string; state: string; address: string | null;
  lat: number; lng: number; connectors: ConnectorStatus[]; pricePerKwh: number | null; free: boolean;
  hours: string | null; access: string | null; source: { url: string };
}

const OSM_STATIONS: Station[] = (osmRawStations as OsmStation[]).map((o) => ({
  id: o.id,
  name: o.name ?? "Unnamed charging station",
  brand: o.operator ?? "Operator not listed",
  town: o.town,
  state: o.state,
  address: o.address ?? `${o.town}, ${o.state}`,
  km: 0,
  x: 500,
  y: 300,
  lat: o.lat,
  lng: o.lng,
  detourKm: 0,
  connectors: o.connectors,
  priceLabel:
    o.pricePerKwh !== null ? `₹${o.pricePerKwh} / kWh` : o.free ? "Listed as free" : "Price not listed",
  sampleAvailable: 0,
  sampleTotal: 0,
  openNow: o.hours === "24/7",
  hours: o.hours ?? "Hours not listed",
  amenities: [],
  access: o.access === "yes" ? "Public" : "Access not listed",
  osmUrl: o.source.url,
}));

export const ALL_DIRECTORY_STATIONS: Station[] = [...OCM_STATIONS, ...OSM_STATIONS];

// Stable numbering for map labels
export const STATION_NUMBER: Record<string, number> = Object.fromEntries(
  ALL_DIRECTORY_STATIONS.map((s, i) => [s.id, i + 1]),
);
