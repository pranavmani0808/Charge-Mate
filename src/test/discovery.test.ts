import { describe, expect, it } from "vitest";
import { STATIONS, isDemoCorridor, maxKw } from "@/lib/demo-data";
import { demoStops, emptyFilters, matchesStation } from "@/lib/discovery";
describe("Local demo discovery", () => {
  it("supports only the Chennai Madurai demo corridor in both directions", () => {
    expect(isDemoCorridor("Chennai", "Madurai")).toBe(true);
    expect(isDemoCorridor("Madurai", "Chennai")).toBe(true);
    expect(isDemoCorridor("Coimbatore", "Ooty")).toBe(false);
  });
  it.each([
    ["60", 60, 119],
    ["120", 120, 179],
    ["180", 180, 9999],
  ])("filters the %s kW tier by concrete power bounds", (power, min, max) => {
    const matches = STATIONS.filter((s) =>
      matchesStation(s, { ...emptyFilters, power: String(power) }),
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches.every((s) => maxKw(s) >= Number(min) && maxKw(s) <= Number(max))).toBe(true);
  });
  it("searches cities and excludes stations with no sample availability", () => {
    expect(
      STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, query: "Madurai" })).map(
        (s) => s.id,
      ),
    ).toEqual(["mdu-01"]);
    expect(
      STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, available: true })).map(
        (s) => s.id,
      ),
    ).not.toContain("vpm-02");
  });
  it("does not show Tamil Nadu sample entries in another state", () => {
    expect(
      STATIONS.filter((s) => matchesStation(s, { ...emptyFilters, state: "Kerala" })),
    ).toHaveLength(0);
  });
  it("changes suggested stops with battery and reverses route order", () => {
    const forward = demoStops(300, 80, 10, false);
    expect(forward.feasible).toBe(true);
    expect(forward.stops.map((s) => s.id)).toEqual(["vpm-01", "try-01"]);
    expect(demoStops(300, 10, 10, false).feasible).toBe(false);
    const reverse = demoStops(300, 80, 10, true);
    expect(reverse.feasible).toBe(true);
    expect(reverse.stops[0]?.km).toBeGreaterThan(reverse.stops[1]?.km ?? 0);
  });
});
