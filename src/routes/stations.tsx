import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { Search, LayoutGrid, List, SlidersHorizontal, LocateFixed, Loader2 } from "lucide-react";
import { StationCard } from "@/components/StationCard";
import { StationFilters } from "@/components/StationFilters";
import { Button } from "@/components/ui/button";
import { ALL_DIRECTORY_STATIONS, maxKw } from "@/lib/demo-data";
import { emptyFilters, matchesStation, pageMeta } from "@/lib/discovery";
import { useGeolocation, haversineDistance } from "@/hooks/useGeolocation";
import { lookupTownGeo } from "@/lib/dynamic-routing";
import { useOcpiDirectory } from "@/lib/StationStatusProvider";
export const Route = createFileRoute("/stations")({
  validateSearch: (s: Record<string, unknown>) => ({
    q: typeof s["q"] === "string" ? s["q"] : "",
    connector: typeof s["connector"] === "string" ? s["connector"] : "",
    power: typeof s["power"] === "string" ? s["power"] : "",
    city: typeof s["city"] === "string" ? s["city"] : "",
    state: typeof s["state"] === "string" ? s["state"] : "",
    nearby: typeof s["nearby"] === "string" ? s["nearby"] === "true" : false,
  }),
  head: () =>
    pageMeta(
      "Station directory",
      "Browse sample EV charging stations across India by state, city, operator, connector and charger power.",
    ),
  component: Directory,
});
const PAGE_SIZE = 60; // cards drawn at once; the list has well over a thousand
function Directory() {
  const search = Route.useSearch();
  const { position, error: geoError, enabled, request: requestLocation, setSimulatedCity } = useGeolocation();
  const { ocpiStations, statusMap, providers, backendOnline } = useOcpiDirectory();
  const [filters, setFilters] = useState({
    ...emptyFilters,
    query: search.q,
    connector: search.connector,
    power: search.power,
    city: search.city,
    state: search.state,
  });
  const [sort, setSort] = useState(search.nearby ? "nearest" : "city");
  const [list, setList] = useState(false);
  const [show, setShow] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);

  // If nearby query param is set, trigger location request on mount
  useState(() => {
    if (search.nearby && !enabled) {
      requestLocation();
    }
  });

  const handleUseLocation = () => {
    // If user is searching/filtering by a specific city (e.g. Coimbatore),
    // and real browser GPS is blocked/denied, smartly anchor to that city so stations display "0.5 km away", "1.2 km away"
    const queryCity = filters.query?.trim() || filters.city?.trim();
    if (queryCity) {
      const matchedGeo = lookupTownGeo(queryCity);
      if (matchedGeo) {
        setSimulatedCity(matchedGeo.name, matchedGeo.lat, matchedGeo.lng);
        setSort("nearest");
        return;
      }
    }
    requestLocation();
    setSort("nearest");
  };

  const userCoords = position?.coords ? {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
  } : null;

  const combinedCatalog = useMemo(() => {
    const seenIds = new Set(ocpiStations.map((s) => s.id));
    return [...ocpiStations, ...ALL_DIRECTORY_STATIONS.filter((s) => !seenIds.has(s.id))];
  }, [ocpiStations]);

  // Calculate distance for all stations if user location is available
  const stationsWithDistance = useMemo(() => {
    return combinedCatalog.map((s) => {
      let distanceKm: number | undefined;
      if (userCoords && s.lat && s.lng) {
        distanceKm = haversineDistance(userCoords.lat, userCoords.lng, s.lat, s.lng);
      }
      return { station: s, distanceKm };
    });
  }, [userCoords, combinedCatalog]);

  const results = useMemo(() => {
    return stationsWithDistance
      .filter(({ station }) => {
        if (filters.available) {
          const live = statusMap[station.id];
          if (live?.availabilityVerified && (live.availableEvses ?? 0) <= 0) {
            return false;
          }
        }
        return matchesStation(station, filters);
      })
      .sort((a, b) => {
        if (sort === "nearest") {
          if (a.distanceKm !== undefined && b.distanceKm !== undefined) {
            return a.distanceKm - b.distanceKm;
          }
          if (a.distanceKm !== undefined) return -1;
          if (b.distanceKm !== undefined) return 1;
        }
        if (sort === "power") {
          return maxKw(b.station) - maxKw(a.station);
        }
        if (sort === "operator") {
          return a.station.brand.localeCompare(b.station.brand);
        }
        return a.station.town.localeCompare(b.station.town);
      });
  }, [stationsWithDistance, filters, sort, statusMap]);
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-7">
        <div>
          <p className="label-mono mb-2 text-moss">The charging directory</p>
          <h1 className="text-3xl font-semibold">Stations in {filters.state || "India"}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Compare networks, connectors and charging power in one place.
          </p>
        </div>
        <div className="text-right">
          <span className="text-xs text-muted-foreground">
            {combinedCatalog.length.toLocaleString("en-IN")} stations across India
          </span>
          {backendOnline && (
            <p className="mt-1 text-[11px] font-medium text-moss">
              OCPI Sync Connected · {providers.length} operator{providers.length === 1 ? "" : "s"}
              {providers.some((p) => p.simulated) ? " (Includes SIMULATED sandbox)" : ""}
            </p>
          )}
        </div>
      </div>
      <div className="grid gap-7 py-7 lg:grid-cols-[230px_1fr]">
        <aside className="lg:border-r lg:border-border lg:pr-6">
          <Button
            variant="outline"
            className="mb-4 w-full lg:hidden"
            onClick={() => setShow(!show)}
          >
            <SlidersHorizontal />
            Filters
          </Button>
          <div className={show ? "" : "hidden lg:block"}>
            <StationFilters value={filters} onChange={setFilters} />
          </div>
        </aside>
        <section className="min-w-0">
          <label className="relative block">
            <Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" />
            <input
              aria-label="Find a station"
              className="field-input pl-10"
              placeholder="Search station name, city or operator"
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm">
                <span className="font-semibold">{results.length}</span>{" "}
                <span className="text-muted-foreground">stations</span>
              </p>
              <Button
                variant={sort === "nearest" && userCoords ? "lime" : "outline"}
                size="sm"
                className="h-8 gap-1.5 text-xs ml-2"
                onClick={handleUseLocation}
              >
                {enabled && !userCoords && !geoError ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="size-3.5" />
                )}
                {userCoords ? "Near my location" : "Sort by nearest"}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Sort stations"
                className="h-8 rounded-sm border border-border bg-card px-2 text-xs"
                value={sort}
                onChange={(e) => {
                  if (e.target.value === "nearest" && !enabled) {
                    requestLocation();
                  }
                  setSort(e.target.value);
                }}
              >
                <option value="nearest">Sort: Nearest to me</option>
                <option value="city">Sort: City</option>
                <option value="power">Highest power</option>
                <option value="operator">Operator</option>
              </select>
              <Button
                title="Grid view"
                aria-label="Grid view"
                aria-pressed={!list}
                size="icon"
                variant={!list ? "secondary" : "ghost"}
                onClick={() => setList(false)}
              >
                <LayoutGrid />
              </Button>
              <Button
                title="List view"
                aria-label="List view"
                aria-pressed={list}
                size="icon"
                variant={list ? "secondary" : "ghost"}
                onClick={() => setList(true)}
              >
                <List />
              </Button>
            </div>
          </div>
          {geoError && (
            <div className="mb-4 rounded-md border border-amber-500/20 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-200">
              Could not get current location: {geoError}. Showing default listing.
            </div>
          )}
          {results.length ? (
            <div className={`grid gap-4 ${list ? "grid-cols-1" : "md:grid-cols-2"}`}>
              {results.slice(0, limit).map(({ station, distanceKm }) => (
                <StationCard station={station} distanceKm={distanceKm} key={station.id} />
              ))}
              {results.length > limit && (
                <Button
                  variant="outline"
                  className="col-span-full"
                  onClick={() => setLimit(limit + PAGE_SIZE)}
                >
                  Show more ({results.length - limit} left)
                </Button>
              )}
            </div>
          ) : (
            <div className="border-y border-border py-16 text-center">
              <h2 className="text-lg font-semibold">No stations found</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                No listed station matches these filters. Try a nearby city or fewer filters.
              </p>
              <Button
                variant="outline"
                className="mt-5"
                onClick={() => setFilters({ ...emptyFilters })}
              >
                Clear filters
              </Button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
