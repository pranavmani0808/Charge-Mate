import { describe, expect, it } from "vitest";
import { ALL_DIRECTORY_STATIONS, isDemoCorridor, maxKw } from "@/lib/demo-data";
import { demoStops, emptyFilters, matchesStation } from "@/lib/discovery";
import { stationsAlongRoute } from "@/lib/route-stations";
import { HIGHWAY_LAT_LONS } from "@/components/OpenStreetMap";

describe("Real station directory", () => {
  it("only lists stations with real coordinates and a connector power rating", () => {
    expect(ALL_DIRECTORY_STATIONS.length).toBeGreaterThan(100);
    for (const s of ALL_DIRECTORY_STATIONS) {
      expect(s.lat).toBeGreaterThanOrEqual(8);
      expect(s.lat).toBeLessThanOrEqual(13.6);
      expect(s.lng).toBeGreaterThanOrEqual(76.2);
      expect(s.lng).toBeLessThanOrEqual(80.4);
      expect(maxKw(s)).toBeGreaterThan(0);
    }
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

  it("does not show stations for another state", () => {
    expect(ALL_DIRECTORY_STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, state: "Kerala" }))).toHaveLength(0);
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
