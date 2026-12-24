import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALL_DIRECTORY_STATIONS, type Station } from "@/lib/demo-data";
import {
  findPlace,
  findRoute,
  parsePlaces,
  parseRoadNetwork,
  suggestPlaces,
} from "@/lib/road-network";
import { cumulativeKm, projectOnLine, stationsAlongRoute } from "@/lib/route-stations";
import {
  formatDuration,
  planStops,
  stationsInReach,
  usableKw,
  type TripVehicle,
} from "@/lib/trip-planner";

const file = readFileSync("public/roads/india-roads.bin");
const network = parseRoadNetwork(Uint8Array.from(file).buffer);
const places = parsePlaces(JSON.parse(readFileSync("public/roads/india-places.json", "utf8")));
const routeBetween = (a: string, b: string) =>
  findRoute(network, findPlace(places, a)!, findPlace(places, b)!)!;

const car: TripVehicle = {
  rangeKm: 300,
  batteryKwh: 40,
  maxDcKw: 60,
  maxAcKw: 7.2,
  connector: "CCS2",
};
const charger = (id: string, km: number, over: Partial<Station> = {}): Station => ({
  ...ALL_DIRECTORY_STATIONS[0]!,
  id,
  km,
  detourKm: 0,
  connectors: [{ type: "CCS2", kw: 60, count: 1 }],
  ...over,
});
const base = { vehicle: car, startPct: 80, reservePct: 10 };

describe("Road routing", () => {
  // Ranges bracket the published road distances
  it.each([
    ["Chennai", "Madurai", 440, 480],
    ["Chennai", "Coimbatore", 485, 530],
    ["Bengaluru", "Chennai", 320, 365],
    ["Mumbai", "Pune", 135, 165],
    ["Delhi", "Jaipur", 255, 320],
    ["Hyderabad", "Vijayawada", 260, 290],
  ])("%s to %s is a believable road distance", (a, b, min, max) => {
    const r = routeBetween(a, b);
    expect(r.distanceKm).toBeGreaterThan(min);
    expect(r.distanceKm).toBeLessThan(max);
    const speed = r.distanceKm / r.driveHours;
    expect(speed).toBeGreaterThan(40);
    expect(speed).toBeLessThan(90);
  });

  it("draws an unbroken line from start to end whose length matches the distance", () => {
    for (const [a, b] of [
      ["Chennai", "Madurai"],
      ["Srinagar", "Kanyakumari"],
      ["Coimbatore", "Ooty"],
    ]) {
      const r = routeBetween(a!, b!);
      const from = findPlace(places, a!)!;
      const to = findPlace(places, b!)!;
      expect(r.line[0]).toEqual([from.lat, from.lng]);
      expect(r.line.at(-1)).toEqual([to.lat, to.lng]);
      const drawn = cumulativeKm(r.line).at(-1)!;
      expect(drawn / r.distanceKm).toBeGreaterThan(0.93);
      expect(drawn / r.distanceKm).toBeLessThan(1.03);
    }
  });

  it("handles short trips on one road and both directions", () => {
    const out = routeBetween("Trichy", "Thanjavur").distanceKm;
    const back = routeBetween("Thanjavur", "Trichy").distanceKm;
    expect(Math.abs(out - back)).toBeLessThan(8);
    const line = routeBetween("Chennai", "Madurai").line;
    const [a, b] = [line[200]!, line[201]!].map(([lat, lng]) => ({ lat, lng }));
    const near = findRoute(network, a!, b!)!;
    const straight = cumulativeKm([line[200]!, line[201]!])[1]!;
    expect(near.distanceKm).toBeCloseTo(straight, 0);
  });

  it("finds places by older names and state, and has no road to islands", () => {
    expect(findPlace(places, "trichy")?.name).toBe("Tiruchirappalli");
    expect(findPlace(places, " Bangalore ")?.state).toBe("Karnataka");
    expect(findPlace(places, "Aurangabad, Bihar")?.state).toBe("Bihar");
    expect(findPlace(places, "zzzz")).toBeNull();
    expect(findPlace(places, "")).toBeNull();
    expect(suggestPlaces(places, "coimb")).toContain("Coimbatore, Tamil Nadu");
    const portBlair = { lat: 11.67, lng: 92.74 };
    expect(findRoute(network, findPlace(places, "Chennai")!, portBlair)).toBeNull();
  });

  it("places stations by their distance along the road", () => {
    const r = routeBetween("Chennai", "Madurai");
    const along = stationsAlongRoute(r.line, ALL_DIRECTORY_STATIONS, 5, r.distanceKm);
    expect(along.length).toBeGreaterThan(10);
    expect(along.every((s) => s.detourKm <= 5 && s.km <= r.distanceKm + 1)).toBe(true);
    const line: [number, number][] = [
      [10, 78],
      [10, 79],
    ];
    const at = projectOnLine(line, cumulativeKm(line), 10.01, 78.5)!;
    expect(at.km).toBeCloseTo(cumulativeKm(line)[1]! / 2, 0);
    expect(at.offKm).toBeCloseTo(1.1, 1);
  });
});

