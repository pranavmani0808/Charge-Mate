import React, { useState, useEffect } from "react";
import { MapPin, Navigation, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGeolocation } from "@/hooks/useGeolocation";

export function LocationPermissionBanner() {
  const { position, error, enabled, request, setSimulatedCity } = useGeolocation();
  const [dismissed, setDismissed] = useState(false);
  const [permissionState, setPermissionState] = useState<PermissionState | null>(null);
  const [showPicker, setShowPicker] = useState(false);

  useEffect(() => {
    // Check if permission was already dismissed in this session
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("chargemate_geo_dismissed");
      if (stored === "true") {
        setDismissed(true);
      }
    }

    // Query browser Permissions API if supported
    if (typeof navigator !== "undefined" && "permissions" in navigator) {
      navigator.permissions
        .query({ name: "geolocation" })
        .then((status) => {
          setPermissionState(status.state);
          status.onchange = () => {
            setPermissionState(status.state);
          };
          // Do not automatically trigger request() on mount; let the user explicitly click 'Allow Location'
        })
        .catch(() => {});
    }
  }, []);

  const handleAllow = () => {
    request();
  };

  const handleDismiss = () => {
    setDismissed(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("chargemate_geo_dismissed", "true");
    }
  };

  // If already permitted and tracking, or dismissed, hide banner
  if (position || permissionState === "granted" || dismissed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Location Access Banner"
      className="border-b border-moss/30 bg-moss/10 px-4 py-2.5 text-xs text-foreground backdrop-blur-sm transition-all"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-1 md:px-4">
        <div className="flex items-center gap-2.5">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-moss text-white">
            <MapPin className="size-3.5" />
          </span>
          <p className="leading-snug">
            <span className="font-semibold text-moss">Enable Location Access:</span> Find EV
            chargers nearest to you, calculate accurate highway distance, and enable turn-by-turn navigation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {error && (
            <div className="flex items-center gap-1.5 mr-1">
              <span
                className="inline-flex items-center gap-1 text-[11px] text-destructive cursor-pointer hover:underline"
                title="Click for browser instructions"
                onClick={() => alert("Browser blocked GPS access.\n\nTo allow real GPS:\n• In Safari: Safari Menu > Settings for localhost > Set Location to 'Allow'.\n• In Chrome: Click the icon next to the URL > Toggle Location to 'On'.\n\nOr click 'Choose City' below to simulate your current location.")}
              >
                <AlertCircle className="size-3" />
                {error}
              </span>
              <button
                type="button"
                onClick={() => setShowPicker(!showPicker)}
                className="rounded border border-moss/40 bg-moss/20 px-2 py-0.5 text-[11px] font-semibold text-moss hover:bg-moss/30 transition-colors"
              >
                Set City
              </button>
            </div>
          )}
          {showPicker && (
            <div className="flex items-center gap-1 bg-background/90 p-1 rounded border border-border shadow-sm">
              <span className="text-[10px] text-muted-foreground px-1">Preset:</span>
              <button
                type="button"
                onClick={() => { setSimulatedCity("Chennai", 13.0827, 80.2707); setShowPicker(false); }}
                className="text-[11px] px-1.5 py-0.5 rounded bg-muted hover:bg-accent text-foreground"
              >
                Chennai
              </button>
              <button
                type="button"
                onClick={() => { setSimulatedCity("Coimbatore", 11.0168, 76.9558); setShowPicker(false); }}
                className="text-[11px] px-1.5 py-0.5 rounded bg-muted hover:bg-accent text-foreground"
              >
                Coimbatore
              </button>
              <button
                type="button"
                onClick={() => { setSimulatedCity("Madurai", 9.9252, 78.1198); setShowPicker(false); }}
                className="text-[11px] px-1.5 py-0.5 rounded bg-muted hover:bg-accent text-foreground"
              >
                Madurai
              </button>
            </div>
          )}
          <Button
            size="sm"
            variant="lime"
            className="h-7 text-xs font-medium gap-1.5 shadow-xs"
            onClick={handleAllow}
          >
            <Navigation className="size-3" />
            {enabled ? "Locating..." : "Allow Location"}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-7 text-muted-foreground hover:text-foreground"
            onClick={handleDismiss}
            title="Dismiss location prompt"
            aria-label="Dismiss location prompt"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
