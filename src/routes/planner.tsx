import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { haversineDistance, useGeolocation, type VehiclePosition } from "@/hooks/useGeolocation";
import { useAccount } from "@/lib/account";
import { myDetails } from "@/lib/account-data";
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
  X,
  Navigation as NavigationIcon,
  ExternalLink,
  Flag,
  Loader2,
  LocateFixed,
  Mountain,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RouteMap, fitsSchematic } from "@/components/RouteMap";
import { OpenStreetMap } from "@/components/OpenStreetMap";
import { ChargeBefore } from "@/components/ChargeBefore";
import { SaveTrip } from "@/components/SaveTrip";
import { StaffStatus } from "@/components/StaffStatus";
import { StationCard } from "@/components/StationCard";
import { StationFilters } from "@/components/StationFilters";
import { CONNECTORS, EV_PROFILES, maxKw, powerLabel } from "@/lib/demo-data";
import { brandLabel, emptyFilters, matchesStation, CITIES, pageMeta } from "@/lib/discovery";
import { climbBetween } from "@/lib/dynamic-routing";
import {
  findPlace,
  findRoute,
  loadRoadData,
  placeLabel,
  suggestPlaces,
  type RoadData,
} from "@/lib/road-network";
import { useOcpiDirectory } from "@/lib/StationStatusProvider";
import { useCheckinSummaries } from "@/lib/rider-checkins";
import { logInterest, staffUpdate, useStationLive } from "@/lib/station-live";
import { cumulativeKm, projectOnLine, stationsAlongRoute } from "@/lib/route-stations";
import { formatDuration, planStops, stationsInReach, type TripVehicle } from "@/lib/trip-planner";

/** The whole trip is in the address, so Back, refresh and shared links keep it. */
interface TripSearch {
  from: string;
  to: string;
  model?: string;
  range?: number;
  battery?: number;
  reserve?: number;
}

export const Route = createFileRoute("/planner")({
  validateSearch: (s: Record<string, unknown>): TripSearch => {
    const num = (key: string, min: number, max: number) => {
      const v = Number(s[key] ?? NaN);
      return v >= min && v <= max ? { [key]: v } : {};
    };
    return {
      from: typeof s["from"] === "string" ? s["from"] : "Chennai",
      to: typeof s["to"] === "string" ? s["to"] : "Madurai",
      ...(EV_PROFILES.some((p) => p.id === s["model"]) ? { model: s["model"] as string } : {}),
      ...num("range", 30, 700),
      ...num("battery", 1, 100),
      ...num("reserve", 0, 50),
    };
  },
  head: () =>
    pageMeta(
      "Trip planner",
      "Plan an EV trip on real roads in Tamil Nadu, with verified charging stops chosen from your car's range and battery.",
    ),
  component: Planner,
});

/** Stations this close to the road count as being on the way. */
const MAX_OFF_ROUTE_KM = 5;
const CARDS_AT_FIRST = 24;

function Planner() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const address = JSON.stringify(search);
  const submitted = useRef(address);
  // Start the form afresh for a link or Back, but not for the trip it has just submitted
  const [form, setForm] = useState({ address, id: 0 });
  if (form.address !== address) {
    setForm({ address, id: address === submitted.current ? form.id : form.id + 1 });
  }
  return (
    <Trip
      key={form.id}
      initial={search}
      onPlan={(next) => {
        submitted.current = JSON.stringify(next);
        void navigate({ search: next, resetScroll: false });
      }}
    />
  );
}

