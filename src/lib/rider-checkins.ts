import { useMemo, useSyncExternalStore } from "react";
import { supabase } from "./supabase";

/**
 * Rider check-ins and problem reports.
 * Each one is kept on the rider's device and, once the rider_checkins table from
 * supabase/migrations exists, shared with other riders through Supabase.
 */

export const PROBLEMS = [
  { id: "offline", label: "Charger not working" },
  { id: "no_access", label: "Blocked, closed or no access" },
  { id: "payment_failed", label: "App or payment failed" },
  { id: "wrong_info", label: "Wrong location or details" },
] as const;

export const EXPERIENCES = [
  { id: "worked_great", label: "Charged fine" },
  { id: "busy_queue", label: "Had to wait" },
  { id: "slow_charging", label: "Slower than listed" },
] as const;

export type CheckinStatus = (typeof PROBLEMS)[number]["id"] | (typeof EXPERIENCES)[number]["id"];

export interface RiderCheckin {
  id: string;
  stationId: string;
  chargerStatus: CheckinStatus;
  /** null on problem reports */
  rating: number | null;
  comment: string;
  author: string;
  evModel: string;
  amenityHighlights: string[];
  timestamp: string; // ISO date
  /** Added on this device */
  mine: boolean;
  /** Reached the shared table, so other riders can see it */
  shared: boolean;
}

export type NewCheckin = Omit<RiderCheckin, "id" | "timestamp" | "mine" | "shared">;

export const statusLabel = (s: CheckinStatus): string =>
  [...PROBLEMS, ...EXPERIENCES].find((x) => x.id === s)?.label ?? "Checked in";
export const isProblem = (s: CheckinStatus) => PROBLEMS.some((p) => p.id === s);
/** Problems that mean a rider would leave without a charge. */
const isBlocking = (s: CheckinStatus) => s === "offline" || s === "no_access";

const STORAGE_KEY = "chargemate_driver_reviews";
const TABLE = "rider_checkins";
const RECENT_DAYS = 14;
const DAY = 24 * 3600 * 1000;

type Row = {
  id: string;
  created_at: string;
  station_id: string;
  status: CheckinStatus;
  rating: number | null;
  comment: string;
  author: string;
  ev_model: string;
  highlights: string[];
};

const EMPTY: RiderCheckin[] = [];
let checkins: RiderCheckin[] | null = null;
const listeners = new Set<() => void>();

function readDevice(): RiderCheckin[] {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as Record<
      string,
      Partial<RiderCheckin>[]
    >;
    return Object.entries(stored).flatMap(([stationId, list]) =>
      list.map((c) => ({
        id: c.id ?? crypto.randomUUID(),
        stationId,
        chargerStatus: c.chargerStatus ?? "worked_great",
        rating: c.rating ?? null,
        comment: c.comment ?? "",
        author: c.author ?? "",
        evModel: c.evModel ?? "",
        amenityHighlights: c.amenityHighlights ?? [],
        timestamp: c.timestamp ?? new Date(0).toISOString(),
        mine: true,
        shared: c.shared ?? false,
      })),
    );
  } catch {
    return [];
  }
}

function writeDevice(all: RiderCheckin[]): boolean {
  const byStation: Record<string, RiderCheckin[]> = {};
  for (const c of all) if (c.mine) (byStation[c.stationId] ??= []).push(c);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(byStation));
    return true;
  } catch {
    return false; // storage full or blocked
  }
}

const newestFirst = (list: RiderCheckin[]) =>
  [...list].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

function update(next: RiderCheckin[]) {
  checkins = newestFirst(next);
  listeners.forEach((notify) => notify());
}

function merge(rows: Row[]) {
  const byId = new Map((checkins ?? []).map((c) => [c.id, c]));
  for (const r of rows) {
    byId.set(r.id, {
      id: r.id,
      stationId: r.station_id,
      chargerStatus: r.status,
      rating: r.rating,
      comment: r.comment,
      author: r.author,
      evModel: r.ev_model,
      amenityHighlights: r.highlights,
      timestamp: r.created_at,
      mine: byId.get(r.id)?.mine ?? false,
      shared: true,
    });
  }
  update([...byId.values()]);
}

