import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Navigation, MapPin, Zap, Clock, Shield, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RouteMap } from "@/components/RouteMap";
import { STATIONS, maxKw } from "@/lib/demo-data";
import { pageMeta } from "@/lib/discovery";
export const Route = createFileRoute("/station/$id")({
  head: ({ params }) =>
    pageMeta(
      STATIONS.find((s) => s.id === params.id)?.name ?? "Station not found",
      "Illustrative station details, connectors, power, amenities and sample pricing in the ChargeMate design preview.",
    ),
  component: StationDetail,
});
function StationDetail() {
  const { id } = Route.useParams();
  const s = STATIONS.find((s) => s.id === id);
  const [directions, setDirections] = useState(false);
  if (!s)
    return (
      <main className="mx-auto max-w-7xl px-5 py-16">
        <h1 className="text-2xl font-semibold">Station not found</h1>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/stations" search={{ q: "", connector: "", power: "", state: "" }}>
            Back to stations
          </Link>
        </Button>
      </main>
    );
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-7 md:px-8">
      <Link
        to="/stations"
        search={{ q: "", connector: "", power: "", state: "Tamil Nadu" }}
        className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-moss"
      >
        <ArrowLeft className="size-3.5" />
        Station directory
      </Link>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-5 border-b border-border pb-7">
        <div>
          <p className="text-sm font-medium text-moss">{s.brand}</p>
          <h1 className="mt-2 text-3xl font-semibold">{s.name}</h1>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="size-4" />
            {s.town}, Tamil Nadu
          </p>
        </div>
        <span className="label-mono rounded-sm border border-border px-3 py-1.5 text-muted-foreground">
          Illustrative station · demo data
        </span>
      </div>
      <div className="grid gap-8 py-7 lg:grid-cols-[1.1fr_1fr]">
        <div className="min-w-0">
          <dl className="grid grid-cols-2 gap-y-5 border-b border-border pb-6 sm:grid-cols-4">
            {[
              [Zap, "Max power", `${maxKw(s)} kW`],
              [Shield, "Access", "Public (demo)"],
              [Clock, "Hours", s.hours],
              [MapPin, "State", "Tamil Nadu"],
            ].map(([Icon, label, val]) => {
              const I = Icon as typeof Zap;
              return (
                <div key={String(label)}>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <I className="size-3.5" />
                    {String(label)}
                  </dt>
                  <dd className="mt-2 text-sm font-semibold">{String(val)}</dd>
                </div>
              );
            })}
          </dl>
          <section className="py-6">
            <h2 className="text-lg font-semibold">Connectors & power</h2>
            <table className="mt-4 w-full text-left text-sm">
              <thead className="border-y border-border bg-muted text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 font-medium">Connector</th>
                  <th className="px-3 py-3 font-medium">Power</th>
                  <th className="px-3 py-3 font-medium">Ports</th>
                </tr>
              </thead>
              <tbody>
                {s.connectors.map((c) => (
                  <tr key={c.type} className="border-b border-border">
                    <td className="px-3 py-4 font-medium">{c.type}</td>
                    <td className="px-3 py-4 font-mono">{c.kw} kW</td>
                    <td className="px-3 py-4 font-mono">{c.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">
              Connector specifications and counts are sample data.
            </p>
          </section>
          <section className="border-t border-border py-6">
            <h2 className="text-lg font-semibold">Amenities</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {s.amenities.map((a) => (
                <li key={a} className="rounded-sm border border-border px-3 py-2 text-xs">
                  {a}
                </li>
              ))}
            </ul>
          </section>
          <section className="border-t border-border py-6">
            <h2 className="text-lg font-semibold">Pricing & availability</h2>
            <div className="mt-4 flex flex-wrap justify-between gap-4">
              <div>
                <p className="text-lg font-semibold">{s.priceLabel}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Illustrative price · not an operator quote
                </p>
              </div>
              <div>
                <p className="text-sm font-semibold text-moss">
                  {s.sampleAvailable} of {s.sampleTotal} ports
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Sample availability · not live</p>
              </div>
            </div>
          </section>
        </div>
        <aside>
          <div className="h-[340px] md:h-[400px]">
            <RouteMap stations={[s]} selectedId={s.id} onSelect={() => setDirections(true)} />
          </div>
          <div className="border-b border-border py-5">
            <h2 className="font-semibold">Getting there</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {s.town} · Chennai–Madurai corridor
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              +{s.detourKm} km route detour · illustrative
            </p>
            <Button
              className="mt-5 w-full"
              variant="lime"
              onClick={() => setDirections(!directions)}
            >
              <Navigation />
              {directions ? "Hide directions preview" : "Directions"}
            </Button>
            {directions && (
              <div role="status" className="mt-4 border-l-2 border-moss bg-accent p-4 text-sm">
                <p className="font-semibold">Directions preview</p>
                <p className="mt-2 text-xs leading-relaxed">
                  Sample stop near {s.town} on NH 32 / NH 38. This illustration has no verified
                  address or turn-by-turn directions.
                </p>
                <Button asChild variant="link" className="mt-3 h-auto p-0">
                  <Link to="/planner" search={{ from: "Chennai", to: "Madurai" }}>
                    View corridor <ArrowRight />
                  </Link>
                </Button>
              </div>
            )}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            This is an invented station entry for the design preview. Check actual location, access,
            pricing and charger status with the operator before travelling.
          </p>
        </aside>
      </div>
    </main>
  );
}
