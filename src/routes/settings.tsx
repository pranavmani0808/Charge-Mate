import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Settings,
  CarFront,
  BatteryCharging,
  Map,
  RotateCcw,
  Check,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserSettings } from "@/lib/UserSettingsProvider";
import { EV_PROFILES } from "@/lib/demo-data";
import { pageMeta } from "@/lib/discovery";

export const Route = createFileRoute("/settings")({
  head: () =>
    pageMeta(
      "User Settings",
      "Set your car, battery reserve and map view for the trip planner."
    ),
  component: SettingsPage,
});

function SettingsPage() {
  const { settings, updateSettings, resetSettings } = useUserSettings();
  const [savedNotice, setSavedNotice] = useState(false);

  const handleEvModelChange = (modelId: string) => {
    const prof = EV_PROFILES.find((p) => p.id === modelId);
    if (prof) {
      updateSettings({
        defaultEvModel: modelId,
        vehicleModelName: prof.name,
        realHighwayRangeKm: prof.realHighwayRangeKm,
        batteryCapacityKwh: prof.batteryKwh,
        usableBatteryKwh: Number((prof.batteryKwh * 0.96).toFixed(1)),
        maxDcFastChargeKw: prof.maxChargeKw,
        efficiencyWhPerKm: prof.efficiencyWhPerKm,
        chargingPortType: prof.connector,
      });
    } else {
      updateSettings({ defaultEvModel: modelId });
    }
    triggerSaveNotice();
  };

  const triggerSaveNotice = () => {
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-8 md:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <Link
            to="/"
            className="mb-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-moss"
          >
            <ArrowLeft className="size-3.5" />
            Back to Explore
          </Link>
          <h1 className="text-3xl font-semibold flex items-center gap-2.5">
            <Settings className="size-7 text-moss" />
            User Settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your car and charging habits, used by the trip planner. Saved on this device.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedNotice && (
            <span
              role="status"
              className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1.5 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-lg"
            >
              <Check className="size-3.5" /> Saved to browser
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (confirm("Reset all settings to default values?")) {
                resetSettings();
                triggerSaveNotice();
              }
            }}
            className="gap-1.5 text-xs"
          >
            <RotateCcw className="size-3.5" />
            Reset Defaults
          </Button>
        </div>
      </div>

      <div className="space-y-8">
        {/* Section 1: Vehicle Details & Technical Specifications */}
        <section className="rounded-lg border border-border bg-card p-4 shadow-xs sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <CarFront className="size-5 shrink-0 text-moss" />
            <div>
              <h2 className="font-semibold text-base">Your car</h2>
              <p className="text-xs text-muted-foreground">
                Used to work out your charging stops and how long they take.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <div>
              <label className="block text-xs font-medium">Car model</label>
              <select
                aria-label="Default EV Model"
                className="field-input mt-2"
                value={settings.defaultEvModel}
                onChange={(e) => handleEvModelChange(e.target.value)}
              >
                {EV_PROFILES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-3 border-t border-border pt-5">
            <div>
              <label className="block text-xs font-medium">Usable Battery (kWh)</label>
              <input
                aria-label="Usable Battery Capacity"
                type="number"
                step="0.1"
                min="14"
                max="140"
                className="field-input mt-1.5"
                value={settings.usableBatteryKwh}
                onChange={(e) => {
                  updateSettings({ usableBatteryKwh: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium">Max DC Fast Charge (kW)</label>
              <input
                aria-label="Max DC Fast Charge"
                type="number"
                min="25"
                max="350"
                className="field-input mt-1.5"
                value={settings.maxDcFastChargeKw}
                onChange={(e) => {
                  updateSettings({ maxDcFastChargeKw: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium">Charging Port</label>
              <select
                aria-label="Charging Port Type"
                className="field-input mt-1.5"
                value={settings.chargingPortType}
                onChange={(e) => {
                  updateSettings({ chargingPortType: e.target.value });
                  triggerSaveNotice();
                }}
              >
                <option value="CCS2">CCS2 (Standard)</option>
                <option value="Type 2">Type 2 (AC)</option>
                <option value="CHAdeMO">CHAdeMO</option>
                <option value="Bharat DC-001">Bharat DC-001</option>
              </select>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 border-t border-border pt-5">
            <div>
              <label className="block text-xs font-medium">
                Highway Driving Range (km)
              </label>
              <input
                aria-label="Default Highway Range"
                type="number"
                min="100"
                max="700"
                className="field-input mt-1.5"
                value={settings.realHighwayRangeKm}
                onChange={(e) => {
                  updateSettings({ realHighwayRangeKm: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                What you really get on the highway at 80–100 km/h.
              </p>
            </div>

          </div>
        </section>

        {/* Section 2: Route Calculation & Highway Driving Style */}
        <section className="rounded-lg border border-border bg-card p-4 shadow-xs sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <BatteryCharging className="size-5 shrink-0 text-moss" />
            <div>
              <h2 className="font-semibold text-base">Battery on a trip</h2>
              <p className="text-xs text-muted-foreground">
                Decides when the planner tells you to stop and charge.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Default Departure Battery</span>
                <span className="font-mono text-moss">{settings.defaultStartingBattery}%</span>
              </div>
              <input
                type="range"
                min="30"
                max="100"
                step="5"
                className="mt-3 w-full accent-moss cursor-pointer"
                aria-label="Default departure battery"
                value={settings.defaultStartingBattery}
                onChange={(e) => {
                  updateSettings({ defaultStartingBattery: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
              <span className="text-[11px] text-muted-foreground">
                Battery charge level when starting your journey.
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Minimum Safety Reserve</span>
                <span className="font-mono text-moss">{settings.batteryReservePercent}%</span>
              </div>
              <input
                type="range"
                min="5"
                max="30"
                step="5"
                className="mt-3 w-full accent-moss cursor-pointer"
                aria-label="Minimum safety reserve"
                value={settings.batteryReservePercent}
                onChange={(e) => {
                  updateSettings({ batteryReservePercent: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
              <span className="text-[11px] text-muted-foreground">
                Buffer to preserve when arriving at highway fast chargers.
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium">
                <span>Target Charge at Stops</span>
                <span className="font-mono text-moss">{settings.targetChargeAtStopsPercent}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="100"
                step="5"
                className="mt-3 w-full accent-moss cursor-pointer"
                aria-label="Target charge at stops"
                value={settings.targetChargeAtStopsPercent}
                onChange={(e) => {
                  updateSettings({ targetChargeAtStopsPercent: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
              <span className="text-[11px] text-muted-foreground">
                Charging up to 80% is fastest due to the DC fast-charging curve.
              </span>
            </div>
          </div>

        </section>

        {/* Section 3: Map & Navigation Preferences */}
        <section className="rounded-lg border border-border bg-card p-4 shadow-xs sm:p-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <Map className="size-5 shrink-0 text-moss" />
            <div>
              <h2 className="font-semibold text-base">Map</h2>
              <p className="text-xs text-muted-foreground">
                How the trip planner draws your route.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Show trips as</label>
              <div className="mt-2 flex gap-3">
                <Button
                  type="button"
                  variant={settings.mapEnginePreference === "osm" ? "lime" : "outline"}
                  size="sm"
                  onClick={() => {
                    updateSettings({ mapEnginePreference: "osm" });
                    triggerSaveNotice();
                  }}
                  className="flex-1 text-xs"
                >
                  Map
                </Button>
                <Button
                  type="button"
                  variant={settings.mapEnginePreference === "schematic" ? "lime" : "outline"}
                  size="sm"
                  onClick={() => {
                    updateSettings({ mapEnginePreference: "schematic" });
                    triggerSaveNotice();
                  }}
                  className="flex-1 text-xs"
                >
                  Diagram
                </Button>
              </div>
            </div>

          </div>
        </section>

      </div>
    </main>
  );
}
