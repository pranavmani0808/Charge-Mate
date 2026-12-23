/**
 * Deep-linking and web handover helpers for Indian Charge Point Operators (CPOs).
 * Enables drivers to directly open or install the native CPO app to start and pay for charging sessions.
 */

export interface CpoAppInfo {
  brandKey: string;
  displayName: string;
  androidPackage?: string;
  playStoreUrl?: string;
  iosAppStoreUrl?: string;
  webUrl?: string;
  scheme?: string;
}

export const CPO_APPS: Record<string, CpoAppInfo> = {
  zeon: {
    brandKey: "zeon",
    displayName: "Zeon Charging",
    androidPackage: "com.zeoncharging.customer",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.zeoncharging.customer",
    iosAppStoreUrl: "https://apps.apple.com/in/app/zeon-charging/id1541018512",
    webUrl: "https://www.zeoncharging.com",
    scheme: "zeoncharging://",
  },
  "tata-power": {
    brandKey: "tata-power",
    displayName: "Tata Power EZ Charge",
    androidPackage: "com.tatapower.evapp",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.tatapower.evapp",
    iosAppStoreUrl: "https://apps.apple.com/in/app/tata-power-ez-charge/id1535496660",
    webUrl: "https://www.tatapowerezcharge.com",
    scheme: "tatapowerezcharge://",
  },
  statiq: {
    brandKey: "statiq",
    displayName: "Statiq EV",
    androidPackage: "com.statiq.customer",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.statiq.customer",
    iosAppStoreUrl: "https://apps.apple.com/in/app/statiq-ev-charging-network/id1546747413",
    webUrl: "https://www.statiq.in",
    scheme: "statiq://",
  },
  chargezone: {
    brandKey: "chargezone",
    displayName: "ChargeZone",
    androidPackage: "com.chargezone.app",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.chargezone.app",
    iosAppStoreUrl: "https://apps.apple.com/in/app/charge-zone-ev-charging/id1524330685",
    webUrl: "https://www.chargezone.co",
    scheme: "chargezone://",
  },
  relux: {
    brandKey: "relux",
    displayName: "Relux Electric",
    androidPackage: "com.relux.evcharging",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.relux.evcharging",
    iosAppStoreUrl: "https://apps.apple.com/in/app/relux-electric/id1588667637",
    webUrl: "https://www.reluxgroups.com",
    scheme: "relux://",
  },
  bpcl: {
    brandKey: "bpcl",
    displayName: "BPCL / Hello BPCL",
    androidPackage: "com.bpcl.hello.customer",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.bpcl.hello.customer",
    iosAppStoreUrl: "https://apps.apple.com/in/app/hello-bpcl/id1566838327",
    webUrl: "https://www.bharatpetroleum.in",
    scheme: "hellobpcl://",
  },
  ather: {
    brandKey: "ather",
    displayName: "Ather Grid",
    androidPackage: "com.atherenergy.atherapp",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.atherenergy.atherapp",
    iosAppStoreUrl: "https://apps.apple.com/in/app/ather-app/id1451480928",
    webUrl: "https://www.atherenergy.com/grid",
    scheme: "ather://",
  },
  "jio-bp": {
    brandKey: "jio-bp",
    displayName: "Jio-bp pulse",
    androidPackage: "com.jiobp.pulse",
    playStoreUrl: "https://play.google.com/store/apps/details?id=com.jiobp.pulse",
    iosAppStoreUrl: "https://apps.apple.com/in/app/jio-bp-pulse/id1612444983",
    webUrl: "https://www.jio-bp.com",
    scheme: "jiobppulse://",
  },
};

export function getCpoAppForBrand(brandName: string): CpoAppInfo | null {
  const norm = (brandName || "").toLowerCase().trim();
  if (norm.includes("zeon")) return CPO_APPS["zeon"];
  if (norm.includes("tata")) return CPO_APPS["tata-power"];
  if (norm.includes("statiq")) return CPO_APPS["statiq"];
  if (norm.includes("chargezone") || norm.includes("charge zone")) return CPO_APPS["chargezone"];
  if (norm.includes("relux")) return CPO_APPS["relux"];
  if (norm.includes("bpcl") || norm.includes("bharat")) return CPO_APPS["bpcl"];
  if (norm.includes("ather")) return CPO_APPS["ather"];
  if (norm.includes("jio") || norm.includes("pulse")) return CPO_APPS["jio-bp"];
  return null;
}
