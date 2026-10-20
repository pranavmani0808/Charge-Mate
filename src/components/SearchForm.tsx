import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUpDown, LocateFixed, ArrowRight } from "lucide-react";

export function SearchForm({ initialFrom = "Chennai", initialTo = "Madurai", compact = false }: { initialFrom?: string; initialTo?: string; compact?: boolean }) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [locMsg, setLocMsg] = useState<string | null>(null);
  const navigate = useNavigate();

  const useLocation = () => {
    if (!("geolocation" in navigator)) return setLocMsg("Location isn't available in this browser.");
    setLocMsg("Requesting location…");
    navigator.geolocation.getCurrentPosition(
      () => { setFrom("Current location (near Chennai)"); setLocMsg("Demo: treated as Chennai for this preview."); },
      () => setLocMsg("Location not shared — type a city instead."),
      { timeout: 8000 },
    );
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const f = from.startsWith("Current location") ? "Chennai" : from;
    navigate({ to: "/planner", search: { from: f, to } });
  };

  const field = "w-full bg-transparent py-3 text-[15px] font-medium outline-none placeholder:text-muted-foreground";

  return (
    <form onSubmit={submit} className={compact ? "" : "border border-foreground/80 bg-card"}>
      <div className={compact ? "flex flex-col gap-2 md:flex-row md:items-stretch" : ""}>
        <div className={`relative ${compact ? "flex flex-1 flex-col border border-border bg-card md:flex-row" : ""}`}>
          <label className={`flex items-center gap-3 px-4 ${compact ? "flex-1 md:border-r md:border-border" : "border-b border-border"}`}>
            <span className="size-2.5 shrink-0 rounded-full border-2 border-foreground" />
            <span className="label-mono w-10 shrink-0 text-muted-foreground">From</span>
            <input aria-label="Origin" value={from} onChange={(e) => setFrom(e.target.value)} className={field} placeholder="City or address" />
          </label>
          <label className={`flex items-center gap-3 px-4 ${compact ? "flex-1 border-t border-border md:border-t-0" : ""}`}>
            <span className="size-2.5 shrink-0 bg-foreground" />
            <span className="label-mono w-10 shrink-0 text-muted-foreground">To</span>
            <input aria-label="Destination" value={to} onChange={(e) => setTo(e.target.value)} className={field} placeholder="City or address" />
          </label>
          <button
            type="button"
            onClick={() => { setFrom(to); setTo(from); }}
            aria-label="Swap origin and destination"
            className={`absolute grid size-8 place-items-center border border-border bg-background text-foreground transition-colors hover:border-foreground ${compact ? "right-3 top-1/2 -translate-y-1/2 md:left-1/2 md:right-auto md:-translate-x-1/2" : "right-4 top-1/2 -translate-y-1/2"}`}
          >
            <ArrowUpDown className="size-3.5" />
          </button>
        </div>
        {compact && (
          <button type="submit" className="flex items-center justify-center gap-2 bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
            Update route <ArrowRight className="size-4" />
          </button>
        )}
      </div>
      {!compact && (
        <div className="flex flex-col gap-3 border-t border-border p-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <button type="button" onClick={useLocation} className="inline-flex items-center gap-2 px-1 text-sm text-muted-foreground transition-colors hover:text-foreground">
              <LocateFixed className="size-4" /> Use my location <span className="text-xs">(optional)</span>
            </button>
            {locMsg && <p className="mt-1 px-1 text-xs text-muted-foreground">{locMsg}</p>}
          </div>
          <button type="submit" className="group flex items-center justify-center gap-2 bg-lime px-5 py-3 text-sm font-semibold text-lime-foreground transition-colors hover:bg-primary hover:text-lime">
            Find chargers along route <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      )}
    </form>
  );
}
