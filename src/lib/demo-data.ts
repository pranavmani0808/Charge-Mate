import ocmRawStations from "./ocm-stations.json";
import beeRawStations from "./bee-stations.json";
import osmRawStations from "./osm-stations.json";
import wrongPins from "./wrong-pins.json";
import tnLocations from "./tn-locations.json";
import tnAmenities from "./tn-amenities.json";
import tnNames from "./tn-names.json";
import { type Amenity, type AmenityCategory, type ConnectorStatus } from "./types";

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
  beeRecord?: string; // set only for records from the government (BEE) list
  location?: PinLocation; // set only in Tamil Nadu
  nameFrom?: string; // set when the listing has no name and another real source gave one
  photos?: string[]; // set only for stations sent in by their staff and approved
}

// Where a Tamil Nadu pin stands and how far it could be checked against OpenStreetMap, ODbL 1.0
// (see scripts/build-tn-locations.py). No pin was moved, and nobody has visited the sites.
export interface PinLocation {
  place?: string; // nearest village or area, within 3 km
  road?: string; // road the pin stands on
  check: "map" | "address" | "area" | "unchecked";
  why: string;
  osm?: string; // the OpenStreetMap fuel station that matches
}
const TN_LOCATIONS = tnLocations as Record<string, PinLocation>;
// Names for stations whose own listing has none (see scripts/build-tn-locations.py)
const TN_NAMES = tnNames as Record<string, { name: string; from: string }>;

export const LOCATION_CHECKS: Record<PinLocation["check"], string> = {
  map: "Exact location verified",
  address: "Location matches the listed address",
  area: "Only the wider area is checked",
  unchecked: "Location not checked",
};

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
  { id: "slow", label: "Under 25 kW", min: 0.1, max: 24.9 },
  { id: "25", label: "25–59 kW", min: 25, max: 59.9 },
  { id: "60", label: "60–119 kW", min: 60, max: 119.9 },
  { id: "120", label: "120 kW+", min: 120, max: 9999 },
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

// 0 means the listing gives no power rating
export const maxKw = (s: Station) => Math.max(0, ...s.connectors.map((c) => c.kw ?? 0));
export const powerLabel = (s: Station) => (maxKw(s) ? `${maxKw(s)} kW` : "Power unknown");
export const connectorLabel = (s: Station) =>
  Array.from(new Set(s.connectors.map((c) => c.type))).join(" / ") || "Connector unknown";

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
  name: o.name ?? TN_NAMES[o.id]?.name ?? "Unnamed charging station",
  brand: o.operator ?? "Operator not listed",
  town: o.town,
  state: o.state,
  address: o.address ?? (o.town === o.state ? o.state : `${o.town}, ${o.state}`),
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

// Tamil Nadu charge points from the government's BEE list, to 26 Oct 2025 (see scripts/build-bee-stations.py).
// The list has no names, prices or hours. A name comes from tn-names.json where a real source has one;
// everything else stays visibly unknown. Rows with a wrong pin are kept out of
// the app, in bee-flagged.json.
interface BeeStation {
  id: string; operator: string | null; town: string; address: string | null; lat: number; lng: number;
  connectors: ConnectorStatus[]; source: { record: string }; replaces?: string;
}

// Says the name is missing, and tells stations apart by the operator and town the list does give.
const unnamed = (o: BeeStation) => {
  const place = TN_LOCATIONS[o.id]?.place;
  return `Unnamed ${(o.operator ?? "charging").replace(/ \(.*\)$/, "")} station, ${place ? `near ${place}` : o.town.replace(/^Near /, "near ")}`;
};

const BEE_RECORDS = beeRawStations as BeeStation[];
const BEE_STATIONS: Station[] = BEE_RECORDS.map((o) => ({
  id: o.id,
  name: TN_NAMES[o.id]?.name ?? unnamed(o),
  brand: o.operator ?? "Operator not listed",
  town: o.town,
  state: "Tamil Nadu",
  address: o.address ?? (o.town === "Tamil Nadu" ? o.town : `${o.town}, Tamil Nadu`),
  km: 0,
  x: 500,
  y: 300,
  lat: o.lat,
  lng: o.lng,
  detourKm: 0,
  connectors: o.connectors,
  priceLabel: "Price not listed",
  sampleAvailable: 0,
  sampleTotal: 0,
  openNow: false,
  hours: "Hours not listed",
  amenities: [],
  access: "Access not listed",
  beeRecord: o.source.record,
}));

// Places mapped within 200 m of a verified station, from Overture Maps and OpenStreetMap
// (see scripts/build-tn-locations.py). Nothing listed means unknown, not that there is none.
interface MappedAmenity { kind: string; name: string; m: number }
const AMENITY_CATEGORY: Record<string, AmenityCategory> = {
  "food court": "food", food: "food", cafe: "cafe", restroom: "restroom",
};
function mappedAmenities(id: string): Amenity[] {
  return ((tnAmenities as Record<string, MappedAmenity[]>)[id] ?? []).map((a) => ({
    category: AMENITY_CATEGORY[a.kind] ?? "other",
    name: `${a.kind === "food court" && !/food court/i.test(a.name) ? "Food court: " : ""}${a.name}, ${a.m} m`,
  }));
}

/** What a rider wants to know while charging. */
export const BREAK_AMENITIES = [
  { category: "food", label: "Food" },
  { category: "cafe", label: "Tea or coffee" },
  { category: "restroom", label: "Restroom" },
] as const;
export const unknownAmenities = (s: Station) =>
  BREAK_AMENITIES.filter((b) => !s.amenities.some((a) => a.category === b.category)).map((b) => b.label);

// OpenStreetMap pins without any charger details, where the BEE record of the same site has them.
const REPLACED = new Set(BEE_RECORDS.map((o) => o.replaces));

/** Every station we hold, in all states, whatever its pin is worth. Not for showing to riders. */
export const STORED_STATIONS: Station[] = [
  ...OCM_STATIONS,
  ...OSM_STATIONS.filter((s) => !REPLACED.has(s.id)),
  ...BEE_STATIONS,
]
  .filter((s) => !(s.id in wrongPins)) // the listed address and the pin are in different towns
  .map((s) => {
    const location = TN_LOCATIONS[s.id];
    if (!location) return s;
    const named = TN_NAMES[s.id];
    return { ...s, location, amenities: mappedAmenities(s.id), ...(named && { nameFrom: named.from }) };
  });

/** The stations riders see: in Tamil Nadu, with a second source that puts the same site at the pin. */
export const ALL_DIRECTORY_STATIONS: Station[] = STORED_STATIONS.filter(
  (s) => s.state === "Tamil Nadu" && s.location?.check === "map",
);

// Stable numbering for map labels
export const STATION_NUMBER: Record<string, number> = Object.fromEntries(
  ALL_DIRECTORY_STATIONS.map((s, i) => [s.id, i + 1]),
);
