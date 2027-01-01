import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, Navigation, PlugZap, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { brandLabel, directionsUrl } from "@/lib/discovery";
import { connectorLabel, powerLabel, unknownAmenities, type Station } from "@/lib/demo-data";
import { useStationStatus } from "@/lib/StationStatusProvider";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { type AvailabilityStatus, type FreshnessLevel } from "@/lib/types";
import { formatOcpiTariffLabel } from "@/lib/ocpi-api";
import { useCheckinSummaries } from "@/lib/rider-checkins";
import { StaffStatus } from "@/components/StaffStatus";
import { logInterest, staffOffer, staffUpdate, useStationLive } from "@/lib/station-live";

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
  const staff = useStationLive().get(s.id);
  const staffNow = staffUpdate(staff);
  const isVerified = Boolean(statusInfo?.availabilityVerified);
  const isSimulated = Boolean(statusInfo?.simulated);
  const status = (statusInfo?.status ?? "unknown") as AvailabilityStatus;
  const updatedAt = statusInfo?.updated_at;

  const freshness: FreshnessLevel =
    statusInfo?.freshness ??
    (updatedAt
      ? Date.now() - parseISO(updatedAt).getTime() <= 5 * 60 * 1000
        ? "FRESH"
        : Date.now() - parseISO(updatedAt).getTime() <= 30 * 60 * 1000
          ? "DELAYED"
          : "STALE"
      : "UNKNOWN");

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

  const priceDisplay = statusInfo?.tariff ? formatOcpiTariffLabel(statusInfo.tariff) : s.priceLabel;

  const noPrice = /not listed|unavailable/i.test(priceDisplay);
  const noHours = s.hours === "Hours not listed";
  const known = [!noPrice && priceDisplay, !noHours && s.hours].filter(Boolean);
  const missing = [
    !(isVerified || updatedAt || staffNow?.fresh) && "live status",
    noPrice && "price",
    noHours && "hours",
    ...unknownAmenities(s).map((a) => a.toLowerCase()),
  ].filter(Boolean);

  return (
    <article
      className={`flex min-w-0 flex-col rounded-md border bg-card p-5 transition-colors ${selected ? "border-moss ring-1 ring-moss" : "border-border hover:border-sage"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-moss">{brandLabel(s.brand)}</span>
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
              {distanceKm < 1
                ? `${Math.round(distanceKm * 1000)} m away`
                : `${distanceKm.toFixed(1)} km away`}
            </span>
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
        <span className="truncate">
          {s.address ? s.address : [s.town, s.state].filter(Boolean).join(", ")}
        </span>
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

      {(staffNow || staffOffer(staff)) && (
        <div className="mb-2">
          <StaffStatus live={staff} />
        </div>
      )}

      {/* Live status only when a network reports it; the rest is named once as not known */}
      {(isVerified || updatedAt) && (
        <>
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
                  {(statusInfo.unknownEvses ?? 0) > 0
                    ? ` · ${statusInfo.unknownEvses} Unknown`
                    : ""}
                </span>
              ) : (
                <span className="text-xs font-medium text-muted-foreground">
                  Availability unknown
                </span>
              )}
            </div>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${freshnessBadgeStyle[freshness]}`}
            >
              {freshnessLabel[freshness]}
            </span>
          </div>
          {updatedAt && (
            <p className="mt-2 text-xs text-muted-foreground">
              Updated {formatDistanceToNowStrict(parseISO(updatedAt))} ago
            </p>
          )}
        </>
      )}
      {known.length > 0 && <p className="text-xs font-medium">{known.join(" · ")}</p>}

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
        <p className="mt-1 text-xs">
          Nearby:{" "}
          {s.amenities
            .slice(0, 3)
            .map((a) => a.name)
            .join(" · ")}
        </p>
      )}
      {missing.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">Not known: {missing.join(", ")}</p>
      )}

      <div className="mt-auto flex items-center justify-between gap-2 pt-4">
        {onRoute ? (
          <span className="text-xs text-muted-foreground">
            km {s.km} · {s.detourKm} km from route
          </span>
        ) : s.lat && s.lng ? (
          <Button asChild size="sm" variant="outline">
            <a
              href={directionsUrl(s)}
              onClick={() => void logInterest(s.id, "directions")}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Directions to ${s.name}`}
            >
              <Navigation /> Directions
            </a>
          </Button>
        ) : (
          <span />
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
