import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  List,
  Map as MapIcon,
  SlidersHorizontal,
  LocateFixed,
  Loader2,
  X,
} from "lucide-react";
import { OpenStreetMap } from "@/components/OpenStreetMap";
import { StationCard } from "@/components/StationCard";
import { StationFilters } from "@/components/StationFilters";
import { Button } from "@/components/ui/button";
import { BREAK_AMENITIES, maxKw, POWER_TIERS } from "@/lib/demo-data";
import {
  brandLabel,
  emptyFilters,
  matchesStation,
  pageMeta,
  type StationFilters as Filters,
} from "@/lib/discovery";
import { useGeolocation, haversineDistance } from "@/hooks/useGeolocation";
import { lookupTownGeo } from "@/lib/dynamic-routing";
import { useOcpiDirectory } from "@/lib/StationStatusProvider";

const TEXT_KEYS = [
  ["q", "query"],
  ["connector", "connector"],
  ["power", "power"],
  ["city", "city"],
  ["state", "state"],
  ["brand", "brand"],
  ["maxPrice", "maxPrice"],
  ["amenity", "amenity"],
] as const;
const SORTS = ["nearest", "city", "power", "operator"];

interface DirectorySearch {
  q?: string;
  connector?: string;
  power?: string;
  city?: string;
  state?: string;
  brand?: string;
  maxPrice?: string;
  amenity?: string;
  sort?: string;
  view?: "map";
  available?: true;
  open?: true;
  nearby?: true;
}

/** The address holds the filters, so Back, refresh and shared links keep them. */
const toSearch = (f: Filters, sort: string, map: boolean): DirectorySearch => {
  const out: DirectorySearch = {};
  for (const [param, key] of TEXT_KEYS) if (f[key]) out[param] = f[key];
  if (f.available) out.available = true;
  if (f.open) out.open = true;
  if (sort !== "city") out.sort = sort;
  if (map) out.view = "map";
  return out;
};
const toFilters = (s: DirectorySearch): Filters => {
  const out: Filters = { ...emptyFilters };
  for (const [param, key] of TEXT_KEYS) out[key] = s[param] ?? "";
  out.available = Boolean(s.available);
  out.open = Boolean(s.open);
  return out;
};

