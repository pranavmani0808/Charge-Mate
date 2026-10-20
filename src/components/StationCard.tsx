import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, PlugZap, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { maxKw, type Station } from "@/lib/demo-data";
export function StationCard({
  station: s,
  stop,
  onSelect,
  selected = false,
  reversed = false,
}: {
  station: Station;
  stop?: number | undefined;
  onSelect?: () => void;
  selected?: boolean;
  reversed?: boolean;
}) {
  return (
    <article
      className={`flex min-w-0 flex-col rounded-md border bg-card p-5 transition-colors ${selected ? "border-moss ring-1 ring-moss" : "border-border hover:border-sage"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-moss">{s.brand}</span>
        <span className="label-mono text-muted-foreground">Demo entry</span>
      </div>
      <div className="mt-3 flex items-start gap-3">
        {stop !== undefined && (
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent font-mono text-xs text-moss">
            {stop}
          </span>
        )}
        <Link
          to="/station/$id"
          params={{ id: s.id }}
          className="text-base font-semibold leading-snug hover:text-moss"
        >
          {s.name}
        </Link>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <MapPin className="size-3.5" />
        {s.town}, Tamil Nadu · Public (demo)
      </p>
      <div className="my-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border py-3 text-sm">
        <span className="flex items-center gap-1 font-semibold">
          <Zap className="size-4 text-moss" />
          {maxKw(s)} kW
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <PlugZap className="size-4" />
          {s.connectors.map((c) => c.type).join(" / ")}
        </span>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-xs">
        <span className="text-moss">
          {s.sampleAvailable}/{s.sampleTotal} sample availability
        </span>
        <span className="text-muted-foreground">{s.priceLabel} · demo</span>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{s.amenities.slice(0, 3).join(" · ")}</p>
      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        {stop !== undefined ? (
          <span className="text-xs text-muted-foreground">
            km {reversed ? 462 - s.km : s.km} · +{s.detourKm} km detour · demo
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">{s.hours} · demo</span>
        )}
        {onSelect ? (
          <Button size="sm" variant="ghost" onClick={onSelect}>
            On map <ArrowUpRight />
          </Button>
        ) : (
          <Button asChild size="sm" variant="ghost">
            <Link to="/station/$id" params={{ id: s.id }}>
              Details <ArrowUpRight />
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}
