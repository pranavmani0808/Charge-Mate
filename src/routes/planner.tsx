import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RouteMap } from "@/components/RouteMap";
import { StationCard } from "@/components/StationCard";
import { StationFilters } from "@/components/StationFilters";
import { STATIONS, CORRIDOR, isDemoCorridor, maxKw, STATION_NUMBER } from "@/lib/demo-data";
import { emptyFilters, matchesStation, demoStops, CITIES, pageMeta } from "@/lib/discovery";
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
  const [model, setModel] = useState("Custom EV");
  const [range, setRange] = useState(300);
  const [battery, setBattery] = useState(80);
  const [reserve, setReserve] = useState(10);
  const [advanced, setAdvanced] = useState(false);
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [sort, setSort] = useState("route");
  const [selected, setSelected] = useState<string>();
  const [applied, setApplied] = useState({ range: 300, battery: 80, reserve: 10 });
  const valid = isDemoCorridor(trip.from, trip.to);
  const reversed = trip.from.trim().toLowerCase().startsWith("madurai");
  const stations = useMemo(
    () =>
      STATIONS.filter((s) => matchesStation(s, filters)).sort((a, b) =>
        sort === "power"
          ? maxKw(b) - maxKw(a)
          : sort === "detour"
            ? a.detourKm - b.detourKm
            : reversed
              ? b.km - a.km
              : a.km - b.km,
      ),
    [filters, sort, reversed],
  );
  const plan = demoStops(applied.range, applied.battery, applied.reserve, reversed, stations);
  const detail = stations.find((s) => s.id === selected);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTrip({ from, to });
    setApplied({ range, battery, reserve });
    setSelected(undefined);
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
                <span className="flex items-center gap-2">
                  <CarFront className="size-3.5 text-muted-foreground" />
                  Your EV
                </span>
                <select
                  aria-label="EV model"
                  className="field-input mt-2"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                >
                  <option>Custom EV</option>
                  <option>Tata Nexon EV</option>
                  <option>MG ZS EV</option>
                  <option>Hyundai Kona Electric</option>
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
                Range is your own estimate, not a manufacturer specification.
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
            <span className="text-xs text-muted-foreground">
              {valid ? CORRIDOR.via : "No sample corridor"}
            </span>
          </div>
          {valid ? (
            <>
              <div className="h-[360px] md:h-[520px] lg:h-[560px]">
                <RouteMap
                  stations={stations}
                  selectedId={selected}
                  onSelect={setSelected}
                  reversed={reversed}
                />
              </div>
              {detail && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-moss bg-card p-4">
                  <div>
                    <p className="text-xs text-moss">
                      Stop {STATION_NUMBER[detail.id]} · {detail.brand}
                    </p>
                    <p className="mt-1 text-sm font-semibold">{detail.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {maxKw(detail)} kW · {detail.sampleAvailable}/{detail.sampleTotal} sample
                      availability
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
      {valid && (
        <>
          <section className="grid gap-5 border-b border-border py-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Trip distance", `~${CORRIDOR.distanceKm} km`, "Illustrative corridor"],
              ["Driving time", CORRIDOR.driveTime, "Excludes charging · demo"],
              ["Suggested stops", String(plan.stops.length), "Illustrative, not travel advice"],
              [
                "Starting range",
                `${Math.round((applied.range * applied.battery) / 100)} km`,
                "From your battery & range input",
              ],
            ].map(([label, value, note]) => (
              <div key={label}>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-2 text-xl font-semibold">{value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{note}</p>
              </div>
            ))}
          </section>
          <section className="py-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold">Charging stops along your route</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {stations.length} sample stations · every price, detour and availability figure is
                  demo data.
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
            {plan.feasible && plan.stops.length > 0 && (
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
