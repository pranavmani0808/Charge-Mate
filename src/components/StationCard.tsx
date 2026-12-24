import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, PlugZap, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { connectorLabel, powerLabel, type Station } from "@/lib/demo-data";
import { useStationStatus } from "@/lib/StationStatusProvider";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { type AvailabilityStatus, type FreshnessLevel } from "@/lib/types";
import { formatOcpiTariffLabel } from "@/lib/ocpi-api";
import { useCheckinSummaries } from "@/lib/rider-checkins";

export function StationCard({
  station: s,
  stop,
  distanceKm,
  onSelect,
  selected = false,
  onRoute = false,
}: {
  station: Station;
  stop?: number | undefined;
  distanceKm?: number | undefined;
  onSelect?: () => void;
  selected?: boolean;
  /** Station carries its position along a planned trip */
  onRoute?: boolean;
}) {
  const statusMap = useStationStatus();
  const statusInfo = statusMap[s.id];
  const riders = useCheckinSummaries().get(s.id);
  const isVerified = Boolean(statusInfo?.availabilityVerified);
  const isSimulated = Boolean(statusInfo?.simulated);
  const status = (statusInfo?.status ?? "unknown") as AvailabilityStatus;
  const updatedAt = statusInfo?.updated_at;

  const freshness: FreshnessLevel = statusInfo?.freshness ?? (
    updatedAt
      ? Date.now() - parseISO(updatedAt).getTime() <= 5 * 60 * 1000
        ? "FRESH"
        : Date.now() - parseISO(updatedAt).getTime() <= 30 * 60 * 1000
          ? "DELAYED"
          : "STALE"
      : "UNKNOWN"
  );

  const statusColor: Record<AvailabilityStatus, string> = {
    available: "bg-green-500",
    occupied: "bg-amber-500",
    offline: "bg-destructive",
    unknown: "bg-muted-foreground",
  };

  const freshnessBadgeStyle: Record<FreshnessLevel, string> = {
    FRESH: "bg-green-500/10 text-green-700 dark:text-green-400",
    DELAYED: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    STALE: "bg-destructive/10 text-destructive",
    UNKNOWN: "bg-muted text-muted-foreground",
  };

  const freshnessLabel: Record<FreshnessLevel, string> = {
    FRESH: "Fresh",
    DELAYED: "Delayed",
    STALE: "Stale",
    UNKNOWN: "Unknown",
  };

  const priceDisplay = statusInfo?.tariff
    ? formatOcpiTariffLabel(statusInfo.tariff)
    : s.priceLabel;

  return (
    <article
      className={`flex min-w-0 flex-col rounded-md border bg-card p-5 transition-colors ${selected ? "border-moss ring-1 ring-moss" : "border-border hover:border-sage"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-moss">{s.brand}</span>
        <div className="flex items-center gap-1.5">
          {isSimulated && (
            <span className="label-mono rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
              SIMULATED
            </span>
          )}
          {isVerified && !isSimulated && (
            <span className="label-mono rounded bg-moss/15 px-1.5 py-0.5 text-[10px] font-semibold text-moss">
              OCPI LIVE
            </span>
          )}
          {distanceKm !== undefined ? (
            <span className="label-mono font-medium text-primary bg-primary/10 rounded px-1.5 py-0.5 text-xs">
              {distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m away` : `${distanceKm.toFixed(1)} km away`}
            </span>
          ) : !isVerified ? (
            <span className="label-mono text-muted-foreground">Listed</span>
          ) : null}
        </div>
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
        <MapPin className="size-3.5 shrink-0" />
        <span className="truncate">{s.address ? s.address : [s.town, s.state].filter(Boolean).join(", ")}</span>
      </p>

      <div className="my-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-y border-border py-3 text-sm">
        <span className="flex items-center gap-1 font-semibold">
          <Zap className="size-4 text-moss" />
          {powerLabel(s)}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <PlugZap className="size-4" />
          {connectorLabel(s)}
        </span>
      </div>

      {/* Authoritative EVSE Status & Data Freshness */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block size-2.5 rounded-full ${statusColor[status]}`}
            aria-label={`Station ${status}`}
          />
          {isVerified && statusInfo?.totalEvses !== undefined ? (
            <span className="text-xs font-medium text-foreground">
              {statusInfo.availableEvses ?? 0} Free · {statusInfo.occupiedEvses ?? 0} Busy ·{" "}
              {statusInfo.unavailableEvses ?? 0} Offline
              {(statusInfo.unknownEvses ?? 0) > 0 ? ` · ${statusInfo.unknownEvses} Unknown` : ""}
            </span>
          ) : (
            <span className="text-xs font-medium text-muted-foreground">Availability unknown</span>
          )}
        </div>
        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${freshnessBadgeStyle[freshness]}`}>
          {freshnessLabel[freshness]}
        </span>
      </div>

      <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs">
        <span className="text-muted-foreground">
          {updatedAt
            ? `Updated ${formatDistanceToNowStrict(parseISO(updatedAt))} ago`
            : "Live status not reported"}
        </span>
        <span className="font-medium text-foreground">{priceDisplay}</span>
      </div>

      {riders && (
        <p
          className={`mt-3 text-xs font-medium ${riders.state === "problem" ? "text-destructive" : "text-moss"}`}
        >
          {riders.state === "problem"
            ? `${riders.reports} rider ${riders.reports === 1 ? "report" : "reports"} of trouble`
            : `Rider charged here ${formatDistanceToNowStrict(parseISO(riders.latest.timestamp))} ago`}
        </p>
      )}

      {s.amenities.length > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          {s.amenities
            .slice(0, 3)
            .map((a) => (typeof a === "string" ? a : a?.name || ""))
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        {onRoute ? (
          <span className="text-xs text-muted-foreground">
            km {s.km} · {s.detourKm} km from route
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">{s.hours}</span>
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
