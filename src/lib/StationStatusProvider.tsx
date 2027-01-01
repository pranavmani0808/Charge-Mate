import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import { type StationStatus } from "./types";
import { ALL_DIRECTORY_STATIONS, type Station } from "./demo-data";
import { findListing, mergeCatalog } from "./partner-stations";
import { useOwnerStations } from "./owner-stations";
import {
  ageStatus,
  fetchAllOcpiStations,
  fetchOcpiProviders,
  getOcpiApiBaseUrl,
  ocpiSummaryToDirectoryStation,
  ocpiSummaryToStationStatus,
  type OcpiProviderDto,
  type OcpiStationSummaryDto,
} from "./ocpi-api";

type StatusMap = Record<string, StationStatus>;

interface OcpiContextValue {
  statusMap: StatusMap;
  ocpiStations: Station[];
  catalog: Station[]; // open-map listings with live partner stations in place of the ones they match
  ocpiSummaries: Record<string, OcpiStationSummaryDto>;
  providers: OcpiProviderDto[];
  backendOnline: boolean;
  ownerStationsReady: boolean;
}

const StatusContext = createContext<StatusMap | null>(null);
const OcpiContext = createContext<OcpiContextValue>({
  statusMap: {},
  ocpiStations: [],
  catalog: ALL_DIRECTORY_STATIONS,
  ocpiSummaries: {},
  providers: [],
  backendOnline: false,
  ownerStationsReady: false,
});

export const useStationStatus = () => {
  const ctx = useContext(StatusContext);
  if (!ctx) throw new Error("useStationStatus must be used within StationStatusProvider");
  return ctx;
};

export const useOcpiDirectory = () => useContext(OcpiContext);

const withoutStaleCounts = (s: Station, status: StationStatus | undefined): Station =>
  !status || ageStatus(status, Date.now()).availabilityVerified
    ? s
    : { ...s, sampleAvailable: 0, connectors: s.connectors.map(({ available: _, ...c }) => c) };

const POLL_MS = 60_000;

interface PartnerData {
  stations: Station[];
  summaries: Record<string, OcpiStationSummaryDto>;
  status: StatusMap;
}
const NO_PARTNERS: PartnerData = { stations: [], summaries: {}, status: {} };

export function buildPartnerData(items: OcpiStationSummaryDto[]): PartnerData {
  const data: PartnerData = { stations: [], summaries: {}, status: {} };
  const taken = new Set<string>();
  for (const dto of items) {
    const own = ocpiSummaryToDirectoryStation(dto);
    // Sandbox stations are invented, so they never stand in for a real listing
    const listing = dto.availability.simulated ? undefined : findListing(own, ALL_DIRECTORY_STATIONS, taken);
    const station = listing ? { ...own, id: listing.id } : own;
    taken.add(station.id);
    const status = { ...ocpiSummaryToStationStatus(dto), station_id: station.id };
    data.stations.push(station);
    for (const key of [station.id, dto.id]) {
      data.summaries[key] = dto;
      data.status[key] = status;
    }
  }
  return data;
}

export const StationStatusProvider = ({ children }: { children: ReactNode }) => {
  const [legacyStatus, setLegacyStatus] = useState<StatusMap>({});
  const [partners, setPartners] = useState<PartnerData>(NO_PARTNERS);
  const [providers, setProviders] = useState<OcpiProviderDto[]>([]);
  const [backendOnline, setBackendOnline] = useState(false);

  const owners = useOwnerStations();

  // 1. Partner availability and prices from the ChargeMate OCPI service, refreshed while the page is visible
  useEffect(() => {
    if (!getOcpiApiBaseUrl()) return;
    let active = true;
    let loading = false;
    const load = async () => {
      if (loading || document.visibilityState === "hidden") return;
      loading = true;
      const [items, providersRes] = await Promise.all([fetchAllOcpiStations(), fetchOcpiProviders()]);
      loading = false;
      if (!active) return;
      setBackendOnline(items !== null);
      if (items) {
        setPartners(buildPartnerData(items));
      } else {
        setPartners((prev) => ({
          ...prev,
          stations: prev.stations.map((s) => withoutStaleCounts(s, prev.status[s.id])),
          status: Object.fromEntries(
            Object.entries(prev.status).map(([id, st]) => [id, ageStatus(st, Date.now())]),
          ),
        }));
      }
      if (providersRes) setProviders(providersRes);
    };
    void load();
    const timer = setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  // 2. Optional Supabase realtime fallback for legacy availability table
  useEffect(() => {
    if (!supabase) return;
    const load = async () => {
      try {
        const { data, error } = await supabase.from("availability").select("*");
        if (!error && data) {
          const map: StatusMap = {};
          (data as StationStatus[]).forEach((s) => {
            map[s.station_id] = { ...s, availabilityVerified: true };
          });
          setLegacyStatus((prev) => ({ ...map, ...prev }));
        }
      } catch {
        // Offline / prototype fallback
      }
    };
    load();

    // A browser may refuse the socket by throwing. Live updates are extra: never lose the page.
    let channel: ReturnType<typeof supabase.channel> | undefined;
    try {
      channel = supabase
        .channel("public:availability")
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "availability" },
          (payload) => {
            const newRow = payload.new as StationStatus;
            setLegacyStatus((prev) => ({
              ...prev,
              [newRow.station_id]: { ...newRow, availabilityVerified: true },
            }));
          },
        )
        .subscribe();
    } catch {
      // No live updates in this browser
    }

    return () => {
      if (channel) supabase?.removeChannel(channel);
    };
  }, []);

  const value = useMemo<OcpiContextValue>(
    () => ({
      statusMap: { ...legacyStatus, ...partners.status },
      ocpiStations: partners.stations,
      ocpiSummaries: partners.summaries,
      catalog: [...owners.stations, ...mergeCatalog(partners.stations, ALL_DIRECTORY_STATIONS)],
      ownerStationsReady: owners.ready,
      providers,
      backendOnline,
    }),
    [legacyStatus, partners, providers, backendOnline, owners],
  );

  return (
    <OcpiContext.Provider value={value}>
      <StatusContext.Provider value={value.statusMap}>{children}</StatusContext.Provider>
    </OcpiContext.Provider>
  );
};
