import { describe, expect, it } from "vitest";
import { staffUpdate, type StationLive } from "@/lib/station-live";

const now = Date.parse("2027-01-01T12:00:00Z");
const at = (state: StationLive["state"], hoursAgo: number): StationLive => ({
  station_id: "s",
  state,
  note: "",
  state_at: new Date(now - hoursAgo * 3600_000).toISOString(),
  phone: null,
  max_kw: null,
  price_per_kwh: null,
});

describe("What station staff say", () => {
  it("says nothing until the staff have", () => {
    expect(staffUpdate(undefined, now)).toBeNull();
    expect(staffUpdate({ ...at(null, 0), state_at: null }, now)).toBeNull();
  });

  it("stops trusting news as it ages, slowest for a broken charger", () => {
    expect(staffUpdate(at("busy", 1), now)?.fresh).toBe(true);
    expect(staffUpdate(at("busy", 3), now)?.fresh).toBe(false);
    expect(staffUpdate(at("working", 13), now)?.fresh).toBe(false);
    expect(staffUpdate(at("down", 48), now)?.fresh).toBe(true);
  });

  it("calls a time slightly in the future just now", () => {
    expect(staffUpdate(at("working", -0.01), now)?.ago).toBe("just now");
  });
});
