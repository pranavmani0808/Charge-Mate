import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  STATION_NUMBER,
  connectorLabel,
  powerLabel,
  type Station,
} from "@/lib/demo-data";
import { useStationStatus } from "@/lib/StationStatusProvider";
import { type AvailabilityStatus } from "@/lib/types";
import { type VehiclePosition } from "@/hooks/useGeolocation";
import { LocateFixed } from "lucide-react";

// Real highway polyline [lat, lng] sampled from Chennai to Kanniyakumari via NH 32 · NH 38 · NH 44

// Real highway polyline [lat, lng] for Chennai to Coimbatore via NH 48 · NH 44 · NH 544
export const CBE_HIGHWAY_LAT_LONS: [number, number][] = [
  [13.0827, 80.2707],
  [13.0649, 80.2100],
  [13.0382, 80.1565],
  [13.0067, 80.0051],
  [12.9856, 79.9720],
  [12.9675, 79.9431],
  [12.9120, 79.8210],
  [12.8342, 79.7036],
  [12.8750, 79.5210],
  [12.9123, 79.3325],
  [12.9295, 79.1364],
  [12.8950, 78.9450],
  [12.8350, 78.8200],
  [12.7904, 78.7166],
  [12.6841, 78.6189],
  [12.5850, 78.4850],
  [12.5186, 78.2137],
  [12.3850, 78.1920],
  [12.2450, 78.1750],
  [12.1211, 78.1584],
  [11.9750, 78.1510],
  [11.8345, 78.1421],
  [11.7450, 78.1320],
  [11.6492, 78.1215],
  [11.5850, 78.0210],
  [11.4883, 77.8682],
  [11.4250, 77.7520],
  [11.3912, 77.6534],
  [11.3150, 77.5250],
  [11.2789, 77.4521],
  [11.2350, 77.3620],
  [11.1925, 77.2681],
  [11.1450, 77.1550],
  [11.0850, 77.0650],
  [11.0264, 77.0028],
  [11.0168, 76.9558]
]
;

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

export const HIGHWAY_KMS: number[] = [
  0, 2, 6, 9, 12, 16, 27, 33, 40, 45, 51, 57, 63, 69, 76, 84, 91, 99, 108, 116,
  126, 130, 138, 146, 153, 159, 164, 171, 181, 192, 202, 214, 226, 236, 249, 262,
  273, 285, 293, 306, 314, 319, 328, 335, 341, 348, 354, 358, 360, 365, 373, 381,
  389, 398, 404, 410, 420, 425, 432, 437, 440, 443, 445, 447, 449, 451, 454, 457,
  461, 465, 468, 473, 479, 485, 492, 498, 503, 510, 517, 525, 533, 540, 546, 555,
  564, 575, 584, 593, 603, 609, 618, 627, 634, 643, 651, 660, 668, 675, 681, 687, 693, 697
];

