import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Search,
  MapPin,
  PlugZap,
  Route as RouteIcon,
  House,
  ArrowUpRight,
  LocateFixed,
} from "lucide-react";
import { SearchForm } from "@/components/SearchForm";
import { StationCard } from "@/components/StationCard";
import { Button } from "@/components/ui/button";
import { ALL_DIRECTORY_STATIONS, CONNECTORS, POWER_TIERS } from "@/lib/demo-data";
import { stationsAlongRoute } from "@/lib/route-stations";
import { HIGHWAY_LAT_LONS } from "@/components/OpenStreetMap";
import { citiesIn, CITY_RADIUS_KM, pageMeta, STATE_COUNTS } from "@/lib/discovery";
import plaza from "@/assets/charging-plaza.jpg";
export const Route = createFileRoute("/")({
  head: () =>
    pageMeta(
      "Find your next charge in Tamil Nadu",
      "EV charging stations in Tamil Nadu with a verified location, and a trip planner that finds your charging stops.",
    ),
  component: Explore,
});
const CITIES_AT_FIRST = 12;
function Explore() {
  const [city, setCity] = useState("");
  const [allCities, setAllCities] = useState(false);
  const navigate = useNavigate();
  const [state, setState] = useState("Tamil Nadu");
  // A search looks through every state; browsing shows the main cities of one.
  const query = city.trim().toLowerCase();
  const matching = query
    ? citiesIn("").filter((c) => c.name.toLowerCase().includes(query))
    : citiesIn(state).slice(0, 36);
  const cities = matching.slice(0, allCities ? undefined : CITIES_AT_FIRST);
  return (
    <main className="mx-auto w-full max-w-7xl px-5 pb-12 md:px-8">
      <section className="border-b border-border pb-8 pt-9 md:pt-12">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-moss">
          <MapPin className="size-3.5" />
          Tamil Nadu
        </div>
        <h1 className="text-3xl font-semibold leading-tight md:text-4xl">Find your next charge.</h1>
        <p className="mt-3 text-sm text-muted-foreground md:text-base">
          Every network. One place to find a stop that fits your journey.
        </p>
        <div className="mt-7 max-w-5xl">
          <SearchForm />
        </div>
      </section>
      <section className="grid gap-8 py-8 lg:grid-cols-[1fr_340px] lg:gap-12">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">Explore charging stations</h2>
            <div className="flex items-center gap-3">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="gap-1.5 text-moss hover:border-moss"
              >
                <Link to="/stations" search={{ nearby: true }}>
                  <LocateFixed className="size-3.5" />
                  Nearby chargers
                </Link>
              </Button>
              <span className="text-xs text-muted-foreground hidden sm:inline">
                {ALL_DIRECTORY_STATIONS.length.toLocaleString("en-IN")} stations with a verified
                location
              </span>
            </div>
          </div>
          <form
            role="search"
            className="mt-5 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              navigate({ to: "/stations", search: { q: city.trim() } });
            }}
          >
            <label className="relative block min-w-0 flex-1">
              <Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" />
              <input
                aria-label="Search city, station or operator"
                type="search"
                enterKeyHint="search"
                className="field-input pl-10"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City, station or operator"
              />
            </label>
            <Button type="submit" variant="outline" className="h-11">
              Search
            </Button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {CONNECTORS.slice(0, 3).map((c) => (
              <Button key={c} asChild variant="outline" size="sm">
                <Link to="/stations" search={{ connector: c }}>
                  <PlugZap />
                  {c}
                </Link>
              </Button>
            ))}
            {POWER_TIERS.map((t) => (
              <Button key={t.id} asChild variant="outline" size="sm">
                <Link to="/stations" search={{ power: t.id }}>
                  {t.label}
                </Link>
              </Button>
            ))}
          </div>
          <div className="mt-6 flex items-center justify-between border-b border-border pb-3">
            <span className="label-mono text-muted-foreground">Browse by city</span>
            {STATE_COUNTS.length > 1 && (
              <select
                aria-label="State"
                className="h-8 rounded-sm border border-border bg-card px-2 text-xs"
                value={state}
                onChange={(e) => {
                  setState(e.target.value);
                  setCity("");
                }}
              >
                {STATE_COUNTS.map(([name, count]) => (
                  <option key={name} value={name}>
                    {name} ({count})
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="mt-1 grid grid-cols-2 gap-x-5 md:grid-cols-3">
            {cities.map(({ name, count }) => {
              return (
                <Link
                  key={name}
                  to="/stations"
                  search={{ city: name }}
                  className="flex min-w-0 items-center justify-between gap-2 border-b border-border py-3 text-sm hover:text-moss"
                >
                  <span className="truncate">{name}</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                    {count}
                    <ArrowUpRight className="size-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
          {!cities.length && (
            <p className="py-5 text-sm text-muted-foreground">
              {query
                ? "No city with that name. Press Search to look through station names and operators."
                : "Stations here list no city yet."}
            </p>
          )}
          {matching.length > CITIES_AT_FIRST && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 w-full"
              aria-expanded={allCities}
              onClick={() => setAllCities(!allCities)}
            >
              {allCities
                ? "Show fewer cities"
                : `Show ${matching.length - CITIES_AT_FIRST} more cities`}
            </Button>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Counts are Open Charge Map, OpenStreetMap and BEE government listings within{" "}
            {CITY_RADIUS_KM} km of each city, not total station coverage.
          </p>
        </div>
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <figure>
            <img
              src={plaza}
              alt="Illustrative EV chargers at a Tamil Nadu-style roadside plaza"
              width={1536}
              height={1024}
              className="aspect-[1.65] w-full object-cover"
            />
            <figcaption className="border-b border-border px-4 py-2 text-[10px] text-muted-foreground">
              Illustrative image · not a listed station
            </figcaption>
          </figure>
          <div className="p-5">
            <span className="label-mono text-moss">Featured journey</span>
            <h2 className="mt-2 text-xl font-semibold">Chennai → Madurai</h2>
            <p className="mt-2 text-xs text-muted-foreground">
              NH 32 / NH 38 · ~462 km · 7 h 40 min
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Illustrative route figures</p>
            <Button asChild variant="ghost" className="mt-4 h-auto p-0">
              <Link to="/planner" search={{ from: "Chennai", to: "Madurai" }}>
                Explore this route <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
      </section>
      <section className="border-t border-border py-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Along the highway</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Open Charge Map, OpenStreetMap and BEE government listings within 5 km of the
              Chennai–Madurai road.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/stations">
              All stations <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {stationsAlongRoute(HIGHWAY_LAT_LONS, ALL_DIRECTORY_STATIONS)
            .filter((s) => !s.name.startsWith("Unnamed"))
            .slice(0, 3)
            .map((s) => (
              <StationCard key={s.id} station={s} />
            ))}
        </div>
      </section>
      <section className="grid gap-5 border-t border-border pt-7 md:grid-cols-2">
        <div className="flex gap-4">
          <RouteIcon className="mt-1 size-5 shrink-0 text-moss" />
          <div>
            <h3 className="text-sm font-semibold">Multiple brands, one journey</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Tata Power EZ, Statiq, ChargeZone, Zeon and Jio-bp pulse, together in this preview.
            </p>
          </div>
        </div>
        <Link to="/share" className="flex gap-4 hover:text-moss">
          <House className="mt-1 size-5 shrink-0 text-moss" />
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-sm font-semibold">Share a home charger</h3>
              <span className="label-mono rounded-sm bg-accent px-2 py-1 text-moss">
                Coming later
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Local charging, offered only with the owner’s consent.
            </p>
          </div>
          <ArrowUpRight className="ml-auto size-4 shrink-0" />
        </Link>
      </section>
    </main>
  );
}
