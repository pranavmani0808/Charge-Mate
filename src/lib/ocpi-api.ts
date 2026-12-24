import type { Station, Connector } from "./demo-data";
import type {
  AvailabilityStatus,
  FreshnessLevel,
  MlPredictionPlaceholder,
  OcpiEvseSummary,
  OcpiTariffSummary,
  StationStatus,
} from "./types";

export interface OcpiAvailabilitySummaryDto {
  stationId: string;
  totalEvses: number;
  availableEvses: number;
  occupiedEvses: number;
  unavailableEvses: number;
  unknownEvses: number;
  availabilityVerified: boolean;
  freshness: FreshnessLevel;
  lastUpdated: string;
  dataSource: string;
  simulated: boolean;
  mlPrediction: MlPredictionPlaceholder;
}

export interface OcpiStationSummaryDto {
  id: string;
  ocpiLocationId: string;
  legacyStationId: string | null;
  providerId: string;
  providerName: string;
  name: string;
  address: string;
  city: string;
  state: string | null;
  countryCode: string;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
  maxPowerKw: number | null;
  connectorTypes: string[];
  availability: OcpiAvailabilitySummaryDto;
  primaryTariff: OcpiTariffSummary | null;
}

export interface OcpiStationDetailDto {
  station: OcpiStationSummaryDto;
  evses: OcpiEvseSummary[];
  tariffs: OcpiTariffSummary[];
}

export interface OcpiPagedStationsResponse {
  items: OcpiStationSummaryDto[];
  page: number;
  size: number;
  total: number;
}

export interface OcpiProviderDto {
  id: string;
  providerName: string;
  adapterType: string;
  countryCode: string;
  partyId: string;
  ocpiVersion: string;
  integrationStatus: string;
  syncIntervalSeconds: number;
  simulated: boolean;
  supportsTariffs: boolean;
  supportsSessions: boolean;
  supportsCdrs: boolean;
  lastSyncAt: string | null;
}

export const getOcpiApiBaseUrl = (): string => {
  const configured = import.meta.env.VITE_OCPI_API_URL;
  return typeof configured === "string" ? configured.trim().replace(/\/$/, "") : "";
};

export function mapOcpiAvailabilityToStatus(av: OcpiAvailabilitySummaryDto): AvailabilityStatus {
  if (!av.availabilityVerified) return "unknown";
  if (av.availableEvses > 0) return "available";
  if (av.occupiedEvses > 0) return "occupied";
  if (av.unavailableEvses > 0) return "offline";
  return "unknown";
}

export function ocpiSummaryToStationStatus(dto: OcpiStationSummaryDto): StationStatus {
  const av = dto.availability;
  return {
    station_id: dto.legacyStationId || dto.id,
    status: mapOcpiAvailabilityToStatus(av),
    updated_at: av.lastUpdated,
    totalEvses: av.totalEvses,
    availableEvses: av.availableEvses,
    occupiedEvses: av.occupiedEvses,
    unavailableEvses: av.unavailableEvses,
    unknownEvses: av.unknownEvses,
    availabilityVerified: av.availabilityVerified,
    freshness: av.freshness,
    dataSource: av.dataSource,
    simulated: av.simulated,
    tariff: dto.primaryTariff,
    mlPrediction: av.mlPrediction,
  };
}

export function formatOcpiTariffLabel(tariff: OcpiTariffSummary | null | undefined): string {
  if (!tariff || tariff.energyPricePerKwh === null || tariff.energyPricePerKwh === undefined) {
    return "Tariff unavailable";
  }
  const symbol = tariff.currency === "INR" ? "₹" : `${tariff.currency} `;
  return `${symbol}${Number(tariff.energyPricePerKwh).toFixed(2)} / kWh`;
}

export function ocpiSummaryToDirectoryStation(dto: OcpiStationSummaryDto): Station {
  const maxKw = dto.maxPowerKw ?? 22;
  const connTypes = dto.connectorTypes?.length ? dto.connectorTypes : ["CCS2"];
  const priceLabel = formatOcpiTariffLabel(dto.primaryTariff);

  return {
    id: dto.legacyStationId || dto.id,
    name: dto.name,
    brand: dto.providerName,
    town: dto.city || "Town not listed",
    state: dto.state ?? "",
    address: dto.address,
    km: 0,
    x: 500,
    y: 300,
    lat: Number(dto.latitude),
    lng: Number(dto.longitude),
    detourKm: 0.2,
    connectors: connTypes.map((c) => ({
      type: c as Connector,
      kw: maxKw,
      count: Math.max(1, dto.availability.totalEvses),
      available: dto.availability.availableEvses,
    })),
    priceLabel,
    sampleAvailable: dto.availability.availableEvses,
    sampleTotal: dto.availability.totalEvses,
    openNow: true,
    hours: "24 hours",
    amenities: [],
  };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchNearbyOcpiStations(params: {
  lat?: number;
  lng?: number;
  radiusKm?: number;
  connector?: string;
  minKw?: number;
  availableOnly?: boolean;
  network?: string;
  maxPrice?: number;
  page?: number;
  size?: number;
} = {}): Promise<OcpiPagedStationsResponse | null> {
  const base = getOcpiApiBaseUrl();
  if (!base) return null;

  const sp = new URLSearchParams();
  if (params.lat !== undefined) sp.set("lat", String(params.lat));
  if (params.lng !== undefined) sp.set("lng", String(params.lng));
  if (params.radiusKm !== undefined) sp.set("radiusKm", String(params.radiusKm));
  if (params.connector) sp.set("connector", params.connector);
  if (params.minKw !== undefined) sp.set("minKw", String(params.minKw));
  if (params.availableOnly) sp.set("availableOnly", "true");
  if (params.network) sp.set("network", params.network);
  if (params.maxPrice !== undefined) sp.set("maxPrice", String(params.maxPrice));
  sp.set("page", String(params.page ?? 0));
  sp.set("size", String(params.size ?? 100));

  return fetchJsonWithTimeout<OcpiPagedStationsResponse>(`${base}/api/stations/nearby?${sp.toString()}`);
}

export async function fetchOcpiStationDetail(id: string): Promise<OcpiStationDetailDto | null> {
  const base = getOcpiApiBaseUrl();
  if (!base) return null;
  return fetchJsonWithTimeout<OcpiStationDetailDto>(`${base}/api/stations/${encodeURIComponent(id)}`);
}

export async function fetchOcpiProviders(): Promise<OcpiProviderDto[] | null> {
  const base = getOcpiApiBaseUrl();
  if (!base) return null;
  return fetchJsonWithTimeout<OcpiProviderDto[]>(`${base}/api/providers`);
}