export const TOWN_LAT_LONS: Record<string, [number, number]> = {
  chennai: [13.0827, 80.2707],
  chengalpattu: [12.6841, 79.9836],
  tindivanam: [12.2333, 79.6500],
  villupuram: [11.9401, 79.4861],
  perambalur: [11.2333, 78.8833],
  tiruchirappalli: [10.7905, 78.7047],
  trichy: [10.7905, 78.7047],
  melur: [10.0294, 78.3361],
  madurai: [9.9252, 78.1198],
  virudhunagar: [9.5680, 77.9624],
  kovilpatti: [9.1722, 77.8694],
  tirunelveli: [8.7139, 77.7567],
  nagercoil: [8.1833, 77.4119],
  kanniyakumari: [8.0883, 77.5385],
  kanyakumari: [8.0883, 77.5385],
  coimbatore: [11.0168, 76.9558],
  erode: [11.3410, 77.7172],
  salem: [11.6643, 78.1460],
  tiruppur: [11.1085, 77.3411],
  dindigul: [10.3673, 77.9803],
  ooty: [11.4102, 76.6950],
  thanjavur: [10.7870, 79.1378],
  karur: [10.9601, 78.0766],
  tuticorin: [8.7642, 78.1348],
  vellore: [12.9165, 79.1325],
  kallakurichi: [11.7383, 78.9639],
  kanchipuram: [12.8342, 79.7036],
  namakkal: [11.2189, 78.1674],
  cuddalore: [11.7480, 79.7714],
  hosur: [12.7409, 77.8253],
};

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
  vehiclePosition?: VehiclePosition;
  followVehicle?: boolean;
  customPolyline?: [number, number][];
}) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const vehicleMarkerRef = useRef<any>(null);
  const accuracyCircleRef = useRef<any>(null);
  const statusMap = useStationStatus();
  const [isFollowing, setIsFollowing] = useState(followVehicle);
  const [showOnlyStops, setShowOnlyStops] = useState(true);

  useEffect(() => {
    setIsFollowing(followVehicle);
  }, [followVehicle]);

  const isSingleStation = stations.length <= 1;
  const activeStation = !isSingleStation ? stations.find((s) => s.id === selectedId) : null;
  const activeStatus = activeStation
    ? ((statusMap[activeStation.id]?.status ?? "available") as AvailabilityStatus)
    : "available";

  const statusDotColor: Record<AvailabilityStatus, string> = {
    available: "bg-moss",
    occupied: "bg-amber-500",
    offline: "bg-muted-foreground",
    unknown: "bg-destructive",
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

      const origKey = origin?.trim().toLowerCase();
      const destKey = destination?.trim().toLowerCase();

      const isCbeInitial = stations.some(
        (s) => s.corridor === "chennai-coimbatore" || s.town === "Coimbatore"
      ) || (destKey && destKey.includes("coimbatore")) || (origKey && origKey.includes("coimbatore"));

      // Initial center for the specific route
      const map = L.map(mapContainerRef.current, {
        center: isCbeInitial ? [11.9, 78.6] : [10.5, 78.8],
        zoom: 7,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      mapInstanceRef.current = map;

      // OpenStreetMap Standard Tiles
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      // Detect which corridor is active
      const isCbeRoute = stations.some(
        (s) => s.corridor === "chennai-coimbatore" || s.town === "Coimbatore" || s.town === "Salem" || s.town === "Vellore"
      ) || (destKey && (destKey.includes("coimbatore") || destKey.includes("salem") || destKey.includes("erode") || destKey.includes("vellore")))
        || (origKey && (origKey.includes("coimbatore") || origKey.includes("salem") || origKey.includes("erode") || origKey.includes("vellore")));

      const activeHighwayPath = customPolyline && customPolyline.length > 1
        ? customPolyline
        : (isCbeRoute ? CBE_HIGHWAY_LAT_LONS : HIGHWAY_LAT_LONS);

      // Draw the active highway corridor line only
      const highwayLine = L.polyline(activeHighwayPath, {
        color: "#2D6A4F",
        weight: 6,
        opacity: 0.85,
        lineCap: "round",
        lineJoin: "round",
      }).addTo(map);

      // Add dashed center highlight line
      L.polyline(activeHighwayPath, {
        color: "#E2F163",
        weight: 2,
        dashArray: "4, 8",
        opacity: 0.9,
      }).addTo(map);

      // Origin & Destination endpoint markers only (clean map without intermediate town pins)
      const endpointsToMark: { name: string; coords: [number, number]; isOrigin: boolean }[] = [];
      if (origKey && TOWN_LAT_LONS[origKey]) {
        endpointsToMark.push({ name: origin || origKey, coords: TOWN_LAT_LONS[origKey], isOrigin: true });
      }
      if (destKey && TOWN_LAT_LONS[destKey] && destKey !== origKey) {
        endpointsToMark.push({ name: destination || destKey, coords: TOWN_LAT_LONS[destKey], isOrigin: false });
      }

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
                ${name}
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
        ? stations.filter((s) => suggestedStopIds.includes(s.id))
        : stations;

      // Markers for EV Charging Stations
      const boundsCoords: [number, number][] = [];

      stationsToRender.forEach((s) => {
        if (!s.lat || !s.lng) return;
        boundsCoords.push([s.lat, s.lng]);

        const isSelected = s.id === selectedId;
        const stopIndex = suggestedStopIds ? suggestedStopIds.indexOf(s.id) : -1;
        const isSuggestedStop = stopIndex !== -1;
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
          onSelect(s.id);
        });

        // Hover tooltip
        marker.bindTooltip(
          `<strong>${isSuggestedStop ? `Charging Stop ${stopIndex + 1}` : `Stop ${displayLabel}`}</strong>: ${s.name} (${powerLabel(s)})`,
          { direction: "top", offset: [0, -12] }
        );
      });

      // Fit map bounds to view all route stations
      if (boundsCoords.length === 1) {
        map.setView(boundsCoords[0], 14);
      } else if (boundsCoords.length > 1) {
        const bounds = L.latLngBounds(boundsCoords);
        map.fitBounds(bounds, { padding: [40, 40] });
      } else if (highwayLine && highwayLine.getBounds().isValid()) {
        map.fitBounds(highwayLine.getBounds(), { padding: [30, 30] });
      }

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
    };
  }, [stations, suggestedStopIds, showOnlyStops, selectedId, origin, destination]);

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

      {/* Floating Top Banner info */}
      <div className="label-mono absolute right-3 top-3 z-[400] hidden border border-border bg-card/95 px-2.5 py-1 text-xs text-muted-foreground shadow-sm backdrop-blur-sm sm:block">
        {origin && destination
          ? `${origin} → ${destination} · OpenStreetMap & NH Corridor`
          : "Tamil Nadu EV Corridor · OpenStreetMap"}
      </div>

      <div className="label-mono absolute left-14 top-3 z-[400] border border-border bg-card/95 px-2.5 py-1 text-xs text-muted-foreground shadow-sm backdrop-blur-sm">
        Live OpenStreetMap Routing
      </div>

      {/* Toggle between planned stops only vs all stations along corridor */}
      {suggestedStopIds && suggestedStopIds.length > 0 && (
        <div className="absolute right-3 top-12 z-[400] flex items-center rounded-md border border-border bg-card/95 p-1 text-xs shadow-md backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setShowOnlyStops(true)}
            className={`rounded px-2 py-1 font-medium transition-colors ${
              showOnlyStops
                ? "bg-moss text-white shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            ⚡ {suggestedStopIds.length} Charging Stops
          </button>
          <button
            type="button"
            onClick={() => setShowOnlyStops(false)}
            className={`rounded px-2 py-1 font-medium transition-colors ${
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
          className={`absolute left-3 top-3 z-[400] flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium shadow-sm backdrop-blur-sm transition-colors ${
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
        <div className="absolute bottom-5 right-3 z-[500] w-80 max-w-[calc(100%-24px)] rounded-md border border-border bg-card/95 p-4 text-card-foreground shadow-xl backdrop-blur-md animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-start justify-between gap-2 border-b border-border pb-2">
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-moss">
                Stop {STATION_NUMBER[activeStation.id]} · {activeStation.brand}
              </span>
              <h4 className="mt-0.5 truncate text-sm font-semibold">{activeStation.name}</h4>
            </div>
            <button
              type="button"
              onClick={() => onSelect("")}
              className="text-muted-foreground hover:text-foreground text-sm font-bold px-1"
              title="Close"
            >
              ✕
            </button>
          </div>

          <div className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
            <div className="flex items-center justify-between">
              <span>Town / City:</span>
              <span className="font-medium text-foreground">{activeStation.town}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Corridor Distance:</span>
              <span className="font-mono text-foreground">
                {activeStation.km} km ({activeStation.detourKm} km detour)
              </span>
            </div>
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
              className="inline-flex w-full items-center justify-center gap-1 rounded bg-lime px-2.5 py-1.5 text-xs font-semibold text-lime-foreground transition-colors hover:opacity-90"
            >
              Station details →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
