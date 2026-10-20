import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, X, MapPin, Navigation, SlidersHorizontal } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SearchForm } from "@/components/SearchForm";
import { RouteMap } from "@/components/RouteMap";
import { BRANDS, CONNECTORS, CORRIDOR, POWER_TIERS, STATIONS, isDemoCorridor, maxKw, STATION_NUMBER, type Connector, type Station } from "@/lib/demo-data";

type Search = { from: string; to: string };

export const Route = createFileRoute("/planner")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    from: typeof s["from"] === "string" ? s["from"] : "Chennai",
    to: typeof s["to"] === "string" ? s["to"] : "Madurai",
  }),
  head: () => ({
    meta: [
      { title: "Route planner — ChargeMate" },
      { name: "description", content: "Chargers along your route, with filters for connector, power and brand. Demo data preview." },
      { property: "og:title", content: "Route planner — ChargeMate" },
      { property: "og:description", content: "See EV chargers along Chennai → Madurai. Demo preview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RoutePage,
});

type Sort = "route" | "detour" | "power";

function toggle<T>(arr: T[], v: T) { return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; }

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={active} className={`border px-2.5 py-1 text-xs transition-colors ${active ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground hover:border-foreground"}`}>
      {children}
    </button>
  );
}

function RoutePage() {
  const { from, to } = Route.useSearch();
  const valid = isDemoCorridor(from, to);
  const reversed = from.trim().toLowerCase().startsWith("madurai");

  const [conn, setConn] = useState<Connector[]>([]);
  const [power, setPower] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [openNow, setOpenNow] = useState(false);
  const [avail, setAvail] = useState(false);
  const [sort, setSort] = useState<Sort>("route");
  const [selected, setSelected] = useState<string | undefined>();
  const [detail, setDetail] = useState<Station | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const results = useMemo(() => {
    let r = STATIONS.filter((s) =>
      (!conn.length || s.connectors.some((c) => conn.includes(c.type))) &&
      (!power.length || POWER_TIERS.some((t) => power.includes(t.id) && maxKw(s) >= t.min && maxKw(s) <= t.max)) &&
      (!brands.length || brands.includes(s.brand)) &&
      (!openNow || s.openNow) &&
      (!avail || s.sampleAvailable > 0));
    r = [...r].sort((a, b) =>
      sort === "detour" ? a.detourKm - b.detourKm : sort === "power" ? maxKw(b) - maxKw(a) : reversed ? b.km - a.km : a.km - b.km);
    return r;
  }, [conn, power, brands, openNow, avail, sort, reversed]);

  const activeCount = conn.length + power.length + brands.length + +openNow + +avail;
  const clear = () => { setConn([]); setPower([]); setBrands([]); setOpenNow(false); setAvail(false); };
  const select = (id: string) => { setSelected(id); setDetail(STATIONS.find((s) => s.id === id) ?? null); };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <div className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 md:px-6 lg:flex-row lg:items-center">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Search</Link>
          <div className="flex-1"><SearchForm key={from + to} initialFrom={from} initialTo={to} compact /></div>
        </div>
      </div>

      {!valid ? (
        <EmptyCorridor from={from} to={to} />
      ) : (
        <main className="mx-auto grid w-full max-w-7xl flex-1 gap-0 lg:grid-cols-[1fr_440px]">
          <section className="flex flex-col p-4 md:p-6 lg:pr-3">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{from} → {to}</h1>
                <p className="mt-1 text-sm text-muted-foreground">{CORRIDOR.via}</p>
              </div>
              <dl className="flex divide-x divide-border border border-border bg-card text-sm">
                {[["Distance", `~${CORRIDOR.distanceKm} km`], ["Drive time", CORRIDOR.driveTime], ["Stations", `${results.length}`]].map(([k, v]) => (
                  <div key={k} className="px-3 py-1.5"><dt className="label-mono text-muted-foreground">{k}</dt><dd className="font-mono font-medium">{v}</dd></div>
                ))}
              </dl>
            </div>
            <p className="label-mono mb-3 flex items-center gap-2 text-muted-foreground"><span className="size-1.5 bg-warn" /> Route figures &amp; stations are illustrative demo data · not live</p>
            <div className="h-[340px] md:h-[460px] lg:h-auto lg:flex-1 lg:min-h-[520px]">
              <RouteMap stations={results} selectedId={selected} onSelect={select} reversed={reversed} />
            </div>
            <ProgressStrip stations={results} selectedId={selected} onSelect={select} reversed={reversed} from={from} to={to} />
          </section>

          <aside className="flex flex-col border-t border-border lg:border-l lg:border-t-0">
            <div className="border-b border-border p-4">
              <div className="flex items-center justify-between">
                <button onClick={() => setShowFilters((v) => !v)} className="inline-flex items-center gap-2 text-sm font-medium lg:pointer-events-none">
                  <SlidersHorizontal className="size-4" /> Filters {activeCount > 0 && <span className="bg-lime px-1.5 font-mono text-xs text-lime-foreground">{activeCount}</span>}
                </button>
                {activeCount > 0 && <button onClick={clear} className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Clear all</button>}
              </div>
              <div className={`mt-4 space-y-4 ${showFilters ? "" : "hidden lg:block"}`}>
                <FilterRow label="Connector">{CONNECTORS.map((c) => <Chip key={c} active={conn.includes(c)} onClick={() => setConn(toggle(conn, c))}>{c}</Chip>)}</FilterRow>
                <FilterRow label="Power">{POWER_TIERS.map((t) => <Chip key={t.id} active={power.includes(t.id)} onClick={() => setPower(toggle(power, t.id))}>{t.label}</Chip>)}</FilterRow>
                <FilterRow label="Brand">{BRANDS.map((b) => <Chip key={b} active={brands.includes(b)} onClick={() => setBrands(toggle(brands, b))}>{b}</Chip>)}</FilterRow>
                <FilterRow label="Status">
                  <Chip active={openNow} onClick={() => setOpenNow(!openNow)}>Open now (demo)</Chip>
                  <Chip active={avail} onClick={() => setAvail(!avail)}>Available (demo)</Chip>
                </FilterRow>
              </div>
            </div>
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <span className="text-sm text-muted-foreground">{results.length} sample stations</span>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">Sort
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="border border-border bg-card px-2 py-1 text-xs text-foreground outline-none focus:border-foreground">
                  <option value="route">Along route</option>
                  <option value="detour">Shortest detour</option>
                  <option value="power">Highest power</option>
                </select>
              </label>
            </div>
            {results.length === 0 ? (
              <div className="p-8 text-center">
                <p className="font-medium">No stations match these filters</p>
                <p className="mt-1 text-sm text-muted-foreground">Try removing a brand or lowering the power tier.</p>
                <button onClick={clear} className="mt-4 border border-foreground px-4 py-2 text-sm hover:bg-foreground hover:text-background">Clear filters</button>
              </div>
            ) : (
              <ul className="lg:max-h-[calc(100vh-320px)] lg:overflow-y-auto">
                {results.map((s) => <StationRow key={s.id} s={s} active={s.id === selected} onClick={() => select(s.id)} />)}
              </ul>
            )}
          </aside>
        </main>
      )}

      {detail && <StationDrawer s={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function FilterRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="label-mono mb-1.5 text-muted-foreground">{label}</div><div className="flex flex-wrap gap-1.5">{children}</div></div>;
}

function Avail({ s }: { s: Station }) {
  const none = s.sampleAvailable === 0;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={`size-1.5 rounded-full ${none ? "bg-warn" : "bg-moss"}`} />
      {s.sampleAvailable}/{s.sampleTotal} <span className="text-muted-foreground">sample availability</span>
    </span>
  );
}

function StationRow({ s, active, onClick }: { s: Station; active: boolean; onClick: () => void }) {
  return (
    <li>
      <button onClick={onClick} className={`block w-full border-b border-border border-l-2 px-4 py-3.5 text-left outline-none transition-colors focus-visible:bg-card focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${active ? "border-l-lime bg-card" : "border-l-transparent hover:bg-card"}`}>
        <div className="flex items-start justify-between gap-3">
          <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold ${active ? "bg-lime text-foreground ring-2 ring-foreground" : "bg-moss text-background"}`}>{STATION_NUMBER[s.id]}</span>
          <div className="min-w-0 flex-1">
            <div className="label-mono text-moss">{s.brand}</div>
            <div className="mt-0.5 truncate font-medium">{s.name}</div>
            <div className="text-xs text-muted-foreground">{s.town} · km {s.km}</div>
          </div>
          <div className="shrink-0 text-right">
            <div className="font-mono text-lg font-medium leading-none">{maxKw(s)}<span className="text-xs text-muted-foreground"> kW</span></div>
            <div className="mt-1 text-xs text-muted-foreground">{[...new Set(s.connectors.map((c) => c.type))].join(" · ")}</div>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 pl-9 text-xs">
          <Avail s={s} />
          <span className="text-muted-foreground">+{s.detourKm} km detour*</span>
          <span className="text-muted-foreground">{s.priceLabel}*</span>
          <span className="label-mono ml-auto border border-border px-1.5 py-0.5 text-muted-foreground">Demo data</span>
        </div>
      </button>
    </li>
  );
}

function StationDrawer({ s, onClose }: { s: Station; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={s.name}>
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-foreground/30 animate-in fade-in" />
      <div className="relative flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-border bg-background animate-in slide-in-from-right duration-200">
        <button onClick={onClose} className="flex items-center gap-1.5 border-b border-border px-5 py-2.5 text-left text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Back to results</button>
        <div className="flex items-start justify-between border-b border-border p-5">
          <div>
            <span className="label-mono text-muted-foreground">Stop {STATION_NUMBER[s.id]} · </span>
            <span className="label-mono text-moss">{s.brand}</span>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">{s.name}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5" />{s.town} · km {s.km} from Chennai</p>
          </div>
          <button onClick={onClose} aria-label="Close details" className="grid size-8 place-items-center border border-border hover:border-foreground"><X className="size-4" /></button>
        </div>
        <div className="border-b border-warn/60 bg-muted px-5 py-2.5 text-xs">Sample entry for design preview — details and availability are not verified.</div>
        <div className="space-y-6 p-5">
          <section>
            <h3 className="label-mono mb-2 text-muted-foreground">Connectors</h3>
            <table className="w-full border border-border text-sm">
              <thead className="bg-muted text-left text-xs text-muted-foreground"><tr><th className="px-3 py-2 font-medium">Type</th><th className="px-3 py-2 font-medium">Power</th><th className="px-3 py-2 text-right font-medium">Count</th></tr></thead>
              <tbody>{s.connectors.map((c) => (
                <tr key={c.type} className="border-t border-border"><td className="px-3 py-2">{c.type}</td><td className="px-3 py-2 font-mono">{c.kw} kW</td><td className="px-3 py-2 text-right font-mono">{c.count}</td></tr>
              ))}</tbody>
            </table>
          </section>
          <dl className="grid grid-cols-2 gap-px border border-border bg-border text-sm">
            {[["Sample availability", `${s.sampleAvailable} of ${s.sampleTotal}`], ["Hours", s.hours], ["Indicative price", s.priceLabel], ["Route detour", `+${s.detourKm} km (est.)`]].map(([k, v]) => (
              <div key={k} className="bg-background p-3"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>
            ))}
          </dl>
          <section>
            <h3 className="label-mono mb-2 text-muted-foreground">Amenities</h3>
            <ul className="flex flex-wrap gap-1.5">{s.amenities.map((a) => <li key={a} className="border border-border px-2.5 py-1 text-sm">{a}</li>)}</ul>
          </section>
          <p className="text-xs text-muted-foreground">Freshness: Demo data · Prices and detours are placeholders.</p>
        </div>
        <div className="mt-auto flex gap-2 border-t border-border p-5">
          <button onClick={onClose} className="flex flex-1 items-center justify-center gap-2 bg-lime px-4 py-3 text-sm font-semibold text-lime-foreground hover:bg-primary hover:text-lime">
            <Navigation className="size-4" /> View route
          </button>
          <button onClick={onClose} className="border border-border px-4 py-3 text-sm hover:border-foreground">Back to results</button>
        </div>
      </div>
    </div>
  );
}

function EmptyCorridor({ from, to }: { from: string; to: string }) {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-16 text-center">
      <div className="mx-auto mb-6 h-px w-24 bg-foreground" />
      <p className="label-mono text-muted-foreground">No demo route</p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">We don't have sample data for {from || "—"} → {to || "—"} yet</h1>
      <p className="mt-3 text-muted-foreground">This preview covers the Chennai ↔ Madurai corridor only. Wider Tamil Nadu coverage will come with live data.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to="/planner" search={{ from: "Chennai", to: "Madurai" }} className="bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">Try Chennai → Madurai</Link>
        <Link to="/" className="border border-border px-4 py-2.5 text-sm hover:border-foreground">Back to search</Link>
      </div>
    </main>
  );
}

function ProgressStrip({ stations, selectedId, onSelect, reversed, from, to }: { stations: Station[]; selectedId: string | undefined; onSelect: (id: string) => void; reversed: boolean; from: string; to: string }) {
  const total = CORRIDOR.distanceKm;
  const pos = (km: number) => ((reversed ? total - km : km) / total) * 100;
  return (
    <div className="mt-4 border border-border bg-card px-4 pb-3 pt-3">
      <div className="mb-3 flex justify-between label-mono text-muted-foreground"><span>Route progress (demo)</span><span>km 0 – {total}</span></div>
      <div className="relative mx-2 h-7">
        <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-foreground" />
        <span className="absolute left-0 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground bg-background" />
        <span className="absolute right-0 top-1/2 size-3 translate-x-1/2 -translate-y-1/2 bg-foreground" />
        {stations.map((s) => {
          const sel = s.id === selectedId;
          return (
            <button key={s.id} onClick={() => onSelect(s.id)} aria-label={`Stop ${STATION_NUMBER[s.id]}: ${s.name}`} style={{ left: `${pos(s.km)}%` }}
              className={`absolute top-1/2 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full font-mono text-[10px] font-semibold outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring ${sel ? "z-10 bg-lime text-foreground ring-2 ring-foreground" : "border-2 border-card bg-moss text-background"}`}>
              {STATION_NUMBER[s.id]}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs font-medium"><span>{from}</span><span>{to}</span></div>
    </div>
  );
}
