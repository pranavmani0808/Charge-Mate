import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useEffect } from "react";
import { useStationStatus } from "@/lib/StationStatusProvider";
import { useGeolocation, haversineDistance, type VehiclePosition } from "@/hooks/useGeolocation";
import { useUserSettings } from "@/lib/UserSettingsProvider";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Battery,
  CarFront,
  ChevronDown,
  Route as RouteIcon,
  MapPin,
  Zap,
  X,
  Navigation as NavigationIcon,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RouteMap } from "@/components/RouteMap";
import { OpenStreetMap } from "@/components/OpenStreetMap";
import { StationCard } from "@/components/StationCard";
import { StationFilters } from "@/components/StationFilters";
import {
  ALL_DIRECTORY_STATIONS,
  CORRIDOR,
  EV_PROFILES,
  isDemoCorridor,
  getTripCorridor,
  maxKw,
  powerLabel,
  STATION_NUMBER,
} from "@/lib/demo-data";
import { emptyFilters, matchesStation, demoStops, CITIES, pageMeta } from "@/lib/discovery";
import { calculateArbitraryTrip, type DynamicArbitraryTrip } from "@/lib/dynamic-routing";
import { stationsAlongRoute } from "@/lib/route-stations";
import { CBE_HIGHWAY_LAT_LONS, HIGHWAY_LAT_LONS } from "@/components/OpenStreetMap";
import { Mountain, TrendingUp, TrendingDown, Info } from "lucide-react";

export const Route = createFileRoute("/planner")({
  validateSearch: (s: Record<string, unknown>) => ({
    from: typeof s["from"] === "string" ? s["from"] : "Chennai",
    to: typeof s["to"] === "string" ? s["to"] : "Madurai",
  }),
  head: () =>
    pageMeta(
      "Trip planner",
      "Explore a Chennai to Madurai EV trip with a large illustrative map, battery inputs and sample charging stops.",
    ),
  component: Planner,
});

function Planner() {
  const search = Route.useSearch();
  return (
    <Trip key={`${search.from}-${search.to}`} initialFrom={search.from} initialTo={search.to} />
  );
}

