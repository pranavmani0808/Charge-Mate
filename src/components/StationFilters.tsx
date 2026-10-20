import { Search, SlidersHorizontal } from "lucide-react";
import { BRANDS, CONNECTORS, POWER_TIERS } from "@/lib/demo-data";
import { emptyFilters, type StationFilters as Filters } from "@/lib/discovery";
import { Button } from "@/components/ui/button";
export function StationFilters({
  value,
  onChange,
  compact = false,
}: {
  value: Filters;
  onChange: (f: Filters) => void;
  compact?: boolean;
}) {
  const set = (key: keyof Filters, val: string | boolean) => onChange({ ...value, [key]: val });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="size-4" />
          Filters
        </h2>
        <Button variant="ghost" size="sm" onClick={() => onChange({ ...emptyFilters })}>
          Reset
        </Button>
      </div>
      {!compact && (
        <label className="relative block">
          <Search className="absolute left-3 top-3.5 size-4 text-muted-foreground" />
          <input
            aria-label="Search stations"
            className="field-input pl-9"
            placeholder="Station, city or operator"
            value={value.query}
            onChange={(e) => set("query", e.target.value)}
          />
        </label>
      )}
      <div className={compact ? "grid gap-3 sm:grid-cols-3" : "space-y-4"}>
        {[
          { key: "brand", label: "Operator", options: BRANDS },
          ...(!compact
            ? [{ key: "state", label: "State", options: ["Tamil Nadu", "Kerala", "Karnataka"] }]
            : []),
          { key: "connector", label: "Connector", options: CONNECTORS },
          { key: "power", label: "Charger power", options: POWER_TIERS.map((t) => t.id) },
        ].map(({ key, label, options }) => (
          <label key={key} className="block text-xs font-medium">
            {label}
            <select
              aria-label={label}
              className="field-input mt-1.5"
              value={String(value[key as keyof Filters])}
              onChange={(e) => set(key as keyof Filters, e.target.value)}
            >
              <option value="">All {label.toLowerCase()}s</option>
              {options.map((o) => (
                <option key={o} value={o}>
                  {key === "power" ? POWER_TIERS.find((t) => t.id === o)?.label : o}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-3 text-xs">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value.available}
            onChange={(e) => set("available", e.target.checked)}
            className="accent-moss"
          />
          Available (demo)
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value.open}
            onChange={(e) => set("open", e.target.checked)}
            className="accent-moss"
          />
          Open now (demo)
        </label>
      </div>
    </div>
  );
}
