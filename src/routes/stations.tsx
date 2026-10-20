import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, LayoutGrid, List, SlidersHorizontal } from "lucide-react";
import { StationCard } from "@/components/StationCard";
import { StationFilters } from "@/components/StationFilters";
import { Button } from "@/components/ui/button";
import { STATIONS, maxKw } from "@/lib/demo-data";
import { emptyFilters, matchesStation, pageMeta } from "@/lib/discovery";
export const Route = createFileRoute("/stations")({
  validateSearch: (s: Record<string, unknown>) => ({
    q: typeof s["q"] === "string" ? s["q"] : "",
    connector: typeof s["connector"] === "string" ? s["connector"] : "",
    power: typeof s["power"] === "string" ? s["power"] : "",
    state: typeof s["state"] === "string" ? s["state"] : "",
  }),
  head: () =>
    pageMeta(
      "Station directory",
      "Browse sample EV charging stations in Tamil Nadu by city, operator, connector and charger power.",
    ),
  component: Directory,
});
function Directory() {
  const search = Route.useSearch();
  const [filters, setFilters] = useState({
    ...emptyFilters,
    query: search.q,
    connector: search.connector,
    power: search.power,
    state: search.state,
  });
  const [sort, setSort] = useState("city");
  const [list, setList] = useState(false);
  const [show, setShow] = useState(false);
  const results = STATIONS.filter((s) => matchesStation(s, filters)).sort((a, b) =>
    sort === "power"
      ? maxKw(b) - maxKw(a)
      : sort === "operator"
        ? a.brand.localeCompare(b.brand)
        : a.town.localeCompare(b.town),
  );
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-7">
        <div>
          <p className="label-mono mb-2 text-moss">The charging directory</p>
          <h1 className="text-3xl font-semibold">Stations in Tamil Nadu</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Compare networks, connectors and charging power in one place.
          </p>
        </div>
        <span className="text-xs text-muted-foreground">
          {STATIONS.length} illustrative entries · not verified or live
        </span>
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
            <p className="text-sm">
              <span className="font-semibold">{results.length}</span>{" "}
              <span className="text-muted-foreground">sample stations</span>
            </p>
            <div className="flex items-center gap-2">
              <select
                aria-label="Sort stations"
                className="h-8 rounded-sm border border-border bg-card px-2 text-xs"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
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
          {results.length ? (
            <div className={`grid gap-4 ${list ? "grid-cols-1" : "md:grid-cols-2"}`}>
              {results.map((s) => (
                <StationCard station={s} key={s.id} />
              ))}
            </div>
          ) : (
            <div className="border-y border-border py-16 text-center">
              <h2 className="text-lg font-semibold">No sample stations found</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                This preview has entries on the Chennai–Madurai corridor only.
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
