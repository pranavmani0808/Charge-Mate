import { staffOffer, staffUpdate, type StaffState, type StationLive } from "@/lib/station-live";

const DOT: Record<StaffState, string> = {
  working: "bg-moss",
  busy: "bg-warn",
  down: "bg-destructive",
};

/** What the staff last said and when. Old news is greyed out and called old. */
export function StaffStatus({ live }: { live: StationLive | undefined }) {
  const update = staffUpdate(live);
  const offer = staffOffer(live);
  if (!update && !offer) return null;
  return (
    <div className="space-y-1 text-xs">
      {update && (
        <p className="flex items-start gap-2">
          <span
            className={`mt-1 size-2 shrink-0 rounded-full ${update.fresh ? DOT[update.state] : "bg-muted-foreground/50"}`}
          />
          <span className={update.fresh ? "" : "text-muted-foreground"}>
            <span className="font-medium">
              {update.fresh ? update.label : `Old update: ${update.label.toLowerCase()}`}
            </span>
            <span className="text-muted-foreground"> · station staff, {update.ago}</span>
            {update.note && update.fresh && (
              <span className="block break-words text-muted-foreground">“{update.note}”</span>
            )}
          </span>
        </p>
      )}
      {offer && <p className="text-muted-foreground">From the station: {offer}</p>}
    </div>
  );
}
