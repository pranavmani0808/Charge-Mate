import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { powerLabel } from "@/lib/demo-data";
import { MIN_CHOICES, type Reachable } from "@/lib/trip-planner";

const SHOWN_AT_FIRST = 8;
/** Lists up to this long are shown whole. */
const SHORT_LIST = 12;

/** Shown when the range left does not cover the trip: where the rider can still charge. */
export function ChargeBefore({
  reachable,
  leftKm,
  toGoKm,
  destination,
  onMap,
}: {
  reachable: Reachable[];
  leftKm: number;
  toGoKm: number;
  destination: string;
  onMap: (id: string) => void;
}) {
  const [all, setAll] = useState(false);
  const safe = reachable.filter((r) => !r.tight);
  // Charging late saves stops, so the first view is the last safe ones before the range runs out
  const first =
    reachable.length <= SHORT_LIST
      ? reachable
      : safe.length
        ? safe.slice(-SHOWN_AT_FIRST)
        : reachable.slice(0, SHOWN_AT_FIRST);
  const shown = all ? reachable : first;
  const last = safe.at(-1);
  const left = Math.round(leftKm);
  const short = Math.round(toGoKm) > left;

  return (
    <section aria-label="Charge before" className="my-5 border-l-2 border-warn bg-muted p-4">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <TriangleAlert className="size-4 shrink-0 text-warn" />
        {last
          ? `Charge within the next ${Math.floor(last.driveKm)} km`
          : reachable.length
            ? "Charge now: every charger in range is a tight reach"
            : "No verified charger within your range"}
      </h2>
      <p className="mt-1 text-sm">
        {destination} is {Math.round(toGoKm)} km away and you have about {left} km left
        {short ? "" : ", which would use up your reserve"}.{" "}
        {reachable.length
          ? `You can reach ${reachable.length} verified ${reachable.length === 1 ? "station" : "stations"} that ${reachable.length === 1 ? "fits" : "fit"} your car.`
          : "Charge before you set off, or go to a charger you already know. There may be chargers we have not verified."}
      </p>
      {reachable.length > 0 && safe.length < MIN_CHOICES && (
        <p className="mt-1 text-sm">
          {safe.length ? `Only ${safe.length}` : "None"} of them{" "}
          {safe.length === 1 ? "leaves" : "leave"} your reserve untouched, so keep a second choice
          in mind.
        </p>
      )}
      {shown.length > 0 && (
        <>
          <p className="mt-3 text-xs text-muted-foreground">
            {all || shown.length === reachable.length
              ? "Nearest first"
              : `The last ${shown.length} before you reach your reserve, nearest first`}
          </p>
          <ol className="mt-2 space-y-2">
            {shown.map((r) => (
              <li
                key={r.station.id}
                data-testid="reachable"
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border bg-card p-3 text-sm"
              >
                <span className="w-16 shrink-0 font-mono text-xs text-moss">
                  {r.driveKm < 1 ? "< 1" : Math.round(r.driveKm)} km
                </span>
                <div className="min-w-0 flex-1 basis-48">
                  <Link
                    to="/station/$id"
                    params={{ id: r.station.id }}
                    className="font-medium hover:text-moss"
                  >
                    {r.station.name}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {r.station.town} · {powerLabel(r.station)}
                    {!r.onRoute && " · off your route, distance estimated"}
                    {r.station.amenities[0] && ` · ${r.station.amenities[0].name}`}
                  </p>
                </div>
                <span className={`text-xs ${r.tight ? "font-medium text-destructive" : ""}`}>
                  {r.tight ? "Tight: " : ""}about {Math.floor(r.spareKm)} km left on arrival
                </span>
                {r.onRoute && (
                  <Button variant="ghost" size="sm" onClick={() => onMap(r.station.id)}>
                    On map
                  </Button>
                )}
              </li>
            ))}
          </ol>
          {reachable.length > first.length && (
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setAll(!all)}>
              {all ? "Show fewer" : `Show all ${reachable.length}, nearest first`}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
