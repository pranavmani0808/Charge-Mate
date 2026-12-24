import { describe, expect, it } from "vitest";
import { ALL_DIRECTORY_STATIONS, connectorLabel, isDemoCorridor, maxKw, powerLabel } from "@/lib/demo-data";
import { citiesIn, demoStops, emptyFilters, matchesStation, STATE_COUNTS } from "@/lib/discovery";
import { stationsAlongRoute } from "@/lib/route-stations";
import { HIGHWAY_LAT_LONS } from "@/components/OpenStreetMap";

describe("Real station directory", () => {
  it("only lists stations with real coordinates, and a power rating on every Open Charge Map one", () => {
    expect(ALL_DIRECTORY_STATIONS.length).toBeGreaterThan(100);
    for (const s of ALL_DIRECTORY_STATIONS) {
      expect(s.lat).toBeGreaterThanOrEqual(6.5);
      expect(s.lat).toBeLessThanOrEqual(35.7);
      expect(s.lng).toBeGreaterThanOrEqual(68);
      expect(s.lng).toBeLessThanOrEqual(97.5);
      expect(s.state).not.toBe("");
      expect(s.town).not.toBe("");
      if (!s.osmUrl) expect(maxKw(s)).toBeGreaterThan(0);
    }
  });

  it("shows missing OpenStreetMap details as unknown and never plans a stop there", () => {
    const osm = ALL_DIRECTORY_STATIONS.filter((s) => s.osmUrl);
    expect(osm.length).toBeGreaterThan(50);
    const bare = osm.find((s) => !s.connectors.length)!;
    expect([powerLabel(bare), connectorLabel(bare)]).toEqual(["Power unknown", "Connector unknown"]);
    expect(osm.filter((s) => !maxKw(s) && matchesStation(s, { ...emptyFilters, power: "60" }))).toHaveLength(0);
    const scooter = osm.find((s) => s.connectors[0]?.type.startsWith("Type 7"))!;
    const at = (s: typeof bare, km: number) => ({ ...s, km });
    expect(demoStops(100, 80, 10, false, [at(bare, 50), at(scooter, 60)], 150).stops).toHaveLength(0);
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

  it("covers many states and filters by state", () => {
    expect(STATE_COUNTS.length).toBeGreaterThan(15);
    const kerala = ALL_DIRECTORY_STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, state: "Kerala" }));
    expect(kerala.length).toBeGreaterThan(100);
    expect(kerala.every((s) => s.state === "Kerala")).toBe(true);
    expect(new Set(ALL_DIRECTORY_STATIONS.map((s) => s.id)).size).toBe(ALL_DIRECTORY_STATIONS.length);
  });

  it("shows the same number on a city link as on the page it opens, suburbs included", () => {
    for (const state of ["Tamil Nadu", "Karnataka"]) {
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

describe("Local demo discovery", () => {
  it("supports only the Chennai Madurai demo corridor in both directions", () => {
    expect(isDemoCorridor("Chennai", "Madurai")).toBe(true);
    expect(isDemoCorridor("Madurai", "Chennai")).toBe(true);
    expect(isDemoCorridor("Coimbatore", "Ooty")).toBe(false);
  });

  it("changes suggested stops with battery and reverses route order", () => {
    const along = stationsAlongRoute(HIGHWAY_LAT_LONS, ALL_DIRECTORY_STATIONS, 5);
    const forward = demoStops(300, 80, 10, false, along, 462);
    expect(forward.stops.length).toBeGreaterThan(0);
    expect(demoStops(300, 10, 10, false, along, 462).feasible).toBe(false);
    const reverse = demoStops(300, 80, 10, true, along, 462);
    expect(reverse.stops[0]?.km ?? 0).toBeGreaterThanOrEqual(reverse.stops[1]?.km ?? 0);
  });
});
