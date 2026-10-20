import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowUpDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CITIES } from "@/lib/discovery";
export function SearchForm({
  initialFrom = "Chennai",
  initialTo = "Madurai",
  compact = false,
}: {
  initialFrom?: string;
  initialTo?: string;
  compact?: boolean;
}) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const navigate = useNavigate();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        navigate({ to: "/planner", search: { from, to } });
      }}
      className={compact ? "space-y-3" : "grid items-end gap-3 md:grid-cols-[1fr_auto_1fr_auto]"}
    >
      <label className="block text-xs font-medium">
        From
        <input
          aria-label="Origin"
          list="route-cities"
          required
          className="field-input mt-2"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
      </label>
      <Button
        title="Swap origin and destination"
        aria-label="Swap origin and destination"
        variant="ghost"
        size="icon"
        type="button"
        onClick={() => {
          setFrom(to);
          setTo(from);
        }}
        className={compact ? "ml-auto flex h-7" : "hidden md:flex"}
      >
        <ArrowUpDown />
      </Button>
      <label className="block text-xs font-medium">
        To
        <input
          aria-label="Destination"
          list="route-cities"
          required
          className="field-input mt-2"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
      </label>
      <datalist id="route-cities">
        {CITIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <Button variant="lime" type="submit" className={compact ? "w-full" : "h-11"}>
        {compact ? "Update route" : "Plan a trip"}
        <ArrowRight />
      </Button>
      {!compact && (
        <Button
          title="Swap origin and destination"
          aria-label="Swap origin and destination"
          className="md:hidden"
          variant="outline"
          type="button"
          onClick={() => {
            setFrom(to);
            setTo(from);
          }}
        >
          <ArrowUpDown />
          Swap endpoints
        </Button>
      )}
    </form>
  );
}
