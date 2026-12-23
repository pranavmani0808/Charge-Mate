import React, { createContext, useContext, useState, useEffect } from "react";
import { EV_PROFILES, type EVProfile } from "./demo-data";

export interface UserSettings {
  // Vehicle & Hardware Specs
  defaultEvModel: string;
  vehicleMake: string;
  vehicleModelName: string;
  vehicleYear: number;
  batteryCapacityKwh: number;
  usableBatteryKwh: number;
  maxDcFastChargeKw: number;
  maxAcChargeKw: number;
  realHighwayRangeKm: number;
  efficiencyWhPerKm: number;
  chargingPortType: string;

  // Trip & Route Calculation Preferences
  defaultStartingBattery: number;
  batteryReservePercent: number;
  targetChargeAtStopsPercent: number;
  maxDetourKmTolerance: number;
  drivingStyle: "efficient" | "normal" | "spirited";
  acUsage: "always_on" | "moderate" | "off";

  // Operator & Hardware Preferences
  preferredConnectors: string[];
  preferredOperators: string[];
  mapEnginePreference: "osm" | "schematic";
  lowBatteryAlertThreshold: number;
  theme: "system" | "light" | "dark";
  enableAudioNavigationAlerts: boolean;
}

const DEFAULT_SETTINGS: UserSettings = {
  defaultEvModel: "nexon-lr",
  vehicleMake: "Tata Motors",
  vehicleModelName: "Nexon.ev Long Range",
  vehicleYear: 2024,
  batteryCapacityKwh: 45,
  usableBatteryKwh: 43.5,
  maxDcFastChargeKw: 60,
  maxAcChargeKw: 7.2,
  realHighwayRangeKm: 340,
  efficiencyWhPerKm: 132,
  chargingPortType: "CCS2",

  defaultStartingBattery: 85,
  batteryReservePercent: 15,
  targetChargeAtStopsPercent: 80,
  maxDetourKmTolerance: 3.5,
  drivingStyle: "normal",
  acUsage: "moderate",

  preferredConnectors: ["CCS2", "Type 2"],
  preferredOperators: ["Tata Power EZ", "Zeon", "Jio-bp pulse", "Statiq"],
  mapEnginePreference: "osm",
  lowBatteryAlertThreshold: 20,
  theme: "system",
  enableAudioNavigationAlerts: true,
};

interface UserSettingsContextType {
  settings: UserSettings;
  updateSettings: (newSettings: Partial<UserSettings>) => void;
  resetSettings: () => void;
  activeEvProfile: EVProfile;
}

const UserSettingsContext = createContext<UserSettingsContextType | null>(null);

const STORAGE_KEY = "chargemate_user_settings";

export function UserSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
        }
      } catch (e) {
        console.error("Failed to load user settings:", e);
      }
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      } catch (e) {
        console.error("Failed to persist user settings:", e);
      }
    }
  }, [settings]);

  const updateSettings = (newSettings: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const activeEvProfile =
    EV_PROFILES.find((p) => p.id === settings.defaultEvModel) || EV_PROFILES[0];

  return (
    <UserSettingsContext.Provider
      value={{ settings, updateSettings, resetSettings, activeEvProfile }}
    >
      {children}
    </UserSettingsContext.Provider>
  );
}

export function useUserSettings() {
  const context = useContext(UserSettingsContext);
  if (!context) {
    throw new Error("useUserSettings must be used within a UserSettingsProvider");
  }
  return context;
}
