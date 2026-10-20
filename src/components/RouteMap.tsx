import { ROUTE_POINTS, STATION_NUMBER, TOWNS, type Station } from "@/lib/demo-data";

const path = ROUTE_POINTS.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");

export function RouteMap({
  stations,
  selectedId,
  onSelect,
  reversed,
}: {
  stations: Station[];
  selectedId?: string | undefined;
  onSelect: (id: string) => void;
  reversed?: boolean;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden border border-border bg-map-land">
      <svg viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
        <defs>
          <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M40 0H0V40" fill="none" className="stroke-map-road" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="1000" height="640" fill="url(#grid)" />
        {/* Bay of Bengal */}
        <path
          d="M900 0 L1000 0 L1000 640 L620 640 C660 560 720 500 760 430 C800 360 820 300 850 230 C875 170 880 90 900 0Z"
          className="fill-map-water"
        />
        <text
          x="900"
          y="420"
          className="fill-muted-foreground font-mono"
          fontSize="11"
          letterSpacing="0"
          opacity="0.7"
        >
          BAY OF BENGAL
        </text>
        {/* Kaveri */}
        <path
          d="M120 330 C220 350 330 360 420 376 C520 394 600 420 700 440"
          fill="none"
          className="stroke-map-water"
          strokeWidth="5"
        />
        <text
          x="150"
          y="322"
          className="fill-muted-foreground font-mono"
          fontSize="10"
          letterSpacing="0"
          opacity="0.7"
        >
          KAVERI
        </text>
        {/* secondary roads */}
        <path
          d="M445 392 L180 300 M445 392 L560 520 M685 288 L560 180 M250 560 L120 600 M250 560 L330 630"
          className="stroke-map-road"
          strokeWidth="3"
          fill="none"
        />
        {/* route */}
        <path
          d={path}
          fill="none"
          className="stroke-background"
          strokeWidth="11"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={path}
          fill="none"
          className="stroke-foreground"
          strokeWidth="5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path
          d={path}
          fill="none"
          className="stroke-lime"
          strokeWidth="2"
          strokeDasharray="1 9"
          strokeLinecap="round"
        />
        {TOWNS.map((t) => (
          <g key={t.name}>
            <circle cx={t.x} cy={t.y} r={t.major ? 4 : 2.5} className="fill-muted-foreground" />
            <text
              x={t.x - 12}
              y={t.y + 4}
              textAnchor="end"
              className={t.major ? "fill-foreground font-sans" : "fill-muted-foreground font-sans"}
              fontSize={t.major ? 15 : 12}
              fontWeight={t.major ? 600 : 400}
            >
              {t.name}
            </text>
          </g>
        ))}
        {/* endpoints */}
        {[ROUTE_POINTS[0], ROUTE_POINTS[ROUTE_POINTS.length - 1]]
          .filter((point): point is [number, number] => point !== undefined)
          .map(([x, y], i) => {
            const isStart = reversed ? i === 1 : i === 0;
            return isStart ? (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="9"
                className="fill-background stroke-foreground"
                strokeWidth="4"
              />
            ) : (
              <rect
                key={i}
                x={x - 8}
                y={y - 8}
                width="16"
                height="16"
                className="fill-foreground"
              />
            );
          })}
        {stations.map((s) => {
          const sel = s.id === selectedId;
          return (
            <g
              key={s.id}
              onClick={() => onSelect(s.id)}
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
                r={sel ? 15 : 11}
                className={
                  sel
                    ? "fill-lime stroke-foreground"
                    : "fill-moss stroke-background transition-colors hover:fill-foreground"
                }
                strokeWidth={sel ? 3 : 2.5}
              />
              <text
                x={s.x}
                y={s.y + 4}
                textAnchor="middle"
                fontSize={sel ? 13 : 11}
                fontWeight="600"
                className={`font-mono ${sel ? "fill-foreground" : "fill-background"}`}
                pointerEvents="none"
              >
                {STATION_NUMBER[s.id]}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="label-mono absolute right-3 top-3 hidden border border-border bg-background/95 px-2 py-1 text-muted-foreground sm:block">
        Tamil Nadu · NH 32 / NH 38 corridor
      </div>
      <div className="label-mono absolute left-3 top-3 border border-border bg-background/95 px-2 py-1 text-muted-foreground">
        Illustrative demo map · not to scale
      </div>
      <div className="absolute bottom-3 left-3 flex flex-wrap gap-x-3 gap-y-1 border border-border bg-background/95 px-3 py-2 text-xs text-muted-foreground">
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
          <span className="size-2.5 rounded-full border-2 border-foreground" /> Start
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 bg-foreground" /> End
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-4 bg-foreground" /> Route
        </span>
      </div>
    </div>
  );
}
