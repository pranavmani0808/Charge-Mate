import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ROUTE_POINTS,
  STATION_NUMBER,
  TOWNS,
  CORRIDOR_TOWN_DISTANCES,
  CBE_CORRIDOR_TOWN_DISTANCES,
  connectorLabel,
  powerLabel,
  type Station,
} from "@/lib/demo-data";
import { useStationStatus } from "@/lib/StationStatusProvider";
import { type AvailabilityStatus } from "@/lib/types";
import { Zap, PlugZap, MapPin, X, ArrowUpRight } from "lucide-react";

// Full South corridor polyline path (Chennai -> Madurai -> Kanniyakumari)
const fullSouthPath = ROUTE_POINTS.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

// Polyline points for Chennai to Coimbatore NH 48 · NH 44 · NH 544
const CBE_ROUTE_POINTS: [number, number][] = [
  [857, 94], [800, 105], [750, 115], [710, 125], [670, 135],
  [600, 155], [570, 165], [510, 185], [480, 210], [450, 235],
  [420, 255], [370, 280], [335, 295], [300, 310], [260, 320],
  [230, 330], [200, 340]
];
const CBE_ROUTE_POINT_KMS = [
  0, 42, 72, 110, 138, 185, 202, 250, 288, 315, 345, 382, 405, 435, 460, 485, 510
];
const fullCbePath = CBE_ROUTE_POINTS.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

const TOWN_COORDS: Record<string, [number, number]> = {
  chennai: [857, 94],
  chengalpattu: [804, 136],
  tindivanam: [742, 184],
  villupuram: [711, 214],
  perambalur: [599, 289],
  tiruchirappalli: [566, 336],
  trichy: [566, 336],
  melur: [497, 416],
  madurai: [457, 427],
  virudhunagar: [428, 465],
  kovilpatti: [411, 506],
  tirunelveli: [390, 555],
  nagercoil: [356, 607],
  kanniyakumari: [349, 621],
  kanyakumari: [349, 621],
  sriperumbudur: [800, 105],
  kanchipuram: [750, 115],
  ranipet: [710, 125],
  walajapet: [710, 125],
  vellore: [670, 135],
  ambur: [600, 155],
  vaniyambadi: [570, 165],
  krishnagiri: [510, 185],
  dharmapuri: [480, 210],
  salem: [420, 255],
  sankari: [370, 280],
  erode: [335, 295],
  perundurai: [300, 310],
  avinashi: [260, 320],
  coimbatore: [200, 340],
};

const SOUTH_TOWNS = [
  { name: "Chennai", x: 857, y: 94, major: true },
  { name: "Chengalpattu", x: 804, y: 136 },
  { name: "Tindivanam", x: 742, y: 184 },
  { name: "Villupuram", x: 711, y: 214 },
  { name: "Perambalur", x: 599, y: 289 },
  { name: "Tiruchirappalli", x: 566, y: 336, major: true },
  { name: "Melur", x: 497, y: 416 },
  { name: "Madurai", x: 457, y: 427, major: true },
  { name: "Virudhunagar", x: 428, y: 465 },
  { name: "Kovilpatti", x: 411, y: 506 },
  { name: "Tirunelveli", x: 390, y: 555, major: true },
  { name: "Kanniyakumari", x: 349, y: 621, major: true },
];

const CBE_TOWNS = [
  { name: "Chennai", x: 857, y: 94, major: true },
  { name: "Sriperumbudur", x: 800, y: 105 },
  { name: "Kanchipuram", x: 750, y: 115 },
  { name: "Vellore", x: 670, y: 135, major: true },
  { name: "Ambur", x: 600, y: 155 },
  { name: "Vaniyambadi", x: 570, y: 165 },
  { name: "Dharmapuri", x: 480, y: 210 },
  { name: "Salem", x: 420, y: 255, major: true },
  { name: "Sankari", x: 370, y: 280 },
  { name: "Erode", x: 335, y: 295, major: true },
  { name: "Avinashi", x: 260, y: 320 },
  { name: "Coimbatore", x: 200, y: 340, major: true },
];

// Map each South route polyline point to approximate km along the corridor (36 points)
const SOUTH_ROUTE_POINT_KMS = [
  0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340,
  360, 380, 400, 420, 440, 460, 480, 500, 520, 540, 560, 580, 600, 620, 640, 660, 680, 697
];