describe("Charging stops", () => {
  it("needs none when the battery covers the trip", () => {
    const plan = planStops({ ...base, distanceKm: 150, stations: [charger("a", 70)] });
    expect(plan).toMatchObject({ ok: true, stops: [], chargeMinutes: 0 });
    expect(plan.ok && plan.arrivePct).toBeCloseTo(30);
  });

  it("never lets the battery fall below the reserve, on real roads", () => {
    for (const [a, b] of [
      ["Chennai", "Madurai"],
      ["Chennai", "Coimbatore"],
      ["Coimbatore", "Chennai"],
    ]) {
      const r = routeBetween(a!, b!);
      const stations = stationsAlongRoute(r.line, ALL_DIRECTORY_STATIONS, 5, r.distanceKm);
      const plan = planStops({ ...base, distanceKm: r.distanceKm, stations });
      if (!plan.ok) throw new Error(`${a} to ${b}: ${JSON.stringify(plan)}`);
      let km = 0;
      let off = 0;
      let pct = base.startPct;
      for (const s of plan.stops) {
        const detour = s.station.detourKm * 1.3;
        pct -= ((s.station.km - km + off + detour) * 100) / car.rangeKm;
        expect(pct).toBeCloseTo(s.arrivePct, 5);
        expect(pct).toBeGreaterThanOrEqual(base.reservePct);
        [km, off, pct] = [s.station.km, detour, s.departPct];
      }
      pct -= ((r.distanceKm - km + off) * 100) / car.rangeKm;
      expect(pct).toBeCloseTo(plan.arrivePct, 5);
      expect(pct).toBeGreaterThanOrEqual(base.reservePct);
    }
  });

  it("changes stops with range and battery", () => {
    const stations = [100, 180, 260, 340].map((km) => charger(`c${km}`, km));
    const count = (rangeKm: number, startPct: number) => {
      const p = planStops({
        ...base,
        distanceKm: 420,
        startPct,
        vehicle: { ...car, rangeKm },
        stations,
      });
      return p.ok ? p.stops.length : -1;
    };
    expect(count(600, 90)).toBe(0);
    expect(count(300, 90)).toBeGreaterThan(count(500, 90));
  });

  it("prefers a faster charger and skips plugs the car cannot use", () => {
    const slow = charger("slow", 180, { connectors: [{ type: "CCS2", kw: 15, count: 1 }] });
    const fast = charger("fast", 170);
    const scooter = charger("scooter", 175, { connectors: [{ type: "Type 7", kw: 60, count: 1 }] });
    const unknown = charger("unknown", 176, { connectors: [{ type: "CCS2", kw: null, count: 1 }] });
    const plan = planStops({ ...base, distanceKm: 330, stations: [slow, fast, scooter, unknown] });
    expect(plan.ok && plan.stops.map((s) => s.station.id)).toEqual(["fast"]);
    expect(usableKw(scooter, car)).toBe(0);
    expect(
      usableKw(charger("ac", 1, { connectors: [{ type: "Type 2", kw: 22, count: 1 }] }), car),
    ).toBe(7.2);
  });

  it("says where the gap is, and when the battery is already too low", () => {
    const gap = planStops({
      ...base,
      distanceKm: 600,
      stations: [charger("a", 150), charger("b", 420)],
    });
    expect(gap).toEqual({ ok: false, reason: "gap", fromKm: 360, toKm: 420 });
    expect(planStops({ ...base, distanceKm: 100, startPct: 10, stations: [] })).toEqual({
      ok: false,
      reason: "low-battery",
    });
  });

  const reach = (a: string, b: string, leftKm: number, fromKm = 0) => {
    const r = routeBetween(a, b);
    return stationsInReach({
      along: stationsAlongRoute(r.line, ALL_DIRECTORY_STATIONS, 5, r.distanceKm),
      around: ALL_DIRECTORY_STATIONS,
      here: findPlace(places, a)!,
      fromKm,
      leftKm,
      reserveKm: car.rangeKm / 10,
      vehicle: car,
    });
  };

  it.each([
    ["Madurai", "Kanyakumari", 50],
    ["Madurai", "Chennai", 50],
    ["Kanyakumari", "Madurai", 50],
    ["Chennai", "Madurai", 250],
    ["Chennai", "Madurai", 150],
  ])("offers at least 4 verified chargers from %s towards %s with %i km left", (a, b, leftKm) => {
    const found = reach(a, b, leftKm);
    expect(found.length).toBeGreaterThanOrEqual(4);
    expect(found.map((r) => r.driveKm)).toEqual(found.map((r) => r.driveKm).sort((x, y) => x - y));
    for (const r of found) {
      expect(r.station.location?.check).toBe("map");
      expect(r.driveKm).toBeLessThanOrEqual(leftKm);
      expect(usableKw(r.station, car)).toBeGreaterThan(0);
    }
  });

  it("counts from where the car is, marks a tight reach, and says when nothing is in reach", () => {
    const later = reach("Chennai", "Madurai", 150, 100);
    expect(later.length).toBeGreaterThan(3);
    expect(later.every((r) => !r.onRoute || r.station.km >= 100)).toBe(true);
    const base = {
      around: [],
      here: { lat: 10, lng: 78 },
      leftKm: 100,
      reserveKm: 20,
      vehicle: car,
    };
    const along = [charger("a", 50), charger("b", 90), charger("c", 120)];
    expect(stationsInReach({ ...base, along }).map((r) => [r.station.id, r.tight])).toEqual([
      ["a", false],
      ["b", true],
    ]);
    expect(stationsInReach({ ...base, along: [charger("c", 120)] })).toEqual([]);
  });

  it("formats durations", () => {
    expect([formatDuration(59.6), formatDuration(95), formatDuration(12)]).toEqual([
      "1 h",
      "1 h 35 min",
      "12 min",
    ]);
  });
});
