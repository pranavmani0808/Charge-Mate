import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { StationCard } from "@/components/StationCard";
import { StationStatusProvider } from "@/lib/StationStatusProvider";
import { STATIONS, type Station } from "@/lib/demo-data";
import { matchesStation, emptyFilters } from "@/lib/discovery";
import {
  formatOcpiTariffLabel,
  mapOcpiAvailabilityToStatus,
  ocpiSummaryToStationStatus,
  type OcpiStationSummaryDto,
} from "@/lib/ocpi-api";

function renderWithProviders(ui: React.ReactNode) {
  const rootRoute = createRootRoute({
    component: () => (
      <StationStatusProvider>{ui}</StationStatusProvider>
    ),
  });
  const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: () => null });
  const stationRoute = createRoute({ getParentRoute: () => rootRoute, path: "/station/$id", component: () => null });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, stationRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  return render(<RouterProvider router={router} />);
}

describe("OCPI Frontend Integration & Availability Display", () => {
  it("shows 'Availability unknown' instead of inventing live availability when unverified", async () => {
    const sampleStation: Station = STATIONS[0];
    renderWithProviders(<StationCard station={sampleStation} />);

    expect(await screen.findByText(sampleStation.name)).toBeInTheDocument();
    expect(screen.getByText("Availability unknown")).toBeInTheDocument();
    expect(screen.getByText("Unknown")).toBeInTheDocument();
  });

  it("maps OCPI StationSummaryDto into verified EVSE counts and formats tariff price", () => {
    const dto: OcpiStationSummaryDto = {
      id: "uuid-1",
      ocpiLocationId: "LOC-1",
      legacyStationId: null,
      providerId: "prov-1",
      providerName: "Sandbox EV",
      name: "[SIMULATED] Guindy Hub",
      address: "Guindy",
      city: "Chennai",
      state: "Tamil Nadu",
      countryCode: "IN",
      latitude: 13.0067,
      longitude: 80.2206,
      distanceKm: 1.2,
      maxPowerKw: 60,
      connectorTypes: ["CCS2", "Type 2"],
      availability: {
        stationId: "uuid-1",
        totalEvses: 4,
        availableEvses: 1,
        occupiedEvses: 2,
        unavailableEvses: 1,
        unknownEvses: 0,
        availabilityVerified: true,
        freshness: "FRESH",
        lastUpdated: new Date().toISOString(),
        dataSource: "SIMULATED",
        simulated: true,
        mlPrediction: {
          modelStatus: "NOT_DEPLOYED",
          expectedAvailableEvses: null,
          compatibilityProbability: null,
          estimatedWaitMinutes: null,
          peakHourDemand: null,
          confidence: null,
        },
      },
      primaryTariff: {
        id: "t-1",
        ocpiTariffId: "T-DC-60",
        currency: "INR",
        energyPricePerKwh: 21.5,
        flatFee: 10,
        parkingFeePerHour: null,
        timeRestrictionsSummary: "06:00-23:00",
        lastUpdated: new Date().toISOString(),
      },
    };

    expect(mapOcpiAvailabilityToStatus(dto.availability)).toBe("available");
    const status = ocpiSummaryToStationStatus(dto);
    expect(status.availableEvses).toBe(1);
    expect(status.occupiedEvses).toBe(2);
    expect(status.unavailableEvses).toBe(1);
    expect(status.simulated).toBe(true);
    expect(formatOcpiTariffLabel(dto.primaryTariff)).toBe("₹21.50 / kWh");
  });

  it("filters stations cleanly by maxPrice tier", () => {
    const budgetMatches = STATIONS.filter((s) =>
      matchesStation(s, { ...emptyFilters, maxPrice: "18" }),
    );
    expect(budgetMatches.length).toBeGreaterThan(0);
    expect(budgetMatches.every((s) => /\d+/.test(s.priceLabel))).toBe(true);
  });
});
