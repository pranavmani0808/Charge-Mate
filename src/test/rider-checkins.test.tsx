import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { StationReviewsSection } from "@/components/StationReviewsSection";
import { UserSettingsProvider } from "@/lib/UserSettingsProvider";
import { summarise, type CheckinStatus, type RiderCheckin } from "@/lib/rider-checkins";

const db = vi.hoisted(() => ({
  insertError: null as null | { message: string },
  inserted: [] as unknown[],
}));
vi.mock("@/lib/supabase", () => {
  const result = Promise.resolve({ data: [], error: null });
  const query = {
    select: () => query,
    order: () => query,
    eq: () => query,
    gte: () => query,
    limit: () => result,
    insert: (row: unknown) => {
      db.inserted.push(row);
      return Promise.resolve({ error: db.insertError });
    },
  };
  return { supabase: { from: () => query } };
});

const hours = (n: number) => new Date(Date.now() - n * 3600 * 1000).toISOString();
const entry = (chargerStatus: CheckinStatus, hoursAgo: number, mine = false): RiderCheckin => ({
  id: `${chargerStatus}-${hoursAgo}`,
  stationId: "s",
  chargerStatus,
  rating: null,
  comment: "",
  author: "",
  evModel: "",
  amenityHighlights: [],
  timestamp: hours(hoursAgo),
  mine,
  shared: true,
});

describe("Check-in summary", () => {
  it("has nothing to say without recent check-ins", () => {
    expect(summarise([])).toBeNull();
    expect(summarise([entry("offline", 24 * 20)])).toBeNull();
    expect(summarise([entry("payment_failed", 1)])).toBeNull();
  });

  it("counts reports only since the last successful charge", () => {
    const s = summarise([entry("offline", 50), entry("worked_great", 30), entry("no_access", 5)]);
    expect(s).toMatchObject({ state: "problem", reports: 1, avoid: false });
    expect(summarise([entry("offline", 5), entry("worked_great", 1)])?.state).toBe("working");
  });

  it("keeps trips away after two reports, or one of your own", () => {
    expect(summarise([entry("offline", 5), entry("offline", 2)])?.avoid).toBe(true);
    expect(summarise([entry("offline", 5, true)])?.avoid).toBe(true);
  });
});

describe("Check-in forms", () => {
  beforeEach(() => {
    db.insertError = null;
    db.inserted.length = 0;
  });
  const open = (id: string) =>
    render(
      <UserSettingsProvider>
        <StationReviewsSection stationId={id} stationName="Test Hub" />
      </UserSettingsProvider>,
    );

  it("posts a check-in and shows it", async () => {
    open("st-1");
    fireEvent.click(screen.getByRole("button", { name: "Check in" }));
    fireEvent.click(screen.getByLabelText("Charged fine"));
    fireEvent.click(screen.getByRole("button", { name: "4 out of 5" }));
    fireEvent.change(screen.getByLabelText("Notes (optional)"), {
      target: { value: "Steady 50 kW" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Post check-in" }));
    expect(await screen.findByText("Steady 50 kW")).toBeInTheDocument();
    expect(screen.getByText(/A rider last charged here/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(db.inserted).toEqual([
      expect.objectContaining({ station_id: "st-1", status: "worked_great", rating: 4 }),
    ]);
    expect(screen.queryByText("Only on this device")).toBeNull();
  });

  it("keeps a report on the device, and says so, when sharing fails", async () => {
    db.insertError = { message: "relation does not exist" };
    open("st-2");
    fireEvent.click(screen.getByRole("button", { name: "Report a problem" }));
    fireEvent.click(screen.getByLabelText("Charger not working"));
    fireEvent.click(screen.getByRole("button", { name: "Send report" }));
    expect(await screen.findByText("Only on this device")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 report of trouble");
    const stored = JSON.parse(localStorage.getItem("chargemate_driver_reviews")!);
    expect(stored["st-2"]).toHaveLength(1);
  });
});
