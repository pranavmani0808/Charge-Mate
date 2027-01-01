import { describe, expect, it } from "vitest";
import {
  ALL_DIRECTORY_STATIONS,
  LOCATION_CHECKS,
  STORED_STATIONS,
  connectorLabel,
  maxKw,
  powerLabel,
  unknownAmenities,
} from "@/lib/demo-data";
import { citiesIn, emptyFilters, matchesStation, STATE_COUNTS } from "@/lib/discovery";
import { stationsAlongRoute } from "@/lib/route-stations";
import { usableKw } from "@/lib/trip-planner";
import beeFlagged from "@/lib/bee-flagged.json";
import beeStations from "@/lib/bee-stations.json";
import wrongPins from "@/lib/wrong-pins.json";
import tnLocations from "@/lib/tn-locations.json";
import tnAmenities from "@/lib/tn-amenities.json";
import tnNames from "@/lib/tn-names.json";
import { HIGHWAY_LAT_LONS } from "@/components/OpenStreetMap";

describe("Verified Tamil Nadu stations", () => {
  it("shows only Tamil Nadu stations whose exact site a second source confirms", () => {
    expect(ALL_DIRECTORY_STATIONS.length).toBeGreaterThan(500);
    for (const s of ALL_DIRECTORY_STATIONS) {
      expect(s.state).toBe("Tamil Nadu");
      expect(s.location?.check).toBe("map");
      expect(s.location?.why).toMatch(/at this pin$/);
      expect(s.id in wrongPins).toBe(false);
    }
  });

  it("keeps the stations of every other state, and the unverified ones, in the data", () => {
    expect(STORED_STATIONS.length).toBeGreaterThan(3500);
    expect(new Set(STORED_STATIONS.map((s) => s.state)).size).toBeGreaterThan(15);
    const shown = new Set(ALL_DIRECTORY_STATIONS.map((s) => s.id));
    const hidden = STORED_STATIONS.filter((s) => s.state === "Tamil Nadu" && !shown.has(s.id));
    expect(hidden.length).toBeGreaterThan(1000);
    expect(hidden.every((s) => s.location?.check !== "map" && s.location?.why)).toBe(true);
  });

  it("lists only mapped amenities within 200 m, and says when they are not known", () => {
    const shown = new Set(ALL_DIRECTORY_STATIONS.map((s) => s.id));
    for (const [id, list] of Object.entries(tnAmenities)) {
      expect(shown.has(id)).toBe(true);
      expect(list.every((a) => a.name && a.m <= 200)).toBe(true);
    }
    const bare = ALL_DIRECTORY_STATIONS.find((s) => !(s.id in tnAmenities))!;
    expect(bare.amenities).toEqual([]);
    expect(unknownAmenities(bare)).toEqual(["Food", "Tea or coffee", "Restroom"]);
    const withFood = ALL_DIRECTORY_STATIONS.filter((s) =>
      matchesStation(s, { ...emptyFilters, amenity: "food" }),
    );
    expect(withFood.length).toBeGreaterThan(50);
    expect(withFood.every((s) => !unknownAmenities(s).includes("Food"))).toBe(true);
  });
});

describe("Station names", () => {
  it("fills in a missing name only from a named source, and never replaces a listed one", () => {
    const shown = new Map(ALL_DIRECTORY_STATIONS.map((s) => [s.id, s]));
    const names = Object.entries(tnNames);
    expect(names.length).toBeGreaterThan(100);
    for (const [id, { name, from }] of names) {
      expect(name.trim()).not.toBe("");
      expect(shown.get(id)?.name).toBe(name);
      expect(shown.get(id)?.nameFrom).toBe(from);
      expect([
        "Overture Maps",
        "OpenStreetMap",
        "Foursquare",
        "the address in the government list",
      ]).toContain(from);
    }
    const listed = ALL_DIRECTORY_STATIONS.filter((s) => s.id.startsWith("ocm-"));
    expect(listed.every((s) => !s.nameFrom)).toBe(true);
  });
});