/** Loads other riders' check-ins: recent ones everywhere, or all of one station's. */
export async function refreshCheckins(stationId?: string) {
  if (!supabase) return;
  try {
    const query = supabase.from(TABLE).select("*").order("created_at", { ascending: false });
    const { data, error } = stationId
      ? await query.eq("station_id", stationId).limit(50)
      : await query
          .gte("created_at", new Date(Date.now() - RECENT_DAYS * DAY).toISOString())
          .limit(1000);
    if (!error && data) merge(data as Row[]);
  } catch {
    // Offline: check-ins on this device still show
  }
}

function snapshot(): RiderCheckin[] {
  if (!checkins) {
    checkins = newestFirst(readDevice());
    void refreshCheckins();
  }
  return checkins;
}

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

export type SaveResult = "shared" | "device" | "failed";

/** Saves on this device first, then shares. The result says how far it got. */
export async function addCheckin(input: NewCheckin): Promise<SaveResult> {
  const added: RiderCheckin = {
    ...input,
    comment: input.comment.trim().slice(0, 500),
    author: input.author.trim().slice(0, 40),
    evModel: input.evModel.trim().slice(0, 60),
    amenityHighlights: input.amenityHighlights
      .map((h) => h.trim().slice(0, 30))
      .filter(Boolean)
      .slice(0, 6),
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    mine: true,
    shared: false,
  };
  update([added, ...snapshot()]);
  const onDevice = writeDevice(checkins!);

  if (supabase) {
    try {
      const { error } = await supabase.from(TABLE).insert({
        id: added.id,
        station_id: added.stationId,
        status: added.chargerStatus,
        rating: added.rating,
        comment: added.comment,
        author: added.author,
        ev_model: added.evModel,
        highlights: added.amenityHighlights,
      });
      if (!error) {
        update(checkins!.map((c) => (c.id === added.id ? { ...c, shared: true } : c)));
        writeDevice(checkins!);
        return "shared";
      }
    } catch {
      // Falls through to the device-only result
    }
  }
  return onDevice ? "device" : "failed";
}

export interface CheckinSummary {
  state: "working" | "problem";
  /** Newest check-in behind that state */
  latest: RiderCheckin;
  /** Blocking reports since a rider last charged there */
  reports: number;
  /** Trips avoid it: two riders agree, or this rider reported it */
  avoid: boolean;
}

/** What recent check-ins say about one station, or null when nobody has said anything lately. */
export function summarise(list: RiderCheckin[], now = Date.now()): CheckinSummary | null {
  const recent = newestFirst(list).filter(
    (c) =>
      now - Date.parse(c.timestamp) <= RECENT_DAYS * DAY &&
      (isBlocking(c.chargerStatus) || !isProblem(c.chargerStatus)),
  );
  const latest = recent[0];
  if (!latest) return null;
  const sinceCharge = recent.findIndex((c) => !isBlocking(c.chargerStatus));
  const reports = sinceCharge < 0 ? recent : recent.slice(0, sinceCharge);
  return reports.length
    ? {
        state: "problem",
        latest,
        reports: reports.length,
        avoid: reports.length >= 2 || reports.some((c) => c.mine),
      }
    : { state: "working", latest, reports: 0, avoid: false };
}

let summaryFor: RiderCheckin[] | null = null;
let summaries = new Map<string, CheckinSummary>();
/** One pass over all check-ins, shared by every station card on the page. */
function summariesOf(all: RiderCheckin[]) {
  if (all !== summaryFor) {
    const groups = new Map<string, RiderCheckin[]>();
    for (const c of all) groups.set(c.stationId, [...(groups.get(c.stationId) ?? []), c]);
    summaries = new Map();
    for (const [id, list] of groups) {
      const s = summarise(list);
      if (s) summaries.set(id, s);
    }
    summaryFor = all;
  }
  return summaries;
}

const useAll = () => useSyncExternalStore(subscribe, snapshot, () => EMPTY);

export const useCheckinSummaries = () => summariesOf(useAll());

export function useStationCheckins(stationId: string) {
  const all = useAll();
  return useMemo(() => all.filter((c) => c.stationId === stationId), [all, stationId]);
}
