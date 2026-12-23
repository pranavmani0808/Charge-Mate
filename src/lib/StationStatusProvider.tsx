import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "./supabase";
import { type StationStatus } from "./types";
import { type Station } from "./demo-data";
import {
  fetchNearbyOcpiStations,
  fetchOcpiProviders,
  ocpiSummaryToDirectoryStation,
  ocpiSummaryToStationStatus,
  type OcpiProviderDto,
  type OcpiStationSummaryDto,
} from "./ocpi-api";

type StatusMap = Record<string, StationStatus>;

interface OcpiContextValue {
  statusMap: StatusMap;
  ocpiStations: Station[];
  ocpiSummaries: Record<string, OcpiStationSummaryDto>;
  providers: OcpiProviderDto[];
  backendOnline: boolean;
}

const StatusContext = createContext<StatusMap | null>(null);
const OcpiContext = createContext<OcpiContextValue>({
  statusMap: {},
  ocpiStations: [],
  ocpiSummaries: {},
  providers: [],
  backendOnline: false,
});

export const useStationStatus = () => {
  const ctx = useContext(StatusContext);
  if (!ctx) throw new Error("useStationStatus must be used within StationStatusProvider");
  return ctx;
};

export const useOcpiDirectory = () => useContext(OcpiContext);

export const StationStatusProvider = ({ children }: { children: ReactNode }) => {
  const [statusMap, setStatusMap] = useState<StatusMap>({});
  const [ocpiStations, setOcpiStations] = useState<Station[]>([]);
  const [ocpiSummaries, setOcpiSummaries] = useState<Record<string, OcpiStationSummaryDto>>({});
  const [providers, setProviders] = useState<OcpiProviderDto[]>([]);
  const [backendOnline, setBackendOnline] = useState(false);

  // 1. Load verified station availability via ChargeMate OCPI REST API (if configured)
  useEffect(() => {
    let active = true;
    const loadOcpi = async () => {
      const [stationsRes, providersRes] = await Promise.all([
        fetchNearbyOcpiStations({ size: 100 }),
        fetchOcpiProviders(),
      ]);
      if (!active) return;

      if (stationsRes) {
        setBackendOnline(true);
        const mappedStations: Station[] = [];
        const summaryLookup: Record<string, OcpiStationSummaryDto> = {};
        const nextStatus: StatusMap = {};

        for (const dto of stationsRes.items) {
          const station = ocpiSummaryToDirectoryStation(dto);
          const status = ocpiSummaryToStationStatus(dto);
          mappedStations.push(station);
          summaryLookup[station.id] = dto;
          summaryLookup[dto.id] = dto;
          nextStatus[station.id] = status;
          nextStatus[dto.id] = status;
        }
        setOcpiStations(mappedStations);
        setOcpiSummaries(summaryLookup);
        setStatusMap((prev) => ({ ...prev, ...nextStatus }));
      }
      if (providersRes) {
        setProviders(providersRes);
      }
    };
    loadOcpi();
    return () => {
      active = false;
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
          setStatusMap((prev) => ({ ...map, ...prev }));
        }
      } catch {
        // Offline / prototype fallback
      }
    };
    load();

    const channel = supabase
      .channel("public:availability")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "availability" },
        (payload) => {
          const newRow = payload.new as StationStatus;
          setStatusMap((prev) => ({
            ...prev,
            [newRow.station_id]: { ...newRow, availabilityVerified: true },
          }));
        },
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, []);

  return (
    <OcpiContext.Provider value={{ statusMap, ocpiStations, ocpiSummaries, providers, backendOnline }}>
      <StatusContext.Provider value={statusMap}>{children}</StatusContext.Provider>
    </OcpiContext.Provider>
  );
};
