import { useState, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUpDown, ArrowRight, LocateFixed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CITIES, nearestTown } from "@/lib/discovery";
import { useGeolocation } from "@/hooks/useGeolocation";

export function SearchForm() {
  const [from, setFrom] = useState("Chennai");
  const [to, setTo] = useState("Madurai");
  const [locating, setLocating] = useState(false);
  const navigate = useNavigate();
  const { position, error, request } = useGeolocation();

  // Fill in the nearest town once, only after the rider asked for it
  useEffect(() => {
    if (!locating) return;
    if (position) setFrom(nearestTown(position.coords.latitude, position.coords.longitude));
    if (position || error) setLocating(false);
  }, [locating, position, error]);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/planner", search: { from, to } });
      }}
    >
      <div className="grid items-end gap-3 md:grid-cols-[1fr_auto_1fr_auto]">
        <div>
          <div className="flex min-h-6 items-center justify-between text-xs font-medium">
            <label htmlFor="trip-from">From</label>
            <button
              type="button"
              onClick={() => {
                request();
                setLocating(true);
              }}
              className="-my-2 inline-flex items-center gap-1 py-2 pl-3 font-normal text-moss hover:underline"
            >
              <LocateFixed className="size-3.5" />
              {locating ? "Finding you" : "Use my location"}
            </button>
          </div>
          <input
            id="trip-from"
            aria-label="Origin"
            list="route-cities"
            required
            className="field-input mt-2"
            value={from}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <Button
          title="Swap start and destination"
          aria-label="Swap origin and destination"
          variant="ghost"
          size="icon"
          type="button"
          onClick={swap}
          className="hidden h-11 md:flex"
        >
          <ArrowUpDown />
        </Button>
        <div>
          <div className="flex min-h-6 items-center justify-between text-xs font-medium">
            <label htmlFor="trip-to">To</label>
            <button
              type="button"
              onClick={swap}
              className="-my-2 inline-flex items-center gap-1 py-2 pl-3 font-normal text-moss hover:underline md:hidden"
            >
              <ArrowUpDown className="size-3.5" />
              Swap
            </button>
          </div>
          <input
            id="trip-to"
            aria-label="Destination"
            list="route-cities"
            required
            className="field-input mt-2"
            value={to}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <datalist id="route-cities">
          {CITIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <Button variant="lime" type="submit" className="h-11">
          Plan a trip
          <ArrowRight />
        </Button>
      </div>
      {error && (
        <p role="status" className="mt-3 text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