function Trip({
  initial,
  onPlan,
}: {
  initial: TripSearch;
  onPlan: (next: Required<TripSearch>) => void;
}) {
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [trip, setTrip] = useState({ from: initial.from, to: initial.to });
  const [locating, setLocating] = useState(false);
  const mapRef = useRef<HTMLElement>(null);
  const { position, error: geoError, enabled, request: requestLocation } = useGeolocation();
  const { settings } = useUserSettings();
  const { catalog } = useOcpiDirectory();
  const [model, setModel] = useState(() => initial.model ?? (settings.defaultEvModel || "custom"));
  const [range, setRange] = useState(() => initial.range ?? (settings.realHighwayRangeKm || 300));
  const [battery, setBattery] = useState(
    () => initial.battery ?? (settings.defaultStartingBattery || 80),
  );
  const [reserve, setReserve] = useState(
    () => initial.reserve ?? (settings.batteryReservePercent || 10),
  );
  const [advanced, setAdvanced] = useState(false);
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [sort, setSort] = useState("route");
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [mapEngine, setMapEngine] = useState<"osm" | "schematic">(
    () => settings.mapEnginePreference || "osm",
  );
  const [applied, setApplied] = useState(() => ({ model, range, battery, reserve }));
  const [isNavigating, setIsNavigating] = useState(false);

  const [roads, setRoads] = useState<RoadData | null>(null);
  const [roadsFailed, setRoadsFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setRoadsFailed(false);
    loadRoadData().then(
      (data) => active && setRoads(data),
      () => active && setRoadsFailed(true),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  // The signed-in driver's saved car and range, unless the link already says
  const account = useAccount();
  const saved = useQuery({
    queryKey: ["my-details", account.user?.id],
    queryFn: myDetails,
    enabled: Boolean(account.user),
  }).data;
  const [usedSaved, setUsedSaved] = useState(false);
  if (saved && !usedSaved) {
    setUsedSaved(true);
    if (initial.range === undefined && initial.model === undefined) {
      const known = EV_PROFILES.find((p) => p.name.toLowerCase() === saved.car.toLowerCase());
      const mine = { model: known?.id ?? "custom", range: Math.min(saved.range_km, 700) };
      setModel(mine.model);
      setRange(mine.range);
      setApplied((now) => ({ ...now, ...mine }));
    }
  }

  const activeProfile = EV_PROFILES.find((p) => p.id === model) ?? EV_PROFILES[0]!;
  const handleModelChange = (id: string) => {
    setModel(id);
    const prof = EV_PROFILES.find((p) => p.id === id);
    if (prof) setRange(prof.realHighwayRangeKm);
  };

  const vehiclePosition: VehiclePosition | undefined = useMemo(
    () =>
      position?.coords
        ? {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
          }
        : undefined,
    [position],
  );

  // Fill in the nearest town once, only after the rider asked for it
  useEffect(() => {
    if (!locating || !roads) return;
    if (position) {
      const { latitude, longitude } = position.coords;
      let best = roads.places[0];
      let bestKm = Infinity;
      for (const p of roads.places) {
        const km = haversineDistance(latitude, longitude, p.lat, p.lng);
        if (km < bestKm) [best, bestKm] = [p, km];
      }
      if (best) setFrom(placeLabel(best));
    }
    if (position || geoError) setLocating(false);
  }, [locating, roads, position, geoError]);

  const places = useMemo(
    () =>
      roads && {
        origin: findPlace(roads.places, trip.from),
        dest: findPlace(roads.places, trip.to),
      },
    [roads, trip],
  );
  const route = useMemo(
    () =>
      roads && places?.origin && places.dest
        ? findRoute(roads.network, places.origin, places.dest)
        : null,
    [roads, places],
  );
  const suggestions = useMemo(() => {
    if (!roads) return CITIES;
    return [...new Set([...suggestPlaces(roads.places, from), ...suggestPlaces(roads.places, to)])];
  }, [roads, from, to]);

  const problem = roadsFailed
    ? {
        title: "Could not load the road map",
        text: "Check your connection, then try again.",
        retry: true,
      }
    : !places
      ? null
      : !places.origin || !places.dest
        ? {
            title: `We could not find “${places.origin ? trip.to : trip.from}”`,
            text: "Check the spelling, or pick a nearby town from the list as you type.",
          }
        : !route
          ? {
              title: "No road found between these places",
              text: "This happens for islands and a few remote towns away from the main highways.",
            }
          : route.distanceKm < 2
            ? {
                title: "Start and destination are the same place",
                text: "Choose two different towns to plan a trip.",
              }
            : null;

  // Every station near the road, before filters
  const nearby = useMemo(
    () =>
      route ? stationsAlongRoute(route.line, catalog, MAX_OFF_ROUTE_KM, route.distanceKm) : [],
    [route, catalog],
  );
  const matching = useMemo(
    () => nearby.filter((s) => matchesStation(s, filters)),
    [nearby, filters],
  );
  const stations = useMemo(
    () =>
      sort === "power"
        ? [...matching].sort((a, b) => maxKw(b) - maxKw(a))
        : sort === "detour"
          ? [...matching].sort((a, b) => a.detourKm - b.detourKm)
          : matching,
    [matching, sort],
  );

  const vehicle: TripVehicle = useMemo(() => {
    const profile = EV_PROFILES.find((p) => p.id === applied.model) ?? EV_PROFILES[0]!;
    const own = profile.id === settings.defaultEvModel;
    return {
      rangeKm: applied.range,
      batteryKwh: own ? settings.usableBatteryKwh : profile.batteryKwh,
      maxDcKw: own ? settings.maxDcFastChargeKw : profile.maxChargeKw,
      maxAcKw: settings.maxAcChargeKw,
      connector:
        own && (CONNECTORS as string[]).includes(settings.chargingPortType)
          ? (settings.chargingPortType as TripVehicle["connector"])
          : profile.connector,
    };
  }, [applied, settings]);

  const climb = useMemo(
    () =>
      places?.origin && places.dest ? climbBetween(places.origin.name, places.dest.name) : null,
    [places],
  );
  const riderReports = useCheckinSummaries();
  // Riders agree it is broken, or its own staff say so
  const live = useStationLive();
  const shouldAvoid = useCallback(
    (id: string) => {
      const staff = staffUpdate(live.get(id));
      if (staff?.fresh) return staff.state === "down";
      return Boolean(riderReports.get(id)?.avoid);
    },
    [live, riderReports],
  );
  const avoided = useMemo(() => matching.filter((s) => shouldAvoid(s.id)), [matching, shouldAvoid]);

  // A net climb costs energy, so the same battery covers less road
  const fullRangeKm = useMemo(() => {
    if (!route) return vehicle.rangeKm;
    const flatKwh = (route.distanceKm / vehicle.rangeKm) * vehicle.batteryKwh;
    const climbKwh = Math.max(0, climb?.energyKwh ?? 0);
    return (vehicle.rangeKm * flatKwh) / (flatKwh + climbKwh);
  }, [route, vehicle, climb]);

  const plan = useMemo(() => {
    if (!route) return null;
    return planStops({
      distanceKm: route.distanceKm,
      vehicle: { ...vehicle, rangeKm: fullRangeKm },
      startPct: applied.battery,
      reservePct: applied.reserve,
      targetPct: Math.max(settings.targetChargeAtStopsPercent, applied.reserve + 20),
      stations: avoided.length ? matching.filter((s) => !avoided.includes(s)) : matching,
    });
  }, [
    route,
    vehicle,
    fullRangeKm,
    applied,
    settings.targetChargeAtStopsPercent,
    matching,
    avoided,
  ]);

  const stops = useMemo(() => (plan?.ok ? plan.stops : []), [plan]);
  const stopStations = useMemo(() => stops.map((s) => s.station), [stops]);
  const stopIds = useMemo(() => stopStations.map((s) => s.id), [stopStations]);
  const schematicFits = useMemo(() => Boolean(route && fitsSchematic(route.line)), [route]);
  const detail = stations.find((s) => s.id === selected);

  // How far along the road the car is
  const progress = useMemo(() => {
    if (!isNavigating || !vehiclePosition || !route) return null;
    const cum = cumulativeKm(route.line);
    const at = projectOnLine(route.line, cum, vehiclePosition.lat, vehiclePosition.lng);
    return at && { doneKm: at.km * (route.distanceKm / cum.at(-1)!), offKm: at.offKm };
  }, [isNavigating, vehiclePosition, route]);

  // Chargers in reach when the range left does not cover the rest of the trip
  const chargeBefore = useMemo(() => {
    if (!route || !places?.origin) return null;
    const fromKm = progress?.doneKm ?? 0;
    const leftKm = Math.max(0, (fullRangeKm * applied.battery) / 100 - fromKm);
    const reserveKm = (fullRangeKm * applied.reserve) / 100;
    const toGoKm = route.distanceKm - fromKm;
    if (leftKm - reserveKm >= toGoKm) return null;
    const skip = new Set(avoided.map((s) => s.id));
    return {
      leftKm,
      toGoKm,
      reachable: stationsInReach({
        along: matching.filter((s) => !skip.has(s.id)),
        around: catalog.filter((s) => matchesStation(s, filters) && !shouldAvoid(s.id)),
        here: progress && vehiclePosition ? vehiclePosition : places.origin,
        fromKm,
        leftKm,
        reserveKm,
        vehicle,
      }),
    };
  }, [
    route,
    places,
    progress,
    fullRangeKm,
    applied,
    matching,
    avoided,
    catalog,
    filters,
    shouldAvoid,
    vehiclePosition,
    vehicle,
  ]);
  const outsideTamilNadu = [places?.origin, places?.dest].some(
    (p) => p?.state && p.state !== "Tamil Nadu",
  );

  // Next stop ahead of the car, measured along the road
  const nextStop = useMemo(() => {
    if (!progress || !route) return null;
    const { doneKm, offKm } = progress;
    const next = stops.find((s) => s.station.km > doneKm);
    const toKm = (next?.station.km ?? route.distanceKm) - doneKm + offKm;
    return {
      name: next?.station.name ?? trip.to,
      town: next?.station.town ?? "Destination",
      distanceKm: toKm,
      eta: formatDuration((toKm / route.distanceKm) * route.driveHours * 60),
      arrivePct: next ? next.arrivePct : plan?.ok ? plan.arrivePct : null,
    };
  }, [progress, route, stops, plan, trip.to]);

  const showMap = (onlyIfBelow = false) => {
    const map = mapRef.current;
    if (!map || (onlyIfBelow && window.matchMedia("(min-width: 1024px)").matches)) return;
    map.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTrip({ from, to });
    setApplied({ model, range, battery, reserve });
    setSelected(undefined);
    setShowAll(false);
    setIsNavigating(false);
    onPlan({ from, to, model, range, battery: Math.round(battery * 10) / 10, reserve });
    // On a phone the answer is below the form
    showMap(true);
  };
  const handleStartNavigation = () => {
    setIsNavigating(true);
    requestLocation();
  };
  const handleStopNavigation = () => setIsNavigating(false);
  const showOnMap = (id: string) => {
    setSelected(id);
    showMap();
  };

  // With a full plan the stops come first; without one, or on the road, the warning does
  const warnFirst = !plan?.ok || isNavigating;
  const chargeList = chargeBefore && (
    <ChargeBefore {...chargeBefore} destination={trip.to} onMap={showOnMap} />
  );

  const via = route?.highways.slice(0, 4).join(" · ") ?? "";
  // Public DC tariffs seen on Indian highways, ₹ per kWh
  const cost = (kwh: number) =>
    `₹${Math.round(kwh * 19).toLocaleString("en-IN")} – ₹${Math.round(kwh * 24).toLocaleString("en-IN")}`;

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
      </div>
      <div className="grid border-y border-border lg:grid-cols-[300px_1fr]">
        <aside className="border-b border-border py-6 lg:border-b-0 lg:border-r lg:pr-6">
          <form onSubmit={submit} className="space-y-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <RouteIcon className="size-4 text-moss" />
              Trip details
            </h2>
            <div className="relative space-y-3">
              <div className="text-xs font-medium">
                <div className="flex items-center justify-between">
                  <label htmlFor="planner-from">From</label>
                  <button
                    type="button"
                    onClick={() => {
                      requestLocation();
                      setLocating(true);
                    }}
                    className="-my-3 inline-flex items-center gap-1 py-3 pl-3 font-normal text-moss hover:underline"
                  >
                    <LocateFixed className="size-3.5" />
                    {locating ? "Finding you" : "Use my location"}
                  </button>
                </div>
                <input
                  id="planner-from"
                  aria-label="Origin"
                  required
                  list="trip-cities"
                  className="field-input mt-1.5 pr-12"
                  value={from}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="absolute right-2 top-[52px] z-10 size-8 pointer-coarse:top-[48px]"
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
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
              <datalist id="trip-cities">
                {suggestions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              {geoError && !isNavigating && (
                <p role="status" className="text-xs text-destructive">
                  {geoError}
                </p>
              )}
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
                Range on a full battery (km)
                <input
                  aria-label="Driving range"
                  type="number"
                  min="30"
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
              <label className="block text-xs font-medium">
                Range left now (km)
                <input
                  aria-label="Range left now"
                  type="number"
                  min="5"
                  max="700"
                  required
                  className="field-input mt-1.5"
                  value={Math.round((range * battery) / 100) || ""}
                  onChange={(e) => {
                    const left = Number(e.target.value);
                    if (left > range) setRange(left);
                    setBattery(left > range ? 100 : (left / (range || 1)) * 100);
                  }}
                />
                <span className="mt-1.5 block text-[11px] font-normal text-muted-foreground">
                  Copy the number your dashboard shows, or move the battery slider.
                </span>
              </label>
              <label className="block">
                <span className="flex items-center justify-between text-xs font-medium">
                  <span className="flex items-center gap-2">
                    <Battery className="size-4 text-muted-foreground" />
                    Current battery
                  </span>
                  <span className="font-mono text-sm">{Math.round(battery)}%</span>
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
                    Stops charge to {settings.targetChargeAtStopsPercent}%. Change this in Settings.
                  </span>
                </label>
              )}
            </div>
            <Button type="submit" variant="lime" className="h-11 w-full">
              Find charging stops <ArrowRight />
            </Button>
          </form>
        </aside>
        <section ref={mapRef} className="relative min-w-0 scroll-mt-2 py-5 lg:pl-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">
              {trip.from} → {trip.to}
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {via && `via ${via}`}
              </span>
              {schematicFits && (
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
                    Map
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
                    Diagram
                  </button>
                </div>
              )}
            </div>
          </div>
          {problem ? (
            <div
              role="alert"
              className="flex h-[400px] flex-col items-center justify-center border border-border bg-map-land px-6 text-center"
            >
              <MapPin className="size-8 text-moss" />
              <h2 className="mt-4 text-xl font-semibold">{problem.title}</h2>
              <p className="mt-3 max-w-sm text-sm text-muted-foreground">{problem.text}</p>
              {problem.retry && (
                <Button variant="outline" className="mt-5" onClick={() => setAttempt((n) => n + 1)}>
                  Try again
                </Button>
              )}
            </div>
          ) : !route ? (
            <div
              role="status"
              className="flex h-[400px] flex-col items-center justify-center gap-3 border border-border bg-map-land text-sm text-muted-foreground"
            >
              <Loader2 className="size-6 animate-spin text-moss" />
              Loading India&apos;s road map
            </div>
          ) : (
            <>
              <div className="h-[380px] md:h-[540px] lg:h-[580px]">
                {mapEngine === "osm" || !schematicFits ? (
                  <OpenStreetMap
                    stations={stations}
                    suggestedStopIds={stopIds}
                    selectedId={selected!}
                    onSelect={setSelected}
                    origin={trip.from}
                    destination={trip.to}
                    customPolyline={route.line}
                    vehiclePosition={isNavigating ? vehiclePosition : undefined}
                    followVehicle={isNavigating}
                  />
                ) : (
                  <RouteMap
                    stations={stopStations.length ? stopStations : stations}
                    selectedId={selected}
                    onSelect={setSelected}
                    origin={trip.from}
                    destination={trip.to}
                    line={route.line}
                  />
                )}
              </div>

              <p className="mt-2 text-[11px] text-muted-foreground">
                Road data{" "}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  © OpenStreetMap contributors
                </a>
                , via Overture Maps. Main highways only, without live traffic or closures.
              </p>

              {/* Navigation Error */}
              {isNavigating && geoError && (
                <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {geoError}
                </div>
              )}

              {/* Navigation Panel */}
              {isNavigating && nextStop && (
                <div className="mt-3 rounded-md border border-moss bg-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <NavigationIcon className="size-4 text-moss animate-pulse" />
                      <span className="text-xs font-semibold text-moss">NAVIGATING</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleStopNavigation}
                      aria-label="Stop navigation"
                      className="-m-3 p-3 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-[10px] text-muted-foreground">NEXT STOP</p>
                      <p className="mt-0.5 text-sm font-semibold">{nextStop.name}</p>
                      <p className="text-xs text-muted-foreground">{nextStop.town}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground">DISTANCE</p>
                      <p className="mt-0.5 text-sm font-semibold">
                        {nextStop.distanceKm.toFixed(1)} km
                      </p>
                      <p className="text-xs text-muted-foreground">About {nextStop.eta}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground">BATTERY AT ARRIVAL</p>
                      <p className="mt-0.5 text-sm font-semibold">
                        {nextStop.arrivePct !== null ? `${Math.round(nextStop.arrivePct)}%` : "—"}
                      </p>
                      <p className="text-xs text-muted-foreground">Planned</p>
                    </div>
                  </div>
                </div>
              )}

              {detail && !isNavigating && (
                <div
                  className={`mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-moss bg-card p-4 ${mapEngine === "osm" || !schematicFits ? "sm:hidden" : ""}`}
                >
                  <div>
                    <p className="text-xs text-moss">
                      km {detail.km} · {brandLabel(detail.brand)}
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

      {route && plan && !problem && (
        <>
          {warnFirst && chargeList}
          {outsideTamilNadu && (
            <p className="my-4 text-sm text-muted-foreground">
              ChargeMate only shows verified stations in Tamil Nadu for now, so the rest of this
              trip has none listed.
            </p>
          )}
          <section className="grid grid-cols-2 gap-x-4 gap-y-5 border-b border-border py-6 lg:grid-cols-5">
            {[
              [
                "Trip distance",
                `${Math.round(route.distanceKm)} km`,
                via ? `via ${via}` : "By road",
              ],
              ["Driving time", formatDuration(route.driveHours * 60), "At typical highway speeds"],
              [
                "Charging stops",
                plan.ok ? String(stops.length) : "—",
                !plan.ok
                  ? "No complete plan yet"
                  : stops.length
                    ? `${formatDuration(plan.chargeMinutes)} plugged in`
                    : "No charge needed",
              ],
              [
                "Battery on arrival",
                plan.ok ? `${Math.round(plan.arrivePct)}%` : "—",
                `Starting at ${Math.round(applied.battery)}%, about ${Math.round((applied.range * applied.battery) / 100)} km`,
              ],
              [
                "Est. charging cost",
                !plan.ok ? "—" : stops.length ? cost(plan.chargedKwh) : "₹0",
                !plan.ok
                  ? "Needs a complete plan"
                  : stops.length
                    ? `About ${Math.round(plan.chargedKwh)} kWh at ₹19–24 / kWh`
                    : "Covered by your battery",
              ],
            ].map(([label, value, note]) => (
              <div key={label}>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-2 text-xl font-semibold">{value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
              </div>
            ))}
          </section>

          {climb && Math.abs(climb.deltaM) > 50 && (
            <div className="my-3 flex items-center gap-2.5 rounded-md border border-border bg-card p-3.5 text-xs shadow-xs">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-moss">
                <Mountain className="size-4" />
              </span>
              <div>
                <p className="font-medium">
                  {climb.fromM} m to {climb.toM} m above sea level
                </p>
                <p
                  className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium ${climb.deltaM > 0 ? "text-amber-500" : "text-green-500"}`}
                >
                  {climb.deltaM > 0 ? (
                    <>
                      <TrendingUp className="size-3" /> The climb uses about {climb.energyKwh} kWh
                      more, included in this plan
                    </>
                  ) : (
                    <>
                      <TrendingDown className="size-3" /> Going down returns about{" "}
                      {Math.abs(climb.energyKwh)} kWh, not counted in this plan
                    </>
                  )}
                </p>
              </div>
            </div>
          )}

          {!plan.ok ? (
            <p role="status" className="my-5 border-l-2 border-warn bg-muted p-4 text-sm">
              {plan.reason === "low-battery"
                ? `Your battery is already at your ${applied.reserve}% reserve. Charge before you set off, then plan again.`
                : `We know of no charger your car can use between about km ${plan.fromKm} and km ${plan.toKm}. Try a fuller battery, a lower arrival reserve or fewer filters. There may be chargers we do not list.`}
            </p>
          ) : (
            <section className="border-b border-border py-6" aria-label="Your plan">
              <h2 className="text-xl font-semibold">Your plan</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatDuration(route.driveHours * 60 + plan.chargeMinutes)} in total, driving and
                charging. Times are estimates, and a charger may be busy when you arrive.
              </p>
              <ol className="mt-5 space-y-2">
                <li className="flex items-center gap-3 text-sm">
                  <MapPin className="ml-1.5 size-4 shrink-0 text-moss" />
                  <span className="font-medium">{trip.from}</span>
                  <span className="text-xs text-muted-foreground">
                    Leave with {Math.round(applied.battery)}%
                  </span>
                </li>
                {stops.map((s, i) => (
                  <li
                    key={s.station.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-border bg-card p-3 text-sm"
                  >
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent font-mono text-xs text-moss">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 basis-48">
                      <Link
                        to="/station/$id"
                        params={{ id: s.station.id }}
                        className="font-medium hover:text-moss"
                      >
                        {s.station.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        km {s.station.km} · {s.station.town} · {powerLabel(s.station)}
                        {s.station.detourKm >= 1 && ` · ${s.station.detourKm} km off route`}
                      </p>
                      <p className="mt-1 text-xs">
                        {s.station.amenities.length
                          ? `Nearby: ${s.station.amenities
                              .slice(0, 4)
                              .map((a) => a.name)
                              .join(", ")}`
                          : "Food and facilities: not known"}
                      </p>
                      <StaffStatus live={live.get(s.station.id)} />
                    </div>
                    <p className="text-xs">
                      <span className="font-mono">
                        {Math.round(s.arrivePct)}% → {Math.round(s.departPct)}%
                      </span>
                      <span className="ml-2 text-muted-foreground">
                        {formatDuration(s.chargeMinutes)} at up to {s.chargeKw} kW
                      </span>
                    </p>
                    <Button variant="ghost" size="sm" onClick={() => showOnMap(s.station.id)}>
                      On map
                    </Button>
                  </li>
                ))}
                <li className="flex items-center gap-3 text-sm">
                  <Flag className="ml-1.5 size-4 shrink-0 text-moss" />
                  <span className="font-medium">{trip.to}</span>
                  <span className="text-xs text-muted-foreground">
                    Arrive with {Math.round(plan.arrivePct)}%
                  </span>
                </li>
              </ol>
              <SaveTrip
                trip={{
                  search: {
                    from: trip.from,
                    to: trip.to,
                    model: applied.model,
                    range: applied.range,
                    battery: Math.round(applied.battery * 10) / 10,
                    reserve: applied.reserve,
                  },
                  distance_km: Math.round(route.distanceKm),
                  station_ids: stopIds,
                }}
              />
            </section>
          )}
          {avoided.length > 0 && (
            <p className="mt-4 text-xs text-muted-foreground">
              Skipped because staff or riders say they are not working:{" "}
              {avoided.map((s) => s.name).join(", ")}.
            </p>
          )}

          {/* Action Buttons: Start Navigation & Export to Google Maps */}
          {plan.ok && !isNavigating && (
            <div className="py-4 grid gap-3 sm:grid-cols-2">
              <Button variant="lime" className="w-full gap-2" onClick={handleStartNavigation}>
                <NavigationIcon className="size-4" />
                Start navigation here
              </Button>
              <Button
                asChild
                variant="outline"
                className="w-full gap-2 border-moss text-moss hover:bg-moss/10"
              >
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
                    `${places!.origin!.lat},${places!.origin!.lng}`,
                  )}&destination=${encodeURIComponent(
                    `${places!.dest!.lat},${places!.dest!.lng}`,
                  )}&waypoints=${encodeURIComponent(
                    stopStations.map((s) => `${s.lat},${s.lng}`).join("|"),
                  )}&travelmode=driving`}
                  onClick={() => stopIds.forEach((id) => void logInterest(id, "directions"))}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="size-4" />
                  Open in Google Maps
                </a>
              </Button>
            </div>
          )}

          {!warnFirst && chargeList}

          <section className="py-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">All stations along your route</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stations.length} listed within {MAX_OFF_ROUTE_KM} km of the road.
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
            {stations.length ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {stations.slice(0, showAll ? undefined : CARDS_AT_FIRST).map((s) => (
                  <StationCard
                    key={s.id}
                    station={s}
                    stop={stopIds.includes(s.id) ? stopIds.indexOf(s.id) + 1 : undefined}
                    selected={selected === s.id}
                    onRoute
                    onSelect={() => showOnMap(s.id)}
                  />
                ))}
                {stations.length > CARDS_AT_FIRST && !showAll && (
                  <Button
                    variant="outline"
                    className="md:col-span-2 lg:col-span-3"
                    onClick={() => setShowAll(true)}
                  >
                    Show all {stations.length} stations
                  </Button>
                )}
              </div>
            ) : (
              <div className="py-10 text-center">
                <h3 className="font-semibold">
                  {nearby.length
                    ? "No stations match these filters"
                    : "No listed stations along this road yet"}
                </h3>
                {nearby.length > 0 && (
                  <Button
                    variant="outline"
                    className="mt-4"
                    onClick={() => setFilters({ ...emptyFilters })}
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