describe("Station data", () => {
  it("only lists stations with real coordinates, and a power rating on every Open Charge Map one", () => {
    expect(STORED_STATIONS.length).toBeGreaterThan(100);
    for (const s of STORED_STATIONS) {
      expect(s.lat).toBeGreaterThanOrEqual(6.5);
      expect(s.lat).toBeLessThanOrEqual(35.7);
      expect(s.lng).toBeGreaterThanOrEqual(68);
      expect(s.lng).toBeLessThanOrEqual(97.5);
      expect(s.state).not.toBe("");
      expect(s.town).not.toBe("");
      if (!s.osmUrl) expect(maxKw(s)).toBeGreaterThan(0);
    }
  });

  it("shows missing OpenStreetMap details as unknown ", () => {
    const osm = STORED_STATIONS.filter((s) => s.osmUrl);
    expect(osm.length).toBeGreaterThan(50);
    const bare = osm.find((s) => !s.connectors.length)!;
    expect([powerLabel(bare), connectorLabel(bare)]).toEqual(["Power unknown", "Connector unknown"]);
    expect(osm.filter((s) => !maxKw(s) && matchesStation(s, { ...emptyFilters, power: "60" }))).toHaveLength(0);
  });

  it("adds the BEE government list with its source, and keeps rows with a wrong pin out", () => {
    const bee = STORED_STATIONS.filter((s) => s.beeRecord);
    expect(bee).toHaveLength(beeStations.filter((s) => !(s.id in wrongPins)).length);
    expect(STORED_STATIONS.some((s) => s.id in wrongPins)).toBe(false);
    expect(bee.length).toBeGreaterThan(1600);
    expect(bee.every((s) => s.priceLabel === "Price not listed")).toBe(true);
    expect(bee.every((s) => s.name.startsWith("Unnamed ") !== (s.id in tnNames))).toBe(true);
    const ids = new Set(STORED_STATIONS.map((s) => s.id));
    expect(beeFlagged.length).toBeGreaterThanOrEqual(7);
    expect(beeFlagged.some((s) => ids.has(s.id))).toBe(false);
    expect(beeStations.some((s) => "replaces" in s && ids.has(s.replaces as string))).toBe(false);
    // Two- and three-wheeler and old Bharat plugs are listed, but a CCS2 car cannot use them
    const car = { rangeKm: 300, batteryKwh: 40, maxDcKw: 60, maxAcKw: 7.2, connector: "CCS2" as const };
    const other = bee.filter((s) => s.connectors.every((c) => /2W|Bharat/.test(c.type)));
    expect(other.length).toBeGreaterThan(100);
    expect(other.every((s) => usableKw(s, car) === 0)).toBe(true);
  });

  it("says where every Tamil Nadu pin stands and how far it was checked, without moving it", () => {
    const tn = STORED_STATIONS.filter((s) => s.state === "Tamil Nadu");
    expect(tn.every((s) => s.location && s.location.why && s.location.check in LOCATION_CHECKS)).toBe(true);
    expect(Object.keys(tnLocations).every((id) => id in wrongPins || tn.some((s) => s.id === id))).toBe(true);
    expect(tn.filter((s) => s.location!.place || s.location!.road).length / tn.length).toBeGreaterThan(0.95);
    for (const b of beeStations) {
      const shown = tn.find((s) => s.id === b.id);
      if (shown) expect([shown.lat, shown.lng]).toEqual([b.lat, b.lng]);
    }
    const placed = tn.find((s) => s.beeRecord && s.location!.place)!;
    expect(matchesStation(placed, { ...emptyFilters, query: placed.location!.place! })).toBe(true);
  });

  it("never reports live availability", () => {
    expect(ALL_DIRECTORY_STATIONS.every((s) => s.sampleAvailable === 0 && s.sampleTotal === 0)).toBe(true);
    expect(
      ALL_DIRECTORY_STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, available: true })),
    ).toHaveLength(0);
  });

  it("finds stations by town and filters by power tier", () => {
    const chennai = ALL_DIRECTORY_STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, city: "Chennai" }));
    expect(chennai.length).toBeGreaterThan(0);
    const fast = ALL_DIRECTORY_STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, power: "120" }));
    expect(fast.every((s) => maxKw(s) >= 120 && maxKw(s) <= 179)).toBe(true);
  });

  it("offers Tamil Nadu only, while the other states stay filterable in the data", () => {
    expect(STATE_COUNTS).toEqual([["Tamil Nadu", ALL_DIRECTORY_STATIONS.length]]);
    const kerala = STORED_STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, state: "Kerala" }));
    expect(kerala.length).toBeGreaterThan(100);
    expect(kerala.every((s) => s.state === "Kerala")).toBe(true);
    expect(new Set(ALL_DIRECTORY_STATIONS.map((s) => s.id)).size).toBe(ALL_DIRECTORY_STATIONS.length);
  });

  it("shows the same number on a city link as on the page it opens, suburbs included", () => {
    for (const state of ["Tamil Nadu", ""]) {
      for (const { name, count } of citiesIn(state).slice(0, 5)) {
        expect(ALL_DIRECTORY_STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, state, city: name }))).toHaveLength(count);
      }
    }
    const names = citiesIn("Tamil Nadu").map((c) => c.name);
    expect(names).toContain("Chennai");
    expect(names).toContain("Coimbatore");
    const chennai = ALL_DIRECTORY_STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, city: "Chennai" }));
    expect(chennai.some((s) => !s.town.includes("Chennai"))).toBe(true);
  });

  it("places real stations along the highway with km and off-route distance", () => {
    const placed = stationsAlongRoute(HIGHWAY_LAT_LONS, ALL_DIRECTORY_STATIONS, 5);
    expect(placed.length).toBeGreaterThan(0);
    expect(placed.every((s) => s.detourKm <= 5)).toBe(true);
    expect(placed.every((s, i) => i === 0 || s.km >= placed[i - 1]!.km)).toBe(true);
  });
});