export const Route = createFileRoute("/stations")({
  validateSearch: (s: Record<string, unknown>): DirectorySearch => {
    const out: DirectorySearch = {};
    for (const [param] of TEXT_KEYS) {
      // A number typed in the address or search box arrives as a number
      const v = s[param];
      if ((typeof v === "string" || typeof v === "number") && v !== "") out[param] = String(v);
    }
    const sort = s["sort"];
    if (typeof sort === "string" && SORTS.includes(sort)) out.sort = sort;
    if (s["view"] === "map") out.view = "map";
    for (const flag of ["available", "open", "nearby"] as const) {
      if (s[flag] === true || s[flag] === "true") out[flag] = true;
    }
    return out;
  },
  head: () =>
    pageMeta(
      "Station directory",
      "Browse EV charging stations in Tamil Nadu with a verified location, by city, operator, connector and charger power.",
    ),
  component: Directory,
});
const PAGE_SIZE = 60; // cards drawn at once; the list has well over a thousand
function Directory() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { position, error: geoError, enabled, request, place, pickPlace } = useGeolocation();
  const { catalog: combinedCatalog, statusMap, providers, backendOnline } = useOcpiDirectory();
  const [filters, setFilterState] = useState(() => toFilters(search));
  const [sort, setSort] = useState(search.nearby ? "nearest" : (search.sort ?? "city"));
  const [map, setMap] = useState(search.view === "map");
  const [show, setShow] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState("");

  // Keep the address in step with the screen, and the screen in step with links and Back
  const written = useRef(JSON.stringify(toSearch(filters, sort, map)));
  const apply = (f: Filters, nextSort = sort, nextMap = map) => {
    setFilterState(f);
    setSort(nextSort);
    setMap(nextMap);
    setLimit(PAGE_SIZE);
    const next = toSearch(f, nextSort, nextMap);
    written.current = JSON.stringify(next);
    void navigate({ search: next, replace: true, resetScroll: false });
  };
  const setFilters = (f: Filters) => apply(f);
  const address = JSON.stringify(
    toSearch(toFilters(search), search.sort ?? "city", search.view === "map"),
  );
  useEffect(() => {
    if (search.nearby) {
      // From the "Nearby chargers" button, which is the rider asking for it
      apply(toFilters(search), "nearest");
      request();
    } else if (address !== written.current) {
      written.current = address;
      setFilterState(toFilters(search));
      setSort(search.sort ?? "city");
      setMap(search.view === "map");
      setLimit(PAGE_SIZE);
    }
    // Only a change of address matters here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, search.nearby]);

  // With a town searched or chosen, distances can be measured from there instead
  const town = filters.city.trim() || filters.query.trim();
  const townGeo = useMemo(() => (town.length > 2 ? lookupTownGeo(town) : null), [town]);

  const handleUseLocation = () => {
    request();
    apply(filters, "nearest");
  };

  const userCoords = useMemo(
    () =>
      place ??
      (position ? { lat: position.coords.latitude, lng: position.coords.longitude } : null),
    [place, position],
  );
  const locating = enabled && !position && !place && !geoError;
  const active: [string | undefined, Partial<Filters>][] = [
    [filters.city, { city: "" }],
    [filters.state, { state: "" }],
    [filters.brand && brandLabel(filters.brand), { brand: "" }],
    [filters.connector, { connector: "" }],
    [filters.power && POWER_TIERS.find((t) => t.id === filters.power)?.label, { power: "" }],
    [
      filters.amenity && BREAK_AMENITIES.find((a) => a.category === filters.amenity)?.label,
      { amenity: "" },
    ],
    [filters.maxPrice && `≤ ₹${filters.maxPrice} / kWh`, { maxPrice: "" }],
    [filters.available ? "Available chargers" : "", { available: false }],
    [filters.open ? "Open now" : "", { open: false }],
  ];
  const activeFilters = active.flatMap(([label, clear]) => (label ? [{ label, clear }] : []));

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
          if (!live?.availabilityVerified || (live.availableEvses ?? 0) <= 0) {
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
  // The map is redrawn only when different stations are shown, not when they are re-sorted
  const mapKey = map
    ? results
        .map((r) => r.station.id)
        .sort()
        .join()
    : "";
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mapStations = useMemo(() => (map ? results.map((r) => r.station) : []), [mapKey]);
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-semibold">Stations in {filters.state || "Tamil Nadu"}</h1>
        </div>
        <div className="md:text-right">
          <span className="text-xs text-muted-foreground">
            {combinedCatalog.length.toLocaleString("en-IN")} stations with a verified location
          </span>
          {backendOnline && providers.length > 0 && (
            <p className="mt-1 text-[11px] font-medium text-moss">
              Live data from {providers.length} network{providers.length === 1 ? "" : "s"}
              {providers.some((p) => p.simulated) ? " (Includes SIMULATED sandbox)" : ""}
            </p>
          )}
        </div>
      </div>
      <div className="flex gap-2 pt-6">
        <label className="relative block min-w-0 flex-1">
          <Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" />
          <input
            aria-label="Find a station"
            type="search"
            enterKeyHint="search"
            className="field-input pl-10"
            placeholder="Station, city or operator"
            value={filters.query}
            onChange={(e) => setFilters({ ...filters, query: e.target.value })}
          />
        </label>
        <Button
          variant="outline"
          className="h-11 lg:hidden"
          aria-expanded={show}
          aria-controls="station-filters"
          onClick={() => setShow(!show)}
        >
          <SlidersHorizontal />
          Filters{activeFilters.length > 0 && ` (${activeFilters.length})`}
        </Button>
      </div>
      <div className="grid gap-4 py-4 lg:grid-cols-[230px_1fr] lg:gap-7">
        <aside className={`lg:block lg:border-r lg:border-border lg:pr-6 ${show ? "" : "hidden"}`}>
          <div id="station-filters">
            <StationFilters value={filters} onChange={setFilters} />
            <Button variant="lime" className="mt-4 w-full lg:hidden" onClick={() => setShow(false)}>
              Show {results.length} {results.length === 1 ? "station" : "stations"}
            </Button>
          </div>
        </aside>
        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm" aria-live="polite">
                <span className="font-semibold">{results.length}</span>{" "}
                <span className="text-muted-foreground">
                  {results.length === 1 ? "station" : "stations"}
                </span>
              </p>
              <Button
                variant={sort === "nearest" && position && !place ? "secondary" : "outline"}
                size="sm"
                aria-pressed={sort === "nearest" && Boolean(position) && !place}
                onClick={handleUseLocation}
              >
                {locating ? <Loader2 className="animate-spin" /> : <LocateFixed />}
                {locating ? "Finding you" : "Nearest to me"}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Sort stations"
                className="h-8 rounded-sm border border-border bg-card px-2 text-xs pointer-coarse:h-10 pointer-coarse:text-base"
                value={sort}
                onChange={(e) => {
                  if (e.target.value === "nearest" && !userCoords) request();
                  apply(filters, e.target.value);
                }}
              >
                <option value="nearest">Nearest</option>
                <option value="city">City A to Z</option>
                <option value="power">Highest power</option>
                <option value="operator">Operator</option>
              </select>
              <div className="flex" role="group" aria-label="View">
                <Button
                  size="sm"
                  aria-pressed={!map}
                  variant={!map ? "secondary" : "ghost"}
                  onClick={() => apply(filters, sort, false)}
                >
                  <List /> List
                </Button>
                <Button
                  size="sm"
                  aria-pressed={map}
                  variant={map ? "secondary" : "ghost"}
                  onClick={() => apply(filters, sort, true)}
                >
                  <MapIcon /> Map
                </Button>
              </div>
            </div>
          </div>
          {activeFilters.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {activeFilters.map((f) => (
                <Button
                  key={f.label}
                  size="sm"
                  variant="secondary"
                  aria-label={`Remove filter ${f.label}`}
                  onClick={() => setFilters({ ...filters, ...f.clear })}
                >
                  {f.label} <X />
                </Button>
              ))}
            </div>
          )}
          {sort === "nearest" && (place || (townGeo && !position)) && (
            <p className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {place ? `Distances are from ${place.name}, not from where you are.` : null}
              {place ? (
                <Button size="sm" variant="outline" onClick={() => pickPlace(null)}>
                  Clear
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    pickPlace({ name: townGeo!.name, lat: townGeo!.lat, lng: townGeo!.lng })
                  }
                >
                  Measure from {townGeo!.name} instead
                </Button>
              )}
            </p>
          )}
          {geoError && sort === "nearest" && !place && (
            <p role="status" className="mb-4 border-l-2 border-warn bg-muted p-3 text-sm">
              {geoError} Or search for a town and measure from there.
            </p>
          )}
          {map && results.length > 0 ? (
            <>
              <div className="h-[65vh] min-h-[380px]">
                <OpenStreetMap
                  stations={mapStations}
                  selectedId={selected}
                  onSelect={setSelected}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Tap a dot to see the station.</p>
            </>
          ) : results.length ? (
            <div className="grid gap-4 md:grid-cols-2">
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
