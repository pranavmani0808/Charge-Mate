import type { Station } from "./demo-data";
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
  confirmedAt?: string | null;
}

export interface OcpiConnectorGroupDto {
  type: string;
  maxPowerKw?: number | null;
  evseCount: number;
  availableEvses?: number | null; // absent when availability is not verified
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
  primaryTariff?: OcpiTariffSummary | null;
  connectorGroups?: OcpiConnectorGroupDto[];
  openNow?: boolean | null;
  openingHours?: string | null;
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
    updated_at: av.confirmedAt ?? av.lastUpdated,
    confirmedAt: av.confirmedAt ?? null,
    totalEvses: av.totalEvses,
    availableEvses: av.availableEvses,
    occupiedEvses: av.occupiedEvses,
    unavailableEvses: av.unavailableEvses,
    unknownEvses: av.unknownEvses,
    availabilityVerified: av.availabilityVerified,
    freshness: av.freshness,
    dataSource: av.dataSource,
    simulated: av.simulated,
    tariff: dto.primaryTariff ?? null,
    mlPrediction: av.mlPrediction,
  };
}

/** The backend was unreachable: a status nobody has confirmed for half an hour is no longer live. */
export function ageStatus(status: StationStatus, now: number): StationStatus {
  if (!status.confirmedAt) return status;
  const minutes = (now - Date.parse(status.confirmedAt)) / 60_000;
  if (minutes <= 5) return status;
  if (minutes <= 30) return { ...status, freshness: "DELAYED" };
  return { ...status, freshness: "STALE", availabilityVerified: false, status: "unknown" };
}

/** What a driver pays, tax included. Never guesses: no price from the partner means no price here. */
export function formatOcpiTariffLabel(tariff: OcpiTariffSummary | null | undefined): string {
  const perKwh = tariff?.energyPriceInclVat ?? tariff?.energyPricePerKwh;
  const perHour = tariff?.timePriceInclVat;
  const amount = perKwh ?? perHour;
  if (!tariff || amount === null || amount === undefined) return "Tariff unavailable";
  const symbol = tariff.currency === "INR" ? "₹" : `${tariff.currency} `;
  const unit = perKwh !== null && perKwh !== undefined ? "kWh" : "hour";
  const taxed = unit === "kWh" && Number(tariff.energyVatPercent ?? 0) > 0;
  return `${tariff.priceVaries ? "From " : ""}${symbol}${Number(amount).toFixed(2)} / ${unit}${taxed ? " incl. tax" : ""}`;
}

export function ocpiSummaryToDirectoryStation(dto: OcpiStationSummaryDto, listingId?: string): Station {
  const av = dto.availability;
  const groups: OcpiConnectorGroupDto[] =
    dto.connectorGroups ??
    dto.connectorTypes.map((type) => ({ type, maxPowerKw: null, evseCount: 0 }));

  return {
    id: listingId ?? dto.legacyStationId ?? dto.id,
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
    detourKm: 0,
    connectors: groups.map((g) => ({
      type: g.type,
      kw: g.maxPowerKw ?? null,
      count: g.evseCount || null,
      ...(typeof g.availableEvses === "number" ? { available: g.availableEvses } : {}),
    })),
    priceLabel: formatOcpiTariffLabel(dto.primaryTariff),
    sampleAvailable: av.availabilityVerified ? av.availableEvses : 0,
    sampleTotal: av.totalEvses,
    openNow: dto.openNow === true,
    hours: dto.openingHours ?? "Hours not listed",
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

/** Every partner station, or null when any page fails, so a half list never hides stations. */
export async function fetchAllOcpiStations(): Promise<OcpiStationSummaryDto[] | null> {
  const items: OcpiStationSummaryDto[] = [];
  for (let page = 0; ; page++) {
    const res = await fetchNearbyOcpiStations({ page, size: 100 });
    if (!res) return null;
    items.push(...res.items);
    if (!res.items.length || items.length >= res.total) return items;
  }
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
