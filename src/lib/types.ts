export type AvailabilityStatus = 'available' | 'occupied' | 'offline' | 'unknown';

export type FreshnessLevel = 'FRESH' | 'DELAYED' | 'STALE' | 'UNKNOWN';

export type OcpiEvseStatus =
  | 'AVAILABLE'
  | 'CHARGING'
  | 'RESERVED'
  | 'BLOCKED'
  | 'OUTOFORDER'
  | 'INOPERATIVE'
  | 'UNKNOWN';

export interface MlPredictionPlaceholder {
  modelStatus: string; // e.g. 'NOT_DEPLOYED'
  expectedAvailableEvses: number | null;
  compatibilityProbability: number | null;
  estimatedWaitMinutes: number | null;
  peakHourDemand: string | null;
  confidence: number | null;
}

export interface OcpiTariffSummary {
  id: string;
  ocpiTariffId: string;
  currency: string;
  energyPricePerKwh: number | null;
  flatFee: number | null;
  parkingFeePerHour: number | null;
  timeRestrictionsSummary: string | null;
  lastUpdated: string;
  // energyPricePerKwh excludes tax; energyPriceInclVat is what a driver pays
  energyVatPercent?: number | null;
  energyPriceInclVat?: number | null;
  timePriceInclVat?: number | null;
  priceVaries?: boolean;
}

export interface OcpiConnectorSummary {
  id: string;
  ocpiConnectorId: string;
  connectorType: string;
  format: string;
  powerType: string;
  maxVoltage: number | null;
  maxAmperage: number | null;
  maxElectricPowerWatts: number | null;
  maxPowerKw: number | null;
  tariffId: string | null;
}

export interface OcpiEvseSummary {
  id: string;
  ocpiEvseUid: string;
  evseId: string | null;
  status: OcpiEvseStatus;
  ocpiRawStatus: string;
  physicalReference: string | null;
  floorLevel: string | null;
  lastUpdated: string;
  freshness: FreshnessLevel;
  connectors: OcpiConnectorSummary[];
}

export interface StationStatus {
  station_id: string;
  status: AvailabilityStatus;
  updated_at: string; // ISO timestamp
  // Extended OCPI 2.2.1 EVSE-level telemetry (present when synced via OCPI backend)
  totalEvses?: number;
  availableEvses?: number;
  occupiedEvses?: number;
  unavailableEvses?: number;
  unknownEvses?: number;
  availabilityVerified?: boolean;
  freshness?: FreshnessLevel;
  dataSource?: string;
  simulated?: boolean;
  tariff?: OcpiTariffSummary | null;
  confirmedAt?: string | null; // when the partner last confirmed this status
  mlPrediction?: MlPredictionPlaceholder | null;
}

export type AmenityCategory =
  | 'food'
  | 'parking'
  | 'restroom'
  | 'wifi'
  | 'cafe'
  | 'multiplex'
  | 'fuel'
  | 'shopping'
  | 'other';

export interface Amenity {
  name: string;
  category: AmenityCategory;
}

export interface ConnectorStatus {
  type: string;
  kw: number | null; // null = not listed
  count: number | null;
  available?: number;
}
