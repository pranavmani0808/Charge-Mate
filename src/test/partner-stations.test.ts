import { describe, expect, it } from "vitest";
import { ALL_DIRECTORY_STATIONS } from "@/lib/demo-data";
import { parsePriceLowerBound } from "@/lib/discovery";
import { findListing, mergeCatalog, sameNetwork } from "@/lib/partner-stations";
import { buildPartnerData } from "@/lib/StationStatusProvider";
import {
  ageStatus,
  formatOcpiTariffLabel,
  ocpiSummaryToDirectoryStation,
  ocpiSummaryToStationStatus,
  type OcpiStationSummaryDto,
} from "@/lib/ocpi-api";

const listing = ALL_DIRECTORY_STATIONS.find((s) => s.brand.length > 5 && !/unknown|not listed/i.test(s.brand))!;

const dto = (over: Partial<OcpiStationSummaryDto> = {}): OcpiStationSummaryDto => ({
  id: "11111111-1111-1111-1111-111111111111",
  ocpiLocationId: "L1",
  legacyStationId: null,
  providerId: "p",
  providerName: listing.brand,
  name: "Partner name",
  address: "1 Test Road",
  city: "Chennai",
  state: null,
  countryCode: "IND",
  latitude: listing.lat! + 0.0003,
  longitude: listing.lng!,
  distanceKm: null,
  maxPowerKw: 60,
  connectorTypes: ["CCS2"],
  connectorGroups: [{ type: "CCS2", maxPowerKw: 60, evseCount: 2, availableEvses: 1 }],
  availability: {
    stationId: "x", totalEvses: 2, availableEvses: 1, occupiedEvses: 1, unavailableEvses: 0, unknownEvses: 0,
    availabilityVerified: true, freshness: "FRESH", lastUpdated: "2026-12-01T00:00:00Z",
    confirmedAt: new Date().toISOString(), dataSource: "OCPI_CPO", simulated: false,
    mlPrediction: {
      modelStatus: "NOT_DEPLOYED", expectedAvailableEvses: null, compatibilityProbability: null,
      estimatedWaitMinutes: null, peakHourDemand: null, confidence: null,
    },
  },
  ...over,
});

describe("partner stations in the directory", () => {
  it("takes the place of the same network's listing and keeps its id", () => {
    const { stations, status } = buildPartnerData([dto()]);
    expect(stations[0]!.id).toBe(listing.id);
    expect(status[listing.id]!.availableEvses).toBe(1);
    const catalog = mergeCatalog(stations, ALL_DIRECTORY_STATIONS);
    expect(catalog).toHaveLength(ALL_DIRECTORY_STATIONS.length);
    expect(catalog.filter((s) => s.id === listing.id).map((s) => s.name)).toEqual(["Partner name"]);
  });

  it("leaves a rival's listing in the same car park alone", () => {
    const { stations } = buildPartnerData([dto({ providerName: "Somebody Else" })]);
    expect(stations[0]!.id).toBe(dto().id);
    expect(mergeCatalog(stations, ALL_DIRECTORY_STATIONS)).toHaveLength(ALL_DIRECTORY_STATIONS.length + 1);
  });

  it("never lets an invented sandbox station replace a real one", () => {
    const base = dto();
    const { stations } = buildPartnerData([{ ...base, availability: { ...base.availability, simulated: true } }]);
    expect(stations[0]!.id).toBe(base.id);
  });

  it("does not reuse one listing for two partner stations", () => {
    const { stations } = buildPartnerData([dto(), dto({ id: "22222222-2222-2222-2222-222222222222" })]);
    expect(new Set(stations.map((s) => s.id)).size).toBe(2);
  });

  it("matches network names by their start only", () => {
    expect(sameNetwork("Tata Power", "Tata Power EZ Charge")).toBe(true);
    expect(sameNetwork("ChargeZone", "Charge Zone")).toBe(true);
    expect(sameNetwork("Statiq", "Zeon")).toBe(false);
    expect(findListing({ brand: listing.brand, lat: 0, lng: 0 }, ALL_DIRECTORY_STATIONS, new Set())).toBeUndefined();
  });

  it("shows gaps as gaps", () => {
    const s = ocpiSummaryToDirectoryStation(
      dto({ connectorTypes: [], connectorGroups: [], maxPowerKw: null }),
    );
    expect(s.connectors).toEqual([]);
    expect(s.hours).toBe("Hours not listed");
    expect(s.openNow).toBe(false);
    expect(s.priceLabel).toBe("Tariff unavailable");
  });

  it("stops calling a status live when nobody has confirmed it for half an hour", () => {
    const status = ocpiSummaryToStationStatus(dto());
    expect(ageStatus(status, Date.now()).availabilityVerified).toBe(true);
    const later = ageStatus(status, Date.now() + 31 * 60_000);
    expect(later).toMatchObject({ availabilityVerified: false, freshness: "STALE", status: "unknown" });
  });

  it("prices include tax and say when they vary", () => {
    const tariff = {
      id: "t", ocpiTariffId: "T", currency: "INR", energyPricePerKwh: 20, flatFee: null, parkingFeePerHour: null,
      timeRestrictionsSummary: null, lastUpdated: "", energyVatPercent: 18, energyPriceInclVat: 23.6,
    };
    expect(formatOcpiTariffLabel(tariff)).toBe("₹23.60 / kWh incl. tax");
    expect(formatOcpiTariffLabel({ ...tariff, priceVaries: true })).toBe("From ₹23.60 / kWh incl. tax");
    expect(formatOcpiTariffLabel({ ...tariff, energyPricePerKwh: null, energyPriceInclVat: null, timePriceInclVat: 60 })).toBe("₹60.00 / hour");
  });

  it("does not compare an hourly price with a per-kWh limit", () => {
    expect(parsePriceLowerBound("₹10.00 / hour")).toBeNull();
    expect(parsePriceLowerBound("From ₹23.60 / kWh incl. tax")).toBe(23.6);
  });
});
