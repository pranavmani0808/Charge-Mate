import { Search, SlidersHorizontal } from "lucide-react";
import { BREAK_AMENITIES, CONNECTORS, POWER_TIERS } from "@/lib/demo-data";
import { emptyFilters, citiesIn, OPERATORS, STATE_COUNTS, type StationFilters as Filters } from "@/lib/discovery";
import { useOcpiDirectory } from "@/lib/StationStatusProvider";
import { Button } from "@/components/ui/button";

const PRICE_TIERS = [
  { id: "18", label: "≤ ₹18 / kWh" },
  { id: "22", label: "≤ ₹22 / kWh" },
  { id: "25", label: "≤ ₹25 / kWh" },
] as const;

export function StationFilters({
  value,
  onChange,
  compact = false,
}: {
  value: Filters;
  onChange: (f: Filters) => void;
  compact?: boolean;
}) {
  const { providers } = useOcpiDirectory();
  const dynamicBrands = Array.from(
    new Set([...OPERATORS, ...providers.map((p) => p.providerName)]),
  );

  const set = (key: keyof Filters, val: string | boolean) => onChange({ ...value, [key]: val, ...(key === "state" ? { city: "" } : {}) });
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
      <div className={compact ? "grid gap-3 sm:grid-cols-4" : "space-y-4"}>
        {[
          { key: "brand", label: "Operator", options: dynamicBrands },
          ...(!compact
            ? [
                ...(STATE_COUNTS.length > 1
                  ? [{ key: "state", label: "State", options: STATE_COUNTS.map(([name]) => name) }]
                  : []),
                {
                  key: "city",
                  label: "City / Area",
                  // keep a city chosen by link selectable even when it is not a main city
                  options: Array.from(
                    new Set([...(value.city ? [value.city] : []), ...citiesIn(value.state).map((c) => c.name)]),
                  ),
                },
              ]
            : []),
          { key: "connector", label: "Connector", options: CONNECTORS },
          { key: "power", label: "Charger power", options: POWER_TIERS.map((t) => t.id) },
          { key: "amenity", label: "Food and rest", options: BREAK_AMENITIES.map((a) => a.category) },
          { key: "maxPrice", label: "Max price", options: PRICE_TIERS.map((t) => t.id) },
        ].map(({ key, label, options }) => (
          <label key={key} className="block text-xs font-medium">
            {label}
            <select
              aria-label={label}
              className="field-input mt-1.5"
              value={String(value[key as keyof Filters] ?? "")}
              onChange={(e) => set(key as keyof Filters, e.target.value)}
            >
              <option value="">
                {key === "city"
                  ? "All cities / areas"
                  : key === "maxPrice"
                    ? "Any price"
                    : key === "amenity"
                      ? "Any, or unknown"
                    : `All ${label.toLowerCase()}s`}
              </option>
              {options.map((o) => (
                <option key={o} value={o}>
                  {key === "power"
                    ? POWER_TIERS.find((t) => t.id === o)?.label
                    : key === "maxPrice"
                      ? PRICE_TIERS.find((t) => t.id === o)?.label
                      : key === "amenity"
                        ? `${BREAK_AMENITIES.find((a) => a.category === o)?.label} within 200 m`
                      : o}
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
          Available chargers
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={value.open}
            onChange={(e) => set("open", e.target.checked)}
            className="accent-moss"
          />
          Open now
        </label>
      </div>
    </div>
  );
}
