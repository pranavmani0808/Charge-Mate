import { staffUpdate, type StaffState, type StationLive } from "@/lib/station-live";

const DOT: Record<StaffState, string> = {
  working: "bg-moss",
  busy: "bg-warn",
  down: "bg-destructive",
};

/** One line with what the staff last said and when. Old news is greyed out and called old. */
export function StaffStatus({ live }: { live: StationLive | undefined }) {
  const update = staffUpdate(live);
  if (!update) return null;
  return (
    <p className="flex items-start gap-2 text-xs">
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
  );
}
