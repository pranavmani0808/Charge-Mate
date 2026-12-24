import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Settings,
  CarFront,
  BatteryCharging,
  Sliders,
  Map,
  Volume2,
  RotateCcw,
  Check,
  ArrowLeft,
  Shield,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUserSettings } from "@/lib/UserSettingsProvider";
import { EV_PROFILES, BRANDS, CONNECTORS } from "@/lib/demo-data";
import { pageMeta } from "@/lib/discovery";

export const Route = createFileRoute("/settings")({
  head: () =>
    pageMeta(
      "User Settings",
      "Configure your default EV model, battery buffers, map engine preference, and preferred charging networks."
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

  const toggleConnector = (connector: string) => {
    const exists = settings.preferredConnectors.includes(connector);
    const updated = exists
      ? settings.preferredConnectors.filter((c) => c !== connector)
      : [...settings.preferredConnectors, connector];
    updateSettings({ preferredConnectors: updated });
    triggerSaveNotice();
  };

  const toggleOperator = (op: string) => {
    const exists = settings.preferredOperators.includes(op);
    const updated = exists
      ? settings.preferredOperators.filter((o) => o !== op)
      : [...settings.preferredOperators, op];
    updateSettings({ preferredOperators: updated });
    triggerSaveNotice();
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
            Personalize your EV specs, highway charging reserves, and map preferences.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="flex items-center gap-1.5 rounded-sm bg-moss/10 px-2.5 py-1 text-xs font-medium text-moss animate-in fade-in">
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
        <section className="rounded-lg border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <CarFront className="size-5 text-moss" />
            <div>
              <h2 className="font-semibold text-base">Your Vehicle Details & Specifications</h2>
              <p className="text-xs text-muted-foreground">
                These specs calibrate charging curve speeds, battery consumption, and highway stop timings.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium">Select EV Model Preset</label>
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

            <div>
              <label className="block text-xs font-medium">Model Year</label>
              <input
                aria-label="Vehicle Year"
                type="number"
                min="2018"
                max="2026"
                className="field-input mt-2"
                value={settings.vehicleYear}
                onChange={(e) => {
                  updateSettings({ vehicleYear: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-4 border-t border-border pt-5">
            <div>
              <label className="block text-xs font-medium">Battery Pack (kWh)</label>
              <input
                aria-label="Battery Pack Capacity"
                type="number"
                step="0.1"
                min="15"
                max="150"
                className="field-input mt-1.5"
                value={settings.batteryCapacityKwh}
                onChange={(e) => {
                  updateSettings({ batteryCapacityKwh: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
            </div>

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
                Actual verified highway range with highway speeds (80–100 km/h).
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium">
                Highway Consumption (Wh / km)
              </label>
              <input
                aria-label="Energy Consumption Efficiency"
                type="number"
                min="90"
                max="260"
                className="field-input mt-1.5"
                value={settings.efficiencyWhPerKm}
                onChange={(e) => {
                  updateSettings({ efficiencyWhPerKm: Number(e.target.value) });
                  triggerSaveNotice();
                }}
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                e.g. 132 Wh/km (~7.5 km/kWh). Used to calculate exact remaining battery % at arrival.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Route Calculation & Highway Driving Style */}
        <section className="rounded-lg border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <BatteryCharging className="size-5 text-moss" />
            <div>
              <h2 className="font-semibold text-base">Route Calculation & Driving Style</h2>
              <p className="text-xs text-muted-foreground">
                Parameters that determine when the planner recommends pulling over for a charging stop.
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

          <div className="mt-6 grid gap-5 sm:grid-cols-2 border-t border-border pt-5">
            <div>
              <label className="block text-xs font-medium">Driving Style / Speed</label>
              <select
                aria-label="Driving Style"
                className="field-input mt-2"
                value={settings.drivingStyle}
                onChange={(e) => {
                  updateSettings({ drivingStyle: e.target.value as any });
                  triggerSaveNotice();
                }}
              >
                <option value="efficient">Eco / 80 km/h (Longest highway range)</option>
                <option value="normal">Balanced / 90–100 km/h (Standard)</option>
                <option value="spirited">Expressway / 110+ km/h (Higher consumption)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium">Air Conditioning / Climate</label>
              <select
                aria-label="AC Usage"
                className="field-input mt-2"
                value={settings.acUsage}
                onChange={(e) => {
                  updateSettings({ acUsage: e.target.value as any });
                  triggerSaveNotice();
                }}
              >
                <option value="always_on">Always On (Tamil Nadu summer comfort, ~10% impact)</option>
                <option value="moderate">Moderate / Auto 24°C</option>
                <option value="off">Off / Fan only</option>
              </select>
            </div>
          </div>
        </section>

        {/* Section 3: Map & Navigation Preferences */}
        <section className="rounded-lg border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <Map className="size-5 text-moss" />
            <div>
              <h2 className="font-semibold text-base">Map & Navigation Engine</h2>
              <p className="text-xs text-muted-foreground">
                Choose the visual style and navigation preferences across corridors.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium">Preferred Map Engine</label>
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
                  Live OpenStreetMap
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
                  Schematic Route Map
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4 sm:border-t-0 sm:pt-0">
              <div>
                <p className="text-xs font-medium flex items-center gap-1.5">
                  <Volume2 className="size-3.5 text-moss" /> Audio Navigation Cues
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Chime alerts when approaching planned charging stops.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.enableAudioNavigationAlerts}
                onChange={(e) => {
                  updateSettings({ enableAudioNavigationAlerts: e.target.checked });
                  triggerSaveNotice();
                }}
                className="size-4 accent-moss cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* Section 4: Preferred Operators & Plugs */}
        <section className="rounded-lg border border-border bg-card p-6 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <Sliders className="size-5 text-moss" />
            <div>
              <h2 className="font-semibold text-base">Network & Connector Preferences</h2>
              <p className="text-xs text-muted-foreground">
                Highlight and prioritize stations supporting your vehicle standards.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium mb-2">Connectors Supported</label>
              <div className="flex flex-wrap gap-2">
                {CONNECTORS.map((c) => {
                  const active = settings.preferredConnectors.includes(c);
                  return (
                    <Button
                      key={c}
                      type="button"
                      size="sm"
                      variant={active ? "secondary" : "outline"}
                      onClick={() => toggleConnector(c)}
                      className="text-xs"
                    >
                      {active && <Check className="mr-1.5 size-3 text-moss" />}
                      {c}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <label className="block text-xs font-medium mb-2">Preferred CPO Brands</label>
              <div className="flex flex-wrap gap-2">
                {BRANDS.map((b) => {
                  const active = settings.preferredOperators.includes(b);
                  return (
                    <Button
                      key={b}
                      type="button"
                      size="sm"
                      variant={active ? "secondary" : "outline"}
                      onClick={() => toggleOperator(b)}
                      className="text-xs"
                    >
                      {active && <Check className="mr-1.5 size-3 text-moss" />}
                      {b}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
