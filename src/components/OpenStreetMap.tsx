import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  STATION_NUMBER,
  connectorLabel,
  powerLabel,
  type Station,
} from "@/lib/demo-data";
import { brandLabel } from "@/lib/discovery";
import { useStationStatus } from "@/lib/StationStatusProvider";
import { type AvailabilityStatus } from "@/lib/types";
import { type VehiclePosition } from "@/hooks/useGeolocation";
import { LocateFixed } from "lucide-react";

// Real highway polyline [lat, lng] sampled from Chennai to Kanniyakumari via NH 32 · NH 38 · NH 44
export const HIGHWAY_LAT_LONS: [number, number][] = [
  [13.0827, 80.27068], [13.0813, 80.25485], [13.07395, 80.22756], [13.07628, 80.19989],
  [13.06499, 80.1725], [13.04413, 80.14974], [12.95555, 80.11919], [12.91373, 80.10177],
  [12.85984, 80.07219], [12.82122, 80.03772], [12.77479, 80.00949], [12.72973, 79.98294],
  [12.68198, 79.95852], [12.6474, 79.94059], [12.59258, 79.91927], [12.52763, 79.89831],
  [12.4784, 79.85968], [12.40935, 79.82184], [12.35169, 79.77915], [12.29894, 79.737],
  [12.24625, 79.66841], [12.2146, 79.64138], [12.15414, 79.6065], [12.09784, 79.56477],
  [12.0368, 79.54383], [11.99831, 79.5148], [11.95925, 79.48957], [11.91055, 79.46761],
  [11.8365, 79.42897], [11.7492, 79.37424], [11.68786, 79.31361], [11.6388, 79.21798],
  [11.56232, 79.14818], [11.50311, 79.0884], [11.41376, 79.00851], [11.32848, 78.93429],
  [11.24475, 78.89517], [11.15004, 78.8462], [11.07759, 78.82162], [10.9763, 78.77065],
  [10.91609, 78.73461], [10.87636, 78.70987], [10.80353, 78.71191], [10.76444, 78.66929],
  [10.72342, 78.62996], [10.67314, 78.60254], [10.63041, 78.56962], [10.60468, 78.5473],
  [10.58582, 78.53309], [10.55396, 78.50708], [10.49591, 78.47309], [10.4296, 78.43792],
  [10.38119, 78.3869], [10.3504, 78.3228], [10.31296, 78.28362], [10.26613, 78.25742],
  [10.20009, 78.22063], [10.15976, 78.19823], [10.1039, 78.17849], [10.05823, 78.16813],
  [10.03584, 78.15627], [10.01457, 78.15418], [9.99607, 78.14816], [9.98146, 78.14318],
  [9.96966, 78.13385], [9.96849, 78.11825], [9.96151, 78.10165], [9.94481, 78.09972],
  [9.90652, 78.09855], [9.88837, 78.07537], [9.88083, 78.04886], [9.85523, 78.01737],
  [9.81645, 77.98432], [9.76319, 77.97974], [9.70588, 77.97374], [9.65037, 77.96526],
  [9.60778, 77.95579], [9.55743, 77.94921], [9.49173, 77.94144], [9.42452, 77.91786],
  [9.35101, 77.91568], [9.29446, 77.91444], [9.24411, 77.89672], [9.1791, 77.85171],
  [9.1161, 77.81426], [9.01775, 77.7862], [8.94673, 77.76699], [8.86822, 77.77971],
  [8.7963, 77.73197], [8.7489, 77.7429], [8.68022, 77.76038], [8.63889, 77.70381],
  [8.5786, 77.68132], [8.50899, 77.65017], [8.44662, 77.64233], [8.3804, 77.60462],
  [8.31995, 77.58082], [8.26177, 77.56722], [8.21137, 77.57451], [8.15977, 77.57878],
  [8.12322, 77.5462], [8.0883, 77.53845]
];

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function OpenStreetMap({
  stations,
  suggestedStopIds,
  selectedId,
  onSelect,
  origin,
  destination,
  vehiclePosition,
  followVehicle = false,
  customPolyline,
}: {
  stations: Station[];
  suggestedStopIds?: string[];
  selectedId?: string;
  onSelect: (id: string) => void;
  reversed?: boolean;
  origin?: string;
  destination?: string;
  vehiclePosition?: VehiclePosition | undefined;
  followVehicle?: boolean;
  customPolyline?: [number, number][];
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const vehicleMarkerRef = useRef<any>(null);
  const accuracyCircleRef = useRef<any>(null);
  const statusMap = useStationStatus();
  /** Where the map was looking, so a redraw for the same trip does not jump back out */
  const viewRef = useRef<{ of: unknown; center: any; zoom: number } | null>(null);
  const clickedRef = useRef<string | null>(null);
  const shownSelectionRef = useRef(selectedId);
  const [isFollowing, setIsFollowing] = useState(followVehicle);
  const [showOnlyStops, setShowOnlyStops] = useState(true);

  useEffect(() => {
    setIsFollowing(followVehicle);
  }, [followVehicle]);

  const isSingleStation = stations.length <= 1;
  const activeStation = !isSingleStation ? stations.find((s) => s.id === selectedId) : null;
  const activeStatus = activeStation
    ? ((statusMap[activeStation.id]?.status ?? "unknown") as AvailabilityStatus)
    : "unknown";

  const statusDotColor: Record<AvailabilityStatus, string> = {
    available: "bg-moss",
    occupied: "bg-amber-500",
    offline: "bg-destructive",
    unknown: "bg-muted-foreground",
  };

  useEffect(() => {
    let isMounted = true;

    async function initMap() {
      if (!mapContainerRef.current) return;
      if (typeof window === "undefined") return;

      const L = await import("leaflet");

      if (!isMounted || !mapContainerRef.current) return;

      // Clean up previous map if exists
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      // Replaced below by the trip or station bounds
      const map = L.map(mapContainerRef.current, {
        center: [22, 79],
        zoom: 5,
        zoomControl: true,
        scrollWheelZoom: false, // the page keeps scrolling until the map is clicked
        preferCanvas: true,
      });
      map.on("focus", () => map.scrollWheelZoom.enable());
      map.on("blur", () => map.scrollWheelZoom.disable());

      mapInstanceRef.current = map;

      // OpenStreetMap Standard Tiles
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      const hasRoute = Boolean(customPolyline && customPolyline.length > 1);
      const routeLine = hasRoute
        ? L.polyline(customPolyline!, {
            color: "#2D6A4F",
            weight: 6,
            opacity: 0.85,
            lineCap: "round",
            lineJoin: "round",
          }).addTo(map)
        : null;

      if (hasRoute) {
        // Dashed center highlight line
        L.polyline(customPolyline!, {
          color: "#E2F163",
          weight: 2,
          dashArray: "4, 8",
          opacity: 0.9,
        }).addTo(map);
      }

      const endpointsToMark: { name: string; coords: [number, number]; isOrigin: boolean }[] =
        hasRoute
          ? [
              { name: origin ?? "Start", coords: customPolyline![0]!, isOrigin: true },
              { name: destination ?? "End", coords: customPolyline!.at(-1)!, isOrigin: false },
            ]
          : [];

      endpointsToMark.forEach(({ name, coords, isOrigin }) => {
        const endpointIcon = L.divIcon({
          className: "custom-osm-endpoint-marker",
          html: `
            <div style="display: flex; align-items: center; gap: 6px; pointer-events: none;">
              <span style="
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 14px;
                height: 14px;
                border-radius: 50%;
                background: ${isOrigin ? "#2D6A4F" : "#111827"};
                border: 2.5px solid #ffffff;
                box-shadow: 0 2px 5px rgba(0,0,0,0.45);
              "></span>
              <span style="
                font-size: 11px;
                font-weight: 700;
                background: rgba(255, 255, 255, 0.95);
                color: #111827;
                padding: 2px 6px;
                border-radius: 4px;
                border: 1px solid rgba(0,0,0,0.18);
                box-shadow: 0 1px 3px rgba(0,0,0,0.15);
                letter-spacing: 0.2px;
              ">
                ${escapeHtml(name)}
              </span>
            </div>
          `,
          iconSize: [90, 24],
          iconAnchor: [7, 12],
        });

        L.marker(coords, { icon: endpointIcon, interactive: false, zIndexOffset: 300 }).addTo(map);
      });

      // Filter displayed stations: if suggestedStopIds is provided and showOnlyStops is on, display only those stops
      const stationsToRender = (suggestedStopIds && suggestedStopIds.length > 0 && showOnlyStops)
        ? stations.filter((s) => suggestedStopIds.includes(s.id) || s.id === selectedId)
        : stations;

      // Markers for EV Charging Stations
      const boundsCoords: [number, number][] = [];

      stationsToRender.forEach((s) => {
        if (!s.lat || !s.lng) return;
        boundsCoords.push([s.lat, s.lng]);

        const isSelected = s.id === selectedId;
        const stopIndex = suggestedStopIds ? suggestedStopIds.indexOf(s.id) : -1;
        const isSuggestedStop = stopIndex !== -1;

        // Many stations at once are plain dots: quick to draw and no meaningless numbers
        if (!hasRoute && stationsToRender.length > 1) {
          L.circleMarker([s.lat, s.lng], {
            radius: isSelected ? 11 : 8,
            color: isSelected ? "#1b382b" : "#ffffff",
            weight: 2,
            fillColor: isSelected ? "#E2F163" : "#2D6A4F",
            fillOpacity: 1,
          })
            .addTo(map)
            .on("click", () => {
              clickedRef.current = s.id;
              onSelect(s.id);
            })
            .bindTooltip(`<strong>${escapeHtml(s.name)}</strong> (${powerLabel(s)})`, {
              direction: "top",
              offset: [0, -8],
            });
          return;
        }
        // If showing suggested stops, label as 1, 2, 3... or the global station number
        const displayLabel = isSuggestedStop ? String(stopIndex + 1) : (STATION_NUMBER[s.id] ?? 1);

        const iconHtml = `
          <div style="
            display: flex;
            align-items: center;
            justify-content: center;
            width: ${isSelected ? "34px" : "28px"};
            height: ${isSelected ? "34px" : "28px"};
            border-radius: 50%;
            background-color: ${isSelected ? "#E2F163" : isSuggestedStop ? "#16a34a" : "#2D6A4F"};
            color: ${isSelected ? "#1b382b" : "#ffffff"};
            font-weight: 700;
            font-size: ${isSelected ? "14px" : "12px"};
            font-family: monospace;
            border: 2.5px solid ${isSelected ? "#1b382b" : "#ffffff"};
            box-shadow: 0 2px 7px rgba(0,0,0,0.4);
            cursor: pointer;
            transition: transform 0.15s ease;
          ">
            ⚡${displayLabel}
          </div>
        `;

        const markerIcon = L.divIcon({
          className: "custom-osm-station-marker",
          html: iconHtml,
          iconSize: [isSelected ? 34 : 28, isSelected ? 34 : 28],
          iconAnchor: [isSelected ? 17 : 14, isSelected ? 17 : 14],
        });

        const marker = L.marker([s.lat, s.lng], { icon: markerIcon }).addTo(map);

        marker.on("click", () => {
          clickedRef.current = s.id;
          onSelect(s.id);
        });

        // Hover tooltip
        marker.bindTooltip(
          `<strong>${isSuggestedStop ? `Charging Stop ${stopIndex + 1}` : `Stop ${displayLabel}`}</strong>: ${escapeHtml(s.name)} (${powerLabel(s)})`,
          { direction: "top", offset: [0, -12] }
        );
      });

      // A trip shows the whole road; otherwise fit the stations
      const shows = customPolyline ?? stations;
      const last = viewRef.current;
      const chosen = stations.find((s) => s.id === selectedId);
      const isNewChoice = selectedId !== shownSelectionRef.current;
      shownSelectionRef.current = selectedId;
      if (last?.of === shows) {
        map.setView(last.center, last.zoom, { animate: false });
        // Picked from a list rather than on the map: go and show it
        if (isNewChoice && chosen?.lat && chosen.lng && clickedRef.current !== selectedId) {
          map.setView([chosen.lat, chosen.lng], Math.max(last.zoom, 12), { animate: false });
        }
      } else if (routeLine) {
        map.fitBounds(routeLine.getBounds(), { padding: [40, 40] });
      } else if (boundsCoords.length === 1) {
        map.setView(boundsCoords[0]!, 14);
      } else if (boundsCoords.length > 1) {
        map.fitBounds(L.latLngBounds(boundsCoords), { padding: [40, 40] });
      }

      clickedRef.current = null;
      const remember = () => {
        viewRef.current = { of: shows, center: map.getCenter(), zoom: map.getZoom() };
      };
      remember();
      map.on("moveend", remember);

      // Ensure leaflet tiles and dimensions compute properly
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      }, 100);
    }

    initMap();

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      // These lived on the map that was just removed
      vehicleMarkerRef.current = null;
      accuracyCircleRef.current = null;
    };
  }, [stations, suggestedStopIds, showOnlyStops, selectedId, origin, destination, customPolyline]);

  // Update vehicle position on map
  useEffect(() => {
    if (!vehiclePosition || !mapInstanceRef.current) return;

    const updateMarker = async () => {
      const L = await import("leaflet");
      const map = mapInstanceRef.current;
      if (!map) return;

      const { lat, lng, accuracy } = vehiclePosition;

      // Create or update car marker
      if (!vehicleMarkerRef.current) {
        const carIcon = L.divIcon({
          className: "custom-car-marker",
          html: `
            <div style="
              display: flex;
              align-items: center;
              justify-content: center;
              width: 36px;
              height: 36px;
              border-radius: 50%;
              background: linear-gradient(135deg, #E2F163 0%, #2D6A4F 100%);
              border: 3px solid white;
              box-shadow: 0 2px 8px rgba(0,0,0,0.4);
              font-size: 20px;
              line-height: 1;
            ">🚗</div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        vehicleMarkerRef.current = L.marker([lat, lng], { icon: carIcon }).addTo(map);

        // Add accuracy circle
        if (accuracy && accuracy > 0) {
          accuracyCircleRef.current = L.circle([lat, lng], {
            radius: accuracy,
            color: "#2D6A4F",
            fillColor: "#E2F163",
            fillOpacity: 0.2,
            weight: 1,
          }).addTo(map);
        }
      } else {
        vehicleMarkerRef.current.setLatLng([lat, lng]);
        if (accuracyCircleRef.current) {
          accuracyCircleRef.current.setRadius(accuracy || 50);
          accuracyCircleRef.current.setLatLng([lat, lng]);
        }
      }

      // Auto-center on vehicle when following
      if (isFollowing) {
        map.setView([lat, lng], map.getZoom(), { animate: true });
      }
    };

    updateMarker();
  }, [vehiclePosition, isFollowing]);

  // Handle follow mode toggle
  useEffect(() => {
    if (!vehiclePosition || !mapInstanceRef.current || !isFollowing) return;

    const centerOnVehicle = async () => {
      const L = await import("leaflet");
      const map = mapInstanceRef.current;
      if (!map) return;

      map.setView(
        [vehiclePosition.lat, vehiclePosition.lng],
        map.getZoom(),
        { animate: true }
      );
    };

    centerOnVehicle();
  }, [isFollowing]);

  const handleFollowToggle = () => {
    const newFollow = !isFollowing;
    setIsFollowing(newFollow);
    if (vehiclePosition && mapInstanceRef.current && newFollow) {
      mapInstanceRef.current.setView(
        [vehiclePosition.lat, vehiclePosition.lng],
        mapInstanceRef.current.getZoom(),
        { animate: true }
      );
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden border border-border bg-muted/20">
      {/* Leaflet OpenStreetMap Container */}
      <div ref={mapContainerRef} className="h-full w-full z-0" />

      {customPolyline && (
        <div className="label-mono absolute left-14 top-3 z-[400] hidden border border-border bg-card/95 px-2.5 py-1 text-xs text-muted-foreground shadow-sm backdrop-blur-sm sm:block">
          Route on real roads
        </div>
      )}

      {/* Toggle between planned stops only vs all stations along corridor */}
      {suggestedStopIds && suggestedStopIds.length > 0 && (
        <div className="absolute right-3 top-3 z-[400] flex items-center rounded-md border border-border bg-card/95 p-1 text-xs shadow-md backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setShowOnlyStops(true)}
            className={`rounded px-2 py-1 font-medium pointer-coarse:min-h-9 transition-colors ${
              showOnlyStops
                ? "bg-moss text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            ⚡ {suggestedStopIds.length} {suggestedStopIds.length === 1 ? "stop" : "stops"}
          </button>
          <button
            type="button"
            onClick={() => setShowOnlyStops(false)}
            className={`rounded px-2 py-1 font-medium pointer-coarse:min-h-9 transition-colors ${
              !showOnlyStops
                ? "bg-moss text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All stations ({stations.length})
          </button>
        </div>
      )}

      {/* Follow Me Button */}
      {vehiclePosition && (
        <button
          type="button"
          onClick={handleFollowToggle}
          className={`absolute bottom-3 left-3 z-[400] flex min-h-10 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur-sm transition-colors ${
            isFollowing
              ? "border-moss bg-moss text-white"
              : "border-border bg-card/95 text-muted-foreground hover:text-foreground"
          }`}
          title={isFollowing ? "Disable follow mode" : "Enable follow mode"}
        >
          <LocateFixed className="size-3" />
          {isFollowing ? "Following" : "Follow Me"}
        </button>
      )}

      {/* Station Details Preview Popup */}
      {activeStation && (
        <div className={`${customPolyline ? "hidden sm:block" : ""} absolute bottom-5 right-3 z-[500] w-80 max-w-[calc(100%-24px)] rounded-md border border-border bg-card/95 p-4 text-card-foreground shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2`}>
          <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-moss">
                {brandLabel(activeStation.brand)}
              </span>
              <h4 className="mt-0.5 truncate text-sm font-semibold">{activeStation.name}</h4>
            </div>
            <button
              type="button"
              onClick={() => onSelect("")}
              className="-mr-2 -mt-2 grid size-10 shrink-0 place-items-center text-sm font-bold text-muted-foreground hover:text-foreground"
              title="Close"
              aria-label="Close station"
            >
              ✕
            </button>
          </div>

          <div className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Town / City:</span>
              <span className="font-medium text-foreground">{activeStation.town}</span>
            </div>
            {customPolyline && (
              <div className="flex items-center justify-between">
                <span>From trip start:</span>
                <span className="font-mono text-foreground">
                  {activeStation.km} km ({activeStation.detourKm} km off route)
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span>Max Power:</span>
              <span className="font-semibold text-foreground">{powerLabel(activeStation)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Connectors:</span>
              <span className="truncate max-w-[150px] text-foreground">
                {connectorLabel(activeStation)}
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-1.5 text-[11px]">
              <div className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${statusDotColor[activeStatus]}`} />
                {statusMap[activeStation.id]?.availabilityVerified ? (
                  <span>
                    {statusMap[activeStation.id]?.availableEvses ?? 0}/
                    {statusMap[activeStation.id]?.totalEvses ?? 0} EVSE free ·{" "}
                    {statusMap[activeStation.id]?.freshness ?? "FRESH"}
                    {statusMap[activeStation.id]?.simulated ? " (SIMULATED)" : ""}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Availability unknown</span>
                )}
              </div>
              <span className="font-medium text-foreground">{activeStation.priceLabel}</span>
            </div>
          </div>

          <div className="mt-3">
            <Link
              to="/station/$id"
              params={{ id: activeStation.id }}
              className="inline-flex w-full items-center justify-center gap-1 rounded bg-lime px-2.5 py-2.5 text-xs font-semibold text-lime-foreground transition-colors hover:opacity-90"
            >
              Station details →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
