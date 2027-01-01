import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Station } from "./demo-data";

/** A station its own staff sent in and ChargeMate approved. */
export interface OwnerStationRow {
  station_id: string;
  station_name: string;
  address: string;
  town: string;
  lat: number;
  lng: number;
  connectors: { type: string; kw: number; count: number }[];
  price_per_kwh: number | null;
  photos: string[];
}

export const photoUrl = (path: string) =>
  supabase?.storage.from("station-photos").getPublicUrl(path).data.publicUrl ?? "";

export function toStation(r: OwnerStationRow): Station {
  return {
    id: r.station_id,
    name: r.station_name,
    brand: "",
    town: r.town,
    state: "Tamil Nadu",
    address: r.address,
    km: 0,
    x: 0,
    y: 0,
    lat: r.lat,
    lng: r.lng,
    detourKm: 0,
    connectors: r.connectors,
    priceLabel: r.price_per_kwh ? `₹${r.price_per_kwh}/kWh` : "Price not listed",
    sampleAvailable: 0,
    sampleTotal: r.connectors.reduce((n, c) => n + c.count, 0),
    openNow: true,
    hours: "Not listed",
    amenities: [],
    photos: r.photos.map(photoUrl),
  };
}

/** `ready` is false until the first answer, so a station page does not say "not found" too soon. */
export function useOwnerStations(): { stations: Station[]; ready: boolean } {
  const [data, setData] = useState<{ stations: Station[]; ready: boolean }>({
    stations: [],
    ready: !supabase,
  });
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const load = async () => {
      // Extra to the listed stations: a failure here must not lose the page
      const res = await Promise.resolve(supabase!.rpc("public_stations")).catch(() => null);
      if (!active) return;
      const rows = res && !res.error ? (res.data as OwnerStationRow[]) : null;
      setData((prev) => ({ stations: rows ? rows.map(toStation) : prev.stations, ready: true }));
    };
    void load();
    const timer = setInterval(load, 5 * 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  return data;
}
