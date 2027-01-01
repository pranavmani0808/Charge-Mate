import { formatDistanceStrict } from "date-fns";
import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

/** What a station's own staff say about it. Only stations with an approved owner have a row. */

export type StaffState = "working" | "busy" | "down";

export interface StationLive {
  station_id: string;
  state: StaffState | null;
  note: string;
  state_at: string | null;
  phone: string | null;
  max_kw: number | null;
  price_per_kwh: number | null;
}

/** Power and price as the station's own staff gave them, or an empty string. */
export const staffOffer = (live: StationLive | undefined) =>
  [
    live?.price_per_kwh && `₹${Number(live.price_per_kwh)} per kWh`,
    live?.max_kw && `up to ${live.max_kw} kW`,
  ]
    .filter(Boolean)
    .join(", ");

export const STAFF_STATES: { id: StaffState; label: string; driver: string }[] = [
  { id: "working", label: "Working and free", driver: "Working, charger free" },
  { id: "busy", label: "Busy now", driver: "Working, but busy" },
  { id: "down", label: "Not working", driver: "Not working" },
];

const HOUR = 3600_000;
/** How long an update is worth trusting. A queue clears quickly; a broken charger does not. */
const GOOD_FOR: Record<StaffState, number> = {
  working: 12 * HOUR,
  busy: 2 * HOUR,
  down: 7 * 24 * HOUR,
};

export interface StaffUpdate {
  state: StaffState;
  label: string;
  note: string;
  ago: string;
  /** Recent enough to act on */
  fresh: boolean;
}

export function staffUpdate(live: StationLive | undefined, now = Date.now()): StaffUpdate | null {
  if (!live?.state || !live.state_at) return null;
  const at = Math.min(Date.parse(live.state_at), now); // the two clocks may differ a little
  return {
    state: live.state,
    label: STAFF_STATES.find((s) => s.id === live.state)!.driver,
    note: live.note,
    ago: now - at < 60_000 ? "just now" : `${formatDistanceStrict(at, now)} ago`,
    fresh: now - at <= GOOD_FOR[live.state],
  };
}

const EMPTY: ReadonlyMap<string, StationLive> = new Map();
const POLL_MS = 60_000;
let rows = EMPTY;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

export async function refreshStationLive() {
  if (!supabase) return;
  try {
    const { data, error } = await supabase
      .from("station_live")
      .select("station_id,state,note,state_at,phone,max_kw,price_per_kwh")
      .limit(1000);
    if (error || !data) return;
    rows = new Map((data as StationLive[]).map((r) => [r.station_id, r]));
    listeners.forEach((notify) => notify());
  } catch {
    // Offline: the last answer stays, with its age
  }
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  if (!timer && supabase) {
    void refreshStationLive();
    timer = setInterval(() => {
      if (document.visibilityState === "visible") void refreshStationLive();
    }, POLL_MS);
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      clearInterval(timer);
      timer = undefined;
    }
  };
};

export const useStationLive = () =>
  useSyncExternalStore(
    subscribe,
    () => rows,
    () => EMPTY,
  );

const VISITOR_KEY = "chargemate_visitor";

/** Counts a tap for the station, with a random browser id and nothing about the person. */
export function logInterest(stationId: string, kind: "directions" | "want"): Promise<boolean> {
  if (!supabase) return Promise.resolve(false);
  let visitor: string | null = null;
  try {
    visitor = localStorage.getItem(VISITOR_KEY);
    if (!visitor) localStorage.setItem(VISITOR_KEY, (visitor = crypto.randomUUID()));
  } catch {
    visitor ??= crypto.randomUUID(); // storage blocked
  }
  return Promise.resolve(
    supabase.rpc("log_interest", { station: stationId, what: kind, who: visitor }),
  ).then(
    ({ error }) => !error,
    () => false,
  );
}
