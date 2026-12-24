import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  connectorLabel,
  powerLabel,
  type Station,
} from "@/lib/demo-data";
import { useStationStatus } from "@/lib/StationStatusProvider";
import { type AvailabilityStatus } from "@/lib/types";
import { Zap, PlugZap, MapPin, X, ArrowUpRight } from "lucide-react";

type LatLng = [number, number];

// The outline below is a straight lat/lng projection of Tamil Nadu, so real points fit on it.
const project = ([lat, lng]: LatLng): [number, number] => [
  349 + (lng - 77.5385) * 185.9,
  621 - (lat - 8.0883) * 105.5,
];

/** Whether a whole trip fits on the Tamil Nadu schematic. */
export const fitsSchematic = (line: LatLng[]) =>
  line.every((p) => {
    const [x, y] = project(p);
    return x >= 0 && x <= 1000 && y >= 0 && y <= 640;
  });

export function RouteMap({
  stations,
  selectedId,
  onSelect,
  origin,
  destination,
  line,
}: {
  stations: Station[];
  selectedId?: string | undefined;
  onSelect: (id: string) => void;
  origin?: string;
  destination?: string;
  /** The trip's road, [lat, lng] from start to end */
  line?: LatLng[];
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const statusMap = useStationStatus();

  // In single-station views (e.g. station detail page), don't show popup
  const isSingleStation = stations.length <= 1;
  const activeStation = !isSingleStation ? stations.find((s) => s.id === (selectedId || hoveredId)) : null;
  const activeStatus = activeStation
    ? ((statusMap[activeStation.id]?.status ?? "unknown") as AvailabilityStatus)
    : "unknown";

  const statusDotColor: Record<AvailabilityStatus, string> = {
    available: "bg-moss",
    occupied: "bg-amber-500",
    offline: "bg-destructive",
    unknown: "bg-muted-foreground",
  };

  const path = (line ?? []).map(project);
  const activePath = path.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const ends = path.length > 1 ? { start: path[0]!, end: path.at(-1)! } : null;

  return (
    <div className="relative h-full w-full overflow-hidden border border-border bg-map-land">
      <svg viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" className="stroke-map-road" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="1000" height="640" fill="url(#grid)" />

        {/* Realistic Tamil Nadu Landmass Outline */}
        <path
          d="M867 55 L859 94 L842 143 L807 181 L775 216 L764 235 L762 261 L779 298 L777 338 L781 387 L686 385 L649 414 L612 445 L593 488 L679 495 L547 509 L465 546 L457 577 L426 593 L379 611 L349 622 L267 600 L277 556 L277 503 L286 461 L277 414 L323 393 L240 366 L193 319 L147 266 L230 250 L267 235 L379 198 L401 129 L491 124 L649 108 L733 76 L826 55 L867 55 Z"
          fill="none"
          className="stroke-muted-foreground/30"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Realistic Bay of Bengal & Indian Ocean Coastline Fill */}
        <path
          d="M867 0 L1000 0 L1000 640 L349 640 L349 622 L379 611 L426 593 L457 577 L465 546 L547 509 L679 495 L593 488 L612 445 L649 414 L686 385 L781 387 L777 338 L779 298 L762 261 L764 235 L775 216 L807 181 L842 143 L859 94 L867 55 Z"
          className="fill-map-water"
        />
        <text
          x="900"
          y="320"
          className="fill-muted-foreground font-mono"
          fontSize="11"
          letterSpacing="1"
          opacity="0.7"
        >
          BAY OF BENGAL
        </text>
        <text
          x="420"
          y="632"
          className="fill-muted-foreground font-mono"
          fontSize="10"
          letterSpacing="1"
          opacity="0.6"
        >
          INDIAN OCEAN
        </text>

        {/* Realistic Kaveri River */}
        <path
          d="M258 203 L392 196 L398 229 L383 261 L416 277 L468 314 L543 324 L563 328 L647 335 L770 340"
          fill="none"
          className="stroke-map-water"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="395"
          y="254"
          className="fill-muted-foreground font-mono"
          fontSize="10"
          letterSpacing="2"
          opacity="0.6"
        >
          KAVERI RIVER
        </text>

        {/* Active Chosen Journey Route (Bold and Highlighted from Origin to Destination) */}
        <path
          d={activePath}
          fill="none"
          className="stroke-background"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={activePath}
          fill="none"
          className="stroke-foreground"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={activePath}
          fill="none"
          className="stroke-lime"
          strokeWidth="2.5"
          strokeDasharray="2 8"
          strokeLinecap="round"
        />

        {ends && (
          <>
            {/* Start: circle with ring. End: square. */}
            <g transform={`translate(${ends.start[0]}, ${ends.start[1]})`}>
              <circle r="11" className="fill-background stroke-foreground" strokeWidth="4" />
              <circle r="4" className="fill-foreground" />
              <text x="-18" y="4" textAnchor="end" className="fill-foreground font-sans font-bold" fontSize={14}>
                {origin}
              </text>
            </g>
            <g transform={`translate(${ends.end[0]}, ${ends.end[1]})`}>
              <rect x="-8" y="-8" width="16" height="16" className="fill-foreground stroke-background" strokeWidth="2" />
              <text x="-18" y="4" textAnchor="end" className="fill-foreground font-sans font-bold" fontSize={14}>
                {destination}
              </text>
            </g>
          </>
        )}

        {/* Station Markers */}
        {stations.map((s, i) => {
          const [x, y] = s.lat && s.lng ? project([s.lat, s.lng]) : [s.x, s.y];
          const isSelected = s.id === selectedId;
          const isHovered = s.id === hoveredId;
          const num = i + 1;

          return (
            <g
              key={s.id}
              onClick={() => onSelect(s.id)}
              onMouseEnter={() => setHoveredId(s.id)}
              onMouseLeave={() => setHoveredId(null)}
              className="cursor-pointer"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(s.id);
                }
              }}
              aria-label={s.name}
            >
              <circle
                cx={x}
                cy={y}
                r={isSelected ? 15 : isHovered ? 13 : 11}
                className={
                  isSelected
                    ? "fill-lime stroke-foreground"
                    : isHovered
                      ? "fill-lime stroke-foreground"
                      : "fill-moss stroke-background transition-colors hover:fill-foreground"
                }
                strokeWidth={isSelected ? 3 : 2.5}
              />
              <text
                x={x}
                y={y + 4}
                textAnchor="middle"
                fontSize={isSelected ? 13 : 11}
                fontWeight="600"
                className={`font-mono ${isSelected || isHovered ? "fill-foreground" : "fill-background"}`}
                pointerEvents="none"
              >
                {num}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Map corner labels */}
      <div className="label-mono absolute right-3 top-3 hidden border border-border bg-card/95 px-2 py-1 text-muted-foreground sm:block">
        {origin && destination ? `${origin} → ${destination}` : "Tamil Nadu"}
      </div>
      <div className="label-mono absolute left-3 top-3 border border-border bg-card/95 px-2 py-1 text-muted-foreground">
        Illustrative schematic · not to scale
      </div>

      {/* Compact Station Preview Card */}
      {activeStation && (
        <div className="absolute bottom-12 right-3 z-10 w-72 max-w-[calc(100%-24px)] rounded border border-border bg-card/95 p-3.5 text-card-foreground shadow-lg backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-moss">
                {activeStation.brand}
              </span>
              <h4 className="mt-0.5 truncate text-sm font-semibold">{activeStation.name}</h4>
            </div>
            {selectedId && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect("");
                }}
                className="text-muted-foreground hover:text-foreground"
                title="Close"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MapPin className="size-3 text-moss" />
                {activeStation.town}
              </span>
              <span className="font-mono text-[11px] text-foreground">
                {activeStation.km} km ({activeStation.detourKm} km off route)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Zap className="size-3 text-moss" />
                Max power:
              </span>
              <span className="font-semibold text-foreground">{powerLabel(activeStation)}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <PlugZap className="size-3 text-moss" />
                Connectors:
              </span>
              <span className="truncate max-w-[140px] text-foreground">
                {connectorLabel(activeStation)}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-1.5 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${statusDotColor[activeStatus]}`} />
                <span>{statusMap[activeStation.id]?.status ?? "Availability unknown"}</span>
              </div>
              <span className="font-medium text-foreground">{activeStation.priceLabel}</span>
            </div>
          </div>

          <div className="mt-3">
            <Link
              to="/station/$id"
              params={{ id: activeStation.id }}
              className="inline-flex w-full items-center justify-center gap-1 rounded-sm bg-lime px-2.5 py-1.5 text-xs font-semibold text-lime-foreground transition-colors hover:opacity-90"
            >
              Station details <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Map Legend */}
      <div className="absolute bottom-3 left-3 flex flex-wrap gap-x-3 gap-y-1 border border-border bg-card/95 px-3 py-1.5 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="grid size-4 place-items-center rounded-full bg-moss font-mono text-[9px] text-background">
            1
          </span>{" "}
          Charging stop
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-3 rounded-full border-2 border-foreground bg-lime" /> Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-foreground" /> Start ({origin ?? "Start"})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 bg-foreground" /> End ({destination ?? "End"})
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-4 bg-foreground" /> Active route
        </span>
      </div>
    </div>
  );
}