export function RouteMap({
  stations,
  selectedId,
  onSelect,
  reversed,
  origin,
  destination,
}: {
  stations: Station[];
  selectedId?: string | undefined;
  onSelect: (id: string) => void;
  reversed?: boolean;
  origin?: string;
  destination?: string;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const statusMap = useStationStatus();

  // In single-station views (e.g. station detail page), don't show popup
  const isSingleStation = stations.length <= 1;
  const activeStation = !isSingleStation ? stations.find((s) => s.id === (selectedId || hoveredId)) : null;
  const activeStatus = activeStation
    ? ((statusMap[activeStation.id]?.status ?? "available") as AvailabilityStatus)
    : "available";

  const statusDotColor: Record<AvailabilityStatus, string> = {
    available: "bg-moss",
    occupied: "bg-amber-500",
    offline: "bg-muted-foreground",
    unknown: "bg-destructive",
  };

  // Detect whether this is the Western/Coimbatore corridor or South/Madurai corridor
  const origLower = origin?.trim().toLowerCase() ?? "";
  const destLower = destination?.trim().toLowerCase() ?? "";

  const isCbeRoute =
    stations.some((s) => s.corridor === "chennai-coimbatore" || s.town === "Coimbatore" || s.town === "Salem" || s.town === "Vellore") ||
    origLower.includes("coimbatore") || destLower.includes("coimbatore") ||
    origLower.includes("salem") || destLower.includes("salem") ||
    origLower.includes("erode") || destLower.includes("erode") ||
    origLower.includes("vellore") || destLower.includes("vellore");

  const currentDistances = isCbeRoute ? CBE_CORRIDOR_TOWN_DISTANCES : CORRIDOR_TOWN_DISTANCES;
  const currentTownList = isCbeRoute ? CBE_TOWNS : SOUTH_TOWNS;
  const currentRoutePoints = isCbeRoute ? CBE_ROUTE_POINTS : ROUTE_POINTS;
  const currentRouteKms = isCbeRoute ? CBE_ROUTE_POINT_KMS : SOUTH_ROUTE_POINT_KMS;
  const fullBackgroundPath = isCbeRoute ? fullCbePath : fullSouthPath;

  const origKey = origLower
    ? Object.keys(currentDistances).find((k) => origLower === k || origLower.startsWith(k) || k.startsWith(origLower))
    : undefined;
  const destKey = destLower
    ? Object.keys(currentDistances).find((k) => destLower === k || destLower.startsWith(k) || k.startsWith(destLower))
    : undefined;

  const startCoord: [number, number] = (origKey && TOWN_COORDS[origKey]) ?? (reversed ? currentRoutePoints[currentRoutePoints.length - 1] : currentRoutePoints[0])!;
  const endCoord: [number, number] = (destKey && TOWN_COORDS[destKey]) ?? (reversed ? currentRoutePoints[0] : currentRoutePoints[currentRoutePoints.length - 1])!;

  const startKm = origKey && destKey ? Math.min(currentDistances[origKey], currentDistances[destKey]) : 0;
  const endKm = origKey && destKey ? Math.max(currentDistances[origKey], currentDistances[destKey]) : (isCbeRoute ? 510 : 462);

  // Filter polyline points corresponding strictly to the current segment from origin to destination
  const activePoints: [number, number][] = [startCoord];
  currentRoutePoints.forEach(([x, y], idx) => {
    const ptKm = currentRouteKms[idx] ?? 0;
    if (ptKm > startKm && ptKm < endKm) {
      activePoints.push([x, y]);
    }
  });
  activePoints.push(endCoord);

  // Ensure unique contiguous points
  const dedupedActivePoints: [number, number][] = [];
  activePoints.forEach((pt) => {
    const prev = dedupedActivePoints[dedupedActivePoints.length - 1];
    if (!prev || prev[0] !== pt[0] || prev[1] !== pt[1]) {
      dedupedActivePoints.push(pt);
    }
  });

  const activePath = dedupedActivePoints.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

  const corridorLabel = isCbeRoute ? "NH 48 · NH 44 · NH 544" : "NH 32 · NH 38 · NH 44";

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

        {/* Base Highway Corridor Path (Subtle outline for the active route network) */}
        <path
          d={fullBackgroundPath}
          fill="none"
          className="stroke-muted"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.4"
        />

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

        {/* Origin & Destination endpoints only */}
        {currentTownList
          .filter((t) => {
            const tKey = t.name.toLowerCase();
            const isOrigin = origKey && (tKey === origKey || origKey.startsWith(tKey));
            const isDest = destKey && (tKey === destKey || destKey.startsWith(tKey));
            return isOrigin || isDest;
          })
          .map((t) => {
            const tKey = t.name.toLowerCase();
            const isOrigin = origKey && (tKey === origKey || origKey.startsWith(tKey));

            return (
              <g key={t.name}>
                <circle
                  cx={t.x}
                  cy={t.y}
                  r={6}
                  className={isOrigin ? "fill-moss stroke-background" : "fill-foreground stroke-background"}
                  strokeWidth={2}
                />
                <text
                  x={t.x - 12}
                  y={t.y + 4}
                  textAnchor="end"
                  className="fill-foreground font-sans font-bold"
                  fontSize={14}
                >
                  {t.name}
                </text>
              </g>
            );
          })}

        {/* Start endpoint marker (Circle with ring) */}
        <g transform={`translate(${startCoord[0]}, ${startCoord[1]})`}>
          <circle r="11" className="fill-background stroke-foreground" strokeWidth="4" />
          <circle r="4" className="fill-foreground" />
        </g>

        {/* Destination endpoint marker (Square) */}
        <g transform={`translate(${endCoord[0]}, ${endCoord[1]})`}>
          <rect x="-8" y="-8" width="16" height="16" className="fill-foreground stroke-background" strokeWidth="2" />
        </g>

        {/* Station Markers */}
        {stations.map((s) => {
          const isSelected = s.id === selectedId;
          const isHovered = s.id === hoveredId;
          const num = STATION_NUMBER[s.id] ?? 1;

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
                cx={s.x}
                cy={s.y}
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
                x={s.x}
                y={s.y + 4}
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
        {origin && destination ? `${origin} → ${destination} · ${corridorLabel}` : `Tamil Nadu · ${corridorLabel}`}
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
                Stop {STATION_NUMBER[activeStation.id]} · {activeStation.brand}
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
                {activeStation.km} km ({activeStation.detourKm} km detour)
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
          Sample station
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