function Trip({ initialFrom, initialTo }: { initialFrom: string; initialTo: string }) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [trip, setTrip] = useState({ from: initialFrom, to: initialTo });

  useEffect(() => {
    setFrom(initialFrom);
    setTo(initialTo);
    setTrip({ from: initialFrom, to: initialTo });
  }, [initialFrom, initialTo]);
  const { position, error: geoError, enabled, request: requestLocation } = useGeolocation();
  const { settings } = useUserSettings();
  // Geolocation hook – requestLocation() is called from UI
  const [model, setModel] = useState(() => settings.defaultEvModel || "custom");
  const [range, setRange] = useState(() => settings.defaultRangeKm || 300);
  const [battery, setBattery] = useState(() => settings.defaultStartingBattery || 80);
  const [reserve, setReserve] = useState(() => settings.batteryReservePercent || 10);
  const [advanced, setAdvanced] = useState(false);
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [sort, setSort] = useState("route");
  const [selected, setSelected] = useState<string>();
  const [mapEngine, setMapEngine] = useState<"osm" | "schematic">(() => settings.mapEnginePreference || "osm");
  const [applied, setApplied] = useState(() => ({
    range: settings.defaultRangeKm || 300,
    battery: settings.defaultStartingBattery || 80,
    reserve: settings.batteryReservePercent || 10,
  }));

  const activeProfile = useMemo(() => {
    return EV_PROFILES.find((p) => p.id === model) ?? EV_PROFILES[0];
  }, [model]);

  const handleModelChange = (id: string) => {
    setModel(id);
    const prof = EV_PROFILES.find((p) => p.id === id);
    if (prof) {
      setRange(prof.realHighwayRangeKm);
    }
  };

  // Navigation mode state
  const [isNavigating, setIsNavigating] = useState(false);
  const [showNavPanel, setShowNavPanel] = useState(false);

  // Vehicle position from geolocation
  const vehiclePosition: VehiclePosition | undefined = position?.coords
    ? {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      }
    : undefined;

  // Dynamic corridor matching based on EV station towns along the corridor
  const dynamicCorridor = useMemo(() => getTripCorridor(trip.from, trip.to), [trip.from, trip.to]);
  const isDirectDemo = isDemoCorridor(trip.from, trip.to);

  // Point-to-Point dynamic routing & 3D elevation calculation for any arbitrary route
  const arbitraryTrip = useMemo(() => calculateArbitraryTrip(trip.from, trip.to), [trip.from, trip.to]);
  const valid = isDirectDemo || dynamicCorridor !== null || arbitraryTrip !== null;

  const activeCorridor = dynamicCorridor ?? (arbitraryTrip ? {
    from: arbitraryTrip.fromName,
    to: arbitraryTrip.toName,
    startKm: 0,
    endKm: arbitraryTrip.roadDistanceKm,
    distanceKm: arbitraryTrip.roadDistanceKm,
    driveTime: arbitraryTrip.estimatedDriveTime,
    via: `${arbitraryTrip.fromName} - ${arbitraryTrip.toName} Highway`,
    reversed: false,
  } : {
    from: trip.from,
    to: trip.to,
    startKm: 0,
    endKm: CORRIDOR.distanceKm,
    distanceKm: CORRIDOR.distanceKm,
    driveTime: CORRIDOR.driveTime,
    via: CORRIDOR.via,
    reversed: trip.from.trim().toLowerCase().startsWith("madurai"),
  });

  const reversed = activeCorridor.reversed;

  // Filter stations within the route bounding km and matching the active corridor
  const isCbe = activeCorridor.corridorKey === "coimbatore" ||
                activeCorridor.via.includes("544") ||
                trip.to.toLowerCase().includes("coimbatore") ||
                trip.from.toLowerCase().includes("coimbatore");

  const stations = useMemo(
    () => {
      if (arbitraryTrip && !dynamicCorridor && !isDirectDemo) {
        // Use dynamically discovered stations along the arbitrary path
        return arbitraryTrip.stationsAlongRoute.filter((s) => matchesStation(s, filters));
      }
      return stationsAlongRoute(
        isCbe ? CBE_HIGHWAY_LAT_LONS : HIGHWAY_LAT_LONS,
        ALL_DIRECTORY_STATIONS,
      )
        .filter(
          (s) =>
            matchesStation(s, filters) &&
            s.km >= activeCorridor.startKm - 5 &&
            s.km <= activeCorridor.endKm + 5,
        )
        .sort((a, b) =>
        sort === "power"
          ? maxKw(b) - maxKw(a)
          : sort === "detour"
            ? a.detourKm - b.detourKm
            : reversed
              ? b.km - a.km
              : a.km - b.km,
      );
    },
    [filters, sort, reversed, activeCorridor.startKm, activeCorridor.endKm, arbitraryTrip, dynamicCorridor, isDirectDemo],
  );

  const plan = useMemo(
    () => {
      // Calculate effective range factoring in 3D terrain elevation penalty/gain
      let effectiveRange = applied.range;
      if (arbitraryTrip && arbitraryTrip.elevationEnergyImpactKwh !== 0) {
        const usableKwh = settings.usableBatteryKwh || (applied.range * 0.135);
        // Energy penalty in percentage of battery
        const elevationBatteryDeltaPct = (arbitraryTrip.elevationEnergyImpactKwh / usableKwh) * 100;
        // Incline penalty reduces effective distance range
        const penaltyMultiplier = Math.max(0.5, 1 - (elevationBatteryDeltaPct / 100));
        effectiveRange = Math.round(applied.range * penaltyMultiplier);
      }

      return demoStops(
        effectiveRange,
        applied.battery,
        applied.reserve,
        reversed,
        stations,
        activeCorridor.distanceKm,
      );
    },
    [applied.range, applied.battery, applied.reserve, reversed, stations, activeCorridor.distanceKm, arbitraryTrip, settings.usableBatteryKwh],
  );
  const detail = stations.find((s) => s.id === selected);

  // Calculate next station info for navigation
  const nextStation = useMemo(() => {
    if (!plan.feasible || plan.stops.length === 0 || !vehiclePosition) return null;
    const allStops = reversed ? [...plan.stops].reverse() : plan.stops;
    // Find the first stop that is ahead of current position
    for (const stop of allStops) {
      const dist = haversineDistance(
        vehiclePosition.lat,
        vehiclePosition.lng,
        stop.lat ?? 0,
        stop.lng ?? 0,
      );
      if (dist > 0) {
        return { station: stop, distanceKm: dist };
      }
    }
    return null;
  }, [plan, vehiclePosition, reversed]);

  // Estimate battery at arrival using calibrated vehicle consumption
  const estimatedBatteryAtArrival = useMemo(() => {
    if (!nextStation || !vehiclePosition) return null;
    // Calibrated consumption based on Wh/km and battery capacity from settings
    const baseWhPerKm = settings.efficiencyWhPerKm || 135;
    const styleFactor = settings.drivingStyle === "spirited" ? 1.15 : settings.drivingStyle === "efficient" ? 0.9 : 1.0;
    const acFactor = settings.acUsage === "always_on" ? 1.08 : settings.acUsage === "off" ? 0.95 : 1.0;
    const effectiveWhPerKm = baseWhPerKm * styleFactor * acFactor;

    const totalEnergyUsedKwh = (nextStation.distanceKm * effectiveWhPerKm) / 1000;
    const usablePackKwh = settings.usableBatteryKwh || (applied.range * 0.135);
    const batteryDropPercent = (totalEnergyUsedKwh / usablePackKwh) * 100;
    const remaining = Math.max(0, Math.round(applied.battery - batteryDropPercent));
    return remaining;
  }, [nextStation, vehiclePosition, applied.battery, applied.range, settings]);

  // Estimate ETA
  const etaText = useMemo(() => {
    if (!nextStation) return null;
    // Assume avg speed of 60 km/h on highway
    const hours = Math.floor(nextStation.distanceKm / 60);
    const mins = Math.round(((nextStation.distanceKm % 60) / 60) * 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins} min`;
  }, [nextStation]);

  // Estimate total trip energy & estimated charging cost across stops
  const tripCostEstimate = useMemo(() => {
    const baseWhPerKm = settings.efficiencyWhPerKm || 135;
    const styleFactor = settings.drivingStyle === "spirited" ? 1.15 : settings.drivingStyle === "efficient" ? 0.9 : 1.0;
    const acFactor = settings.acUsage === "always_on" ? 1.08 : settings.acUsage === "off" ? 0.95 : 1.0;
    const effectiveWhPerKm = baseWhPerKm * styleFactor * acFactor;

    // Total highway energy needed in kWh
    const totalHighwayEnergyKwh = (activeCorridor.distanceKm * effectiveWhPerKm) / 1000;
    // Account for 3D incline penalty if climbing
    const elevationPenaltyKwh = arbitraryTrip ? Math.max(0, arbitraryTrip.elevationEnergyImpactKwh) : 0;
    const totalEnergyNeededKwh = totalHighwayEnergyKwh + elevationPenaltyKwh;

    // Usable battery pack capacity
    const usablePackKwh = settings.usableBatteryKwh || 43.5;

    // 1. Total Trip Energy Cost (if 100% charged at public DC fast chargers @ ₹19 - ₹24 / kWh)
    const fullPublicMinCost = Math.round(totalEnergyNeededKwh * 19);
    const fullPublicMaxCost = Math.round(totalEnergyNeededKwh * 24);

    // 2. Out-of-pocket Highway Charging Expense:
    // Energy already in battery at departure above reserve buffer (e.g. from home charging @ ~₹6-8 / kWh)
    const initialAvailableKwh = Math.max(0, (usablePackKwh * (applied.battery - applied.reserve)) / 100);
    const energyToChargeKwh = Math.max(0, totalEnergyNeededKwh - initialAvailableKwh);

    // Real highway CPO tariffs in Tamil Nadu range from ₹19 to ₹24 per unit (+ GST / session fee)
    const highwayMinCost = Math.round(energyToChargeKwh * 19);
    const highwayMaxCost = Math.round(energyToChargeKwh * 24);
    const avgHighwayCost = Math.round(energyToChargeKwh * 21.5);

    return {
      totalEnergyNeededKwh: Math.round(totalEnergyNeededKwh),
      energyToChargeKwh: Math.round(energyToChargeKwh),
      fullPublicMinCost,
      fullPublicMaxCost,
      highwayMinCost,
      highwayMaxCost,
      avgHighwayCost,
      isFullyCovered: energyToChargeKwh <= 0,
      departureBattery: applied.battery,
    };
  }, [activeCorridor.distanceKm, settings, arbitraryTrip, applied.battery, applied.reserve]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTrip({ from, to });
    setApplied({ range, battery, reserve });
    setSelected(undefined);
    // Reset navigation when route changes
    setIsNavigating(false);
    setShowNavPanel(false);
  };

  const handleStartNavigation = () => {
    setIsNavigating(true);
    setShowNavPanel(true);
    requestLocation();
  };

  const handleStopNavigation = () => {
    setIsNavigating(false);
    setShowNavPanel(false);
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-5 pb-10 pt-7 md:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/"
            className="mb-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-moss"
          >
            <ArrowLeft className="size-3.5" />
            Back to Explore
          </Link>
          <h1 className="text-3xl font-semibold">Plan your charging stops.</h1>
        </div>
        <span className="label-mono text-muted-foreground">Trip planner · demo data</span>
      </div>
      <div className="grid border-y border-border lg:grid-cols-[300px_1fr]">
        <aside className="border-b border-border py-6 lg:border-b-0 lg:border-r lg:pr-6">
          <form onSubmit={submit} className="space-y-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <RouteIcon className="size-4 text-moss" />
              Trip details
            </h2>
            <div className="relative space-y-3">
              <label className="block text-xs font-medium">
                From
                <input
                  aria-label="Origin"
                  required
                  list="trip-cities"
                  className="field-input mt-1.5 pr-12"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="absolute right-3 top-[53px] z-10 size-7"
                title="Swap endpoints"
                aria-label="Swap origin and destination"
                onClick={() => {
                  setFrom(to);
                  setTo(from);
                }}
              >
                <ArrowUpDown className="size-3" />
              </Button>
              <label className="block text-xs font-medium">
                To
                <input
                  aria-label="Destination"
                  required
                  list="trip-cities"
                  className="field-input mt-1.5 pr-12"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
              <datalist id="trip-cities">
                {CITIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div className="space-y-4 border-t border-border pt-5">
              <label className="block text-xs font-medium">
                <span className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <CarFront className="size-3.5 text-muted-foreground" />
                    Your EV Model
                  </span>
                  {activeProfile.id !== "custom" && (
                    <span className="text-[11px] font-mono text-moss">
                      {activeProfile.batteryKwh} kWh · max {activeProfile.maxChargeKw} kW
                    </span>
                  )}
                </span>
                <select
                  aria-label="EV model"
                  className="field-input mt-2"
                  value={model}
                  onChange={(e) => handleModelChange(e.target.value)}
                >
                  {EV_PROFILES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium">
                Driving range (km)
                <input
                  aria-label="Driving range"
                  type="number"
                  min="100"
                  max="700"
                  required
                  className="field-input mt-1.5"
                  value={range}
                  onChange={(e) => setRange(Number(e.target.value))}
                />
              </label>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {activeProfile.id !== "custom"
                  ? `Real-world highway estimate for ${activeProfile.name}. Adjust if AC / cargo load is high.`
                  : "Range is your own estimate, not a manufacturer specification."}
              </p>
              <label className="block">
                <span className="flex items-center justify-between text-xs font-medium">
                  <span className="flex items-center gap-2">
                    <Battery className="size-4 text-muted-foreground" />
                    Current battery
                  </span>
                  <span className="font-mono text-sm">{battery}%</span>
                </span>
                <input
                  aria-label="Current battery"
                  type="range"
                  min="10"
                  max="100"
                  step="5"
                  value={battery}
                  onChange={(e) => setBattery(Number(e.target.value))}
                  className="mt-4 h-2 w-full"
                />
                <span className="mt-2 flex justify-between text-[10px] text-muted-foreground">
                  <span>10%</span>
                  <span>100%</span>
                </span>
              </label>
            </div>
            <div className="border-t border-border pt-3">
              <Button
                type="button"
                variant="ghost"
                className="h-8 w-full justify-between px-0 text-xs"
                aria-expanded={advanced}
                onClick={() => setAdvanced(!advanced)}
              >
                Advanced options <ChevronDown className={advanced ? "rotate-180" : ""} />
              </Button>
              {advanced && (
                <label className="mt-3 block text-xs font-medium">
                  Arrival reserve
                  <select
                    aria-label="Arrival reserve"
                    className="field-input mt-2"
                    value={reserve}
                    onChange={(e) => setReserve(Number(e.target.value))}
                  >
                    <option value="10">10%</option>
                    <option value="15">15%</option>
                    <option value="20">20%</option>
                  </select>
                  <span className="mt-2 block text-[11px] font-normal text-muted-foreground">
                    Illustrative stops assume charging to 80%.
                  </span>
                </label>
              )}
            </div>
            <Button type="submit" variant="lime" className="h-11 w-full">
              Find charging stops <ArrowRight />
            </Button>
          </form>
        </aside>
        <section className="relative min-w-0 py-5 lg:pl-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">
              {trip.from} → {trip.to}
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {valid ? activeCorridor.via : "No sample corridor"}
              </span>
              <div className="flex items-center rounded-md border border-border bg-card p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMapEngine("osm")}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    mapEngine === "osm"
                      ? "bg-moss text-white shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  OpenStreetMap
                </button>
                <button
                  type="button"
                  onClick={() => setMapEngine("schematic")}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    mapEngine === "schematic"
                      ? "bg-moss text-white shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Schematic
                </button>
              </div>
            </div>
          </div>
          {valid ? (
            <>
              <div className="h-[380px] md:h-[540px] lg:h-[580px]">
                {mapEngine === "osm" ? (
                  <OpenStreetMap
                    stations={stations}
                    suggestedStopIds={plan.stops.length > 0 ? plan.stops.map((s) => s.id) : undefined}
                    selectedId={selected!}
                    onSelect={setSelected}
                    reversed={reversed}
                    origin={trip.from}
                    destination={trip.to}
                    customPolyline={arbitraryTrip && !dynamicCorridor && !isDirectDemo ? arbitraryTrip.polyline : undefined}
                    vehiclePosition={isNavigating ? vehiclePosition : undefined}
                    followVehicle={isNavigating}
                  />
                ) : (
                  <RouteMap
                    stations={plan.stops.length > 0 ? plan.stops : stations}
                    selectedId={selected}
                    onSelect={setSelected}
                    reversed={reversed}
                    origin={trip.from}
                    destination={trip.to}
                  />
                )}
              </div>

              {/* Navigation Error */}
              {isNavigating && geoError && (
                <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {geoError}
                </div>
              )}

              {/* Navigation Panel */}
              {isNavigating && showNavPanel && nextStation && (
                <div className="mt-3 rounded-md border border-moss bg-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <NavigationIcon className="size-4 text-moss animate-pulse" />
                      <span className="text-xs font-semibold text-moss">NAVIGATING</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleStopNavigation}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-[10px] text-muted-foreground">NEXT STOP</p>
                      <p className="mt-0.5 text-sm font-semibold">{nextStation.station.name}</p>
                      <p className="text-xs text-muted-foreground">{nextStation.station.town}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground">DISTANCE</p>
                      <p className="mt-0.5 text-sm font-semibold">
                        {nextStation.distanceKm.toFixed(1)} km
                      </p>
                      <p className="text-xs text-muted-foreground">ETA: {etaText}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground">BATTERY AT ARRIVAL</p>
                      <p className="mt-0.5 text-sm font-semibold">
                        {estimatedBatteryAtArrival !== null ? `${estimatedBatteryAtArrival}%` : "—"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        From {applied.battery}%
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {detail && !isNavigating && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-moss bg-card p-4">
                  <div>
                    <p className="text-xs text-moss">
                      Stop {STATION_NUMBER[detail.id]} · {detail.brand}
                    </p>
                    <p className="mt-1 text-sm font-semibold">{detail.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {powerLabel(detail)} · {detail.priceLabel}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link to="/station/$id" params={{ id: detail.id }}>
                        Station details <ArrowRight />
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Close selected station"
                      onClick={() => setSelected(undefined)}
                    >
                      <X />
                    </Button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-[400px] flex-col items-center justify-center border border-border bg-map-land px-6 text-center">
              <MapPin className="size-8 text-moss" />
              <h2 className="mt-4 text-xl font-semibold">No demo route for this journey</h2>
              <p className="mt-3 max-w-sm text-sm text-muted-foreground">
                This preview only covers Chennai ↔ Madurai. You can still browse all the sample
                stations.
              </p>
              <Button
                variant="outline"
                className="mt-5"
                onClick={() => {
                  setFrom("Chennai");
                  setTo("Madurai");
                  setTrip({ from: "Chennai", to: "Madurai" });
                }}
              >
                Try Chennai → Madurai
              </Button>
            </div>
          )}
        </section>
      </div>

      {/* Navigation Status Bar */}
      {isNavigating && (
        <div className="mt-4 rounded-md border border-moss bg-moss/10 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CarFront className="size-4 text-moss" />
              <span className="text-xs font-medium text-moss">Live GPS Tracking Active</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleStartNavigation}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                {enabled ? "Tracking..." : "Use My Location"}
              </button>
              <span className="text-xs text-muted-foreground">|</span>
              <button
                type="button"
                onClick={handleStopNavigation}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Stop Navigation
              </button>
            </div>
          </div>
        </div>
      )}

      {valid && (
        <>
          <section className="grid gap-5 border-b border-border py-6 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["Trip distance", `~${activeCorridor.distanceKm} km`, "Illustrative corridor"],
              ["Driving time", activeCorridor.driveTime, "Excludes charging · demo"],
              ["Suggested stops", String(plan.stops.length), "Illustrative, not travel advice"],
              [
                "Starting range",
                `${Math.round((applied.range * applied.battery) / 100)} km`,
                "From your battery & range input",
              ],
              [
                "Est. charging cost",
                tripCostEstimate.isFullyCovered
                  ? "₹0 (No charge needed)"
                  : `₹${tripCostEstimate.highwayMinCost.toLocaleString("en-IN")} – ₹${tripCostEstimate.highwayMaxCost.toLocaleString("en-IN")}`,
                tripCostEstimate.isFullyCovered
                  ? "Covered by departure battery"
                  : `~${tripCostEstimate.energyToChargeKwh} kWh highway DC (Full trip: ₹${tripCostEstimate.fullPublicMinCost.toLocaleString("en-IN")}–₹${tripCostEstimate.fullPublicMaxCost.toLocaleString("en-IN")})`,
              ],
            ].map(([label, value, note]) => (
              <div key={label}>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-2 text-xl font-semibold">{value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
              </div>
            ))}
          </section>

          {/* 3D Elevation & Hill Incline Physics Bar */}
          {arbitraryTrip && (
            <div className="my-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-3.5 text-xs text-foreground shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-moss">
                  <Mountain className="size-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5 font-medium">
                    <span>Terrain Elevation Profile:</span>
                    <span className="font-semibold">
                      {arbitraryTrip.originGeo.elevationM} m → {arbitraryTrip.destGeo.elevationM} m
                    </span>
                    <span className="text-muted-foreground">
                      (Δ {arbitraryTrip.elevationDeltaM >= 0 ? `+${arbitraryTrip.elevationDeltaM}` : arbitraryTrip.elevationDeltaM} m)
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {arbitraryTrip.elevationDeltaM > 50 ? (
                      <span className="inline-flex items-center gap-1 text-amber-500 font-medium">
                        <TrendingUp className="size-3" /> Uphill incline penalty: ~{Math.abs(arbitraryTrip.elevationEnergyImpactKwh)} kWh extra battery consumption
                      </span>
                    ) : arbitraryTrip.elevationDeltaM < -50 ? (
                      <span className="inline-flex items-center gap-1 text-green-500 font-medium">
                        <TrendingDown className="size-3" /> Downhill descent recovery: ~{Math.abs(arbitraryTrip.elevationEnergyImpactKwh)} kWh regen energy recaptured
                      </span>
                    ) : (
                      "Relatively flat highway profile. Standard cruising consumption applied."
                    )}
                  </p>
                </div>
              </div>
              <div className="text-right text-[11px] text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {Math.abs(arbitraryTrip.elevationDeltaM) > 50 ? "3D Physics Calibrated" : "Flat Grade"}
                </span>
              </div>
            </div>
          )}

          {/* Action Buttons: Start Navigation & Export to Google Maps */}
          {plan.stops.length > 0 && !isNavigating && (
            <div className="py-4 grid gap-3 sm:grid-cols-2">
              <Button
                variant="lime"
                className="w-full gap-2"
                onClick={handleStartNavigation}
              >
                <NavigationIcon className="size-4" />
                Start In-App Navigation
              </Button>
              <Button
                asChild
                variant="outline"
                className="w-full gap-2 border-moss text-moss hover:bg-moss/10"
              >
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
                    trip.from + ", Tamil Nadu"
                  )}&destination=${encodeURIComponent(
                    trip.to + ", Tamil Nadu"
                  )}&waypoints=${encodeURIComponent(
                    plan.stops
                      .map((s) => (s.lat && s.lng ? `${s.lat},${s.lng}` : s.name))
                      .join("|")
                  )}&travelmode=driving`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="size-4" />
                  Export to Google Maps
                </a>
              </Button>
            </div>
          )}

          <section className="py-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">Charging stops along your route</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stations.length} listed stations within 5 km of the road. Suggested stops use only those with a known car connector and power. Live availability is not reported.
                </p>
              </div>
              <label className="text-xs text-muted-foreground">
                Sort{" "}
                <select
                  aria-label="Sort route stations"
                  className="ml-2 h-9 border border-border bg-card px-2 text-foreground"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="route">Along route</option>
                  <option value="detour">Shortest detour</option>
                  <option value="power">Highest power</option>
                </select>
              </label>
            </div>
            <div className="mb-6 border-y border-border py-4">
              <StationFilters compact value={filters} onChange={setFilters} />
            </div>
            {plan.stops.length > 0 && (
              <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
                <Zap className="size-4 text-moss" />
                <span className="font-medium">Suggested sequence (demo):</span>
                {plan.stops.map((s, i) => (
                  <Button
                    variant="secondary"
                    size="sm"
                    key={s.id}
                    onClick={() => {
                      setSelected(s.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    {i + 1}. {s.town}
                  </Button>
                ))}
              </div>
            )}
            {!plan.feasible && (
              <p role="status" className="mb-5 border-l-2 border-warn bg-muted p-4 text-sm">
                These inputs and filters leave a gap between sample stops. Try more battery, a
                longer range, or fewer filters. This is not a verified charging plan.
              </p>
            )}
            {stations.length ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {stations.map((s) => (
                  <StationCard
                    key={s.id}
                    station={s}
                    stop={STATION_NUMBER[s.id]}
                    selected={selected === s.id}
                    reversed={reversed}
                    onSelect={() => {
                      setSelected(s.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                ))}
              </div>
            ) : (
              <div className="py-10 text-center">
                <h3 className="font-semibold">No stations match these filters</h3>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => setFilters({ ...emptyFilters })}
                >
                  Clear filters
                </Button>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
