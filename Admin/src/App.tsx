import React, { useState, useMemo } from "react";
import {
  Zap,
  Activity,
  Layers,
  Search,
  Plus,
  RefreshCw,
  ChevronRight,
  TrendingUp,
  MapPin,
  Clock,
  Sparkles,
  BarChart3,
  PlugZap,
  Globe,
  Radio,
  FileSpreadsheet,
  Compass,
  Lock,
  LogIn,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { STATIONS, BRANDS, ZEON_TN_STATIONS, type Station } from "@/lib/demo-data";
import { useStationStatus } from "@/lib/StationStatusProvider";
import { supabase } from "@/lib/supabase";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { type AvailabilityStatus } from "@/lib/types";

// Demo password for internal use only - replace with proper auth in production
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || "admin123";

// Official district data modeled from TN Tourism & BEE infrastructure records
const TN_REGIONS = [
  { id: "all", name: "All Tamil Nadu", totalStations: 3839, icon: "🏛️" },
  { id: "chennai", name: "Chennai Metropolitan", totalStations: 130, icon: "🏙️" },
  { id: "coimbatore", name: "Coimbatore & Kongu", totalStations: 128, icon: "🏭" },
  { id: "madurai", name: "Madurai & Southern", totalStations: 97, icon: "🛕" },
  { id: "salem", name: "Salem & Western Hub", totalStations: 89, icon: "⛰️" },
  { id: "trichy", name: "Tiruchirappalli & Delta", totalStations: 68, icon: "🌾" },
];

function ChargeMateAdmin() {
  const statusMap = useStationStatus();
  const [stationList, setStationList] = useState<Station[]>(STATIONS);
  const [selectedRegion, setSelectedRegion] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("all");
  const [activeTab, setActiveTab] = useState<"fleet" | "zeon" | "districts" | "database">("fleet");
  const [zeonSearchQuery, setZeonSearchQuery] = useState("");
  const [zeonTownFilter, setZeonTownFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [manualStatusOverrides, setManualStatusOverrides] = useState<Record<string, AvailabilityStatus>>({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [newStation, setNewStation] = useState({
    name: "",
    town: "Chennai",
    brand: "Tata Power EZ",
    kw: 60,
    priceLabel: "₹19–23 / kWh",
    hours: "24 hours",
    detourKm: 0.5,
  });
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");

  // Filtered Zeon network stations (273 extracted from official Zeon directory)
  const filteredZeon = useMemo(() => {
    return ZEON_TN_STATIONS.filter((s) => {
      const matchSearch =
        `${s.name} ${s.town}`.toLowerCase().includes(zeonSearchQuery.toLowerCase());
      const matchTown = zeonTownFilter === "all" || s.town === zeonTownFilter;
      return matchSearch && matchTown;
    });
  }, [zeonSearchQuery, zeonTownFilter]);

  const zeonTowns = useMemo(() => {
    return Array.from(new Set(ZEON_TN_STATIONS.map((s) => s.town))).sort();
  }, []);

  // Filtered station list
  const filtered = useMemo(() => {
    return stationList.filter((s) => {
      const matchSearch =
        `${s.name} ${s.town} ${s.brand}`.toLowerCase().includes(searchQuery.toLowerCase());
      const matchBrand = selectedBrand === "all" || s.brand === selectedBrand;
      const matchRegion =
        selectedRegion === "all" ||
        (selectedRegion === "chennai" && (s.town === "Chennai" || s.town === "Chengalpattu")) ||
        (selectedRegion === "coimbatore" && s.town === "Coimbatore") ||
        (selectedRegion === "madurai" && (s.town === "Madurai" || s.town === "Melur")) ||
        (selectedRegion === "salem" && s.town === "Salem") ||
        (selectedRegion === "trichy" &&
          (s.town === "Tiruchirappalli" ||
            s.town === "Perambalur" ||
            s.town === "Tindivanam" ||
            s.town === "Villupuram"));
      return matchSearch && matchBrand && matchRegion;
    });
  }, [stationList, searchQuery, selectedBrand, selectedRegion]);

  // Telemetry status handler
  const handleStatusChange = async (stationId: string, newStatus: AvailabilityStatus) => {
    setUpdatingId(stationId);
    setManualStatusOverrides((prev) => ({ ...prev, [stationId]: newStatus }));

    if (supabase) {
      try {
        await supabase.from("station_status").upsert({
          station_id: stationId,
          status: newStatus,
          updated_at: new Date().toISOString(),
        });
      } catch (err) {
        console.error("Supabase status sync failed:", err);
      }
    }

    setTimeout(() => {
      setUpdatingId(null);
    }, 400);
  };

  const handleAddStation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStation.name) return;

    const id = `tn-${Date.now().toString().slice(-4)}`;
    const added: Station = {
      id,
      name: newStation.name,
      brand: newStation.brand,
      town: newStation.town,
      km: 150,
      x: 700,
      y: 250,
      detourKm: Number(newStation.detourKm) || 0.5,
      connectors: [{ type: "CCS2", kw: Number(newStation.kw) || 60, count: 2 }],
      priceLabel: newStation.priceLabel || "₹19–23 / kWh",
      sampleAvailable: 2,
      sampleTotal: 2,
      openNow: true,
      hours: newStation.hours || "24 hours",
      amenities: ["Restrooms", "Fast Charger", "EV Parking"],
    };

    setStationList((prev) => [added, ...prev]);
    setShowAddModal(false);
    setNewStation({
      name: "",
      town: "Chennai",
      brand: "Tata Power EZ",
      kw: 60,
      priceLabel: "₹19–23 / kWh",
      hours: "24 hours",
      detourKm: 0.5,
    });
  };

  // Status counters
  const operationalCount = stationList.filter((s) => {
    const st = manualStatusOverrides[s.id] || statusMap[s.id]?.status || "available";
    return st === "available";
  }).length;

  const occupiedCount = stationList.filter((s) => {
    const st = manualStatusOverrides[s.id] || statusMap[s.id]?.status;
    return st === "occupied";
  }).length;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginPassword === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setLoginError("");
    } else {
      setLoginError("Invalid password");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setLoginPassword("");
    setLoginError("");
  };

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md rounded-md border border-border bg-card p-8 shadow-lg">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-sm bg-primary text-lime">
              <Lock className="size-5" fill="currentColor" />
            </span>
            <div>
              <h1 className="text-xl font-semibold text-foreground">Admin Console</h1>
              <p className="text-sm text-muted-foreground">Authorization required</p>
            </div>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground">Password</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-moss focus:outline-none"
                placeholder="Enter admin password"
                autoFocus
              />
            </div>
            {loginError && (
              <p className="text-sm text-destructive">{loginError}</p>
            )}
            <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
              <LogIn className="mr-2 size-4" />
              Sign In
            </Button>
          </form>
          <p className="mt-6 text-center text-xs text-muted-foreground">
            Demo password: <code className="font-mono">admin123</code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground antialiased">
      {/* ChargeMate Top Navigation Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 md:h-16 md:px-8 md:py-0">
          <div className="flex items-center gap-3">
            <a href="http://localhost:8080" className="flex shrink-0 items-center gap-2 text-foreground">
              <span className="grid size-7 place-items-center rounded-sm bg-primary text-lime">
                <Zap className="size-4" fill="currentColor" />
              </span>
              <span className="text-lg font-semibold tracking-tight">ChargeMate</span>
            </a>
            <span className="rounded bg-muted px-2 py-0.5 text-xs font-mono font-medium text-moss">
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="label-mono hidden items-center gap-1.5 text-muted-foreground sm:flex">
              <span className="size-1.5 rounded-full bg-moss" />
              Operations Mode
            </span>
            <Button
              size="sm"
              onClick={() => setShowAddModal(true)}
              className="bg-primary text-primary-foreground hover:bg-primary/90 font-medium"
            >
              <Plus className="mr-1.5 size-4" />
              Register Station
            </Button>
            <Button asChild size="sm" variant="outline" className="border-border text-foreground hover:bg-muted">
              <a href="http://localhost:8080" target="_blank" rel="noopener noreferrer">
                Exit to User View
              </a>
            </Button>
            <Button size="sm" variant="outline" onClick={handleLogout} className="border-border text-foreground hover:bg-muted">
              <Lock className="mr-1.5 size-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 md:px-8">
        {/* KPI Metric Cards in ChargeMate Card Style */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-md border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="label-mono text-muted-foreground">State Public Network</span>
              <Globe className="size-4 text-moss" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">3,839</p>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-moss">
              <TrendingUp className="size-3.5" />
              <span>BEE & MHI verified network</span>
            </div>
          </div>

          <div className="rounded-md border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="label-mono text-muted-foreground">Managed Highway Nodes</span>
              <Layers className="size-4 text-moss" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-foreground">{stationList.length}</p>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Compass className="size-3.5 text-moss" />
              <span>NH 32, NH 38 & NH 44 Corridors</span>
            </div>
          </div>

          <div className="rounded-md border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="label-mono text-muted-foreground">Live Available</span>
              <Activity className="size-4 text-moss" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-moss">{operationalCount}</p>
            <div className="mt-2 text-xs text-muted-foreground">
              <span>Ready for fast charging top-up</span>
            </div>
          </div>

          <div className="rounded-md border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="label-mono text-muted-foreground">Currently Occupied</span>
              <PlugZap className="size-4 text-warn" />
            </div>
            <p className="mt-2 text-3xl font-semibold tracking-tight text-warn">{occupiedCount}</p>
            <div className="mt-2 text-xs text-muted-foreground">
              <span>Active vehicle dispensing sessions</span>
            </div>
          </div>
        </section>

        {/* Navigation Tabs in ChargeMate Clean Style */}
        <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-border pb-3">
          <button
            onClick={() => setActiveTab("fleet")}
            className={`inline-flex items-center gap-2 rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "fleet"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Zap className="size-3.5" />
            Corridor Nodes ({stationList.length})
          </button>
          <button
            onClick={() => setActiveTab("zeon")}
            className={`inline-flex items-center gap-2 rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "zeon"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Sparkles className="size-3.5 text-lime" />
            Zeon TN Network ({ZEON_TN_STATIONS.length})
          </button>
          <button
            onClick={() => setActiveTab("districts")}
            className={`inline-flex items-center gap-2 rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "districts"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <MapPin className="size-3.5" />
            District Registry
          </button>
          <button
            onClick={() => setActiveTab("database")}
            className={`inline-flex items-center gap-2 rounded px-3.5 py-1.5 text-xs font-medium transition-colors ${
              activeTab === "database"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <FileSpreadsheet className="size-3.5" />
            Supabase DB Sync & Schema
          </button>
        </div>

        {/* Tab 1: Station Fleet Manager & Live Overrides */}
        {activeTab === "fleet" && (
          <section className="space-y-6">
            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-card p-4">
              <div className="relative min-w-[260px] flex-1">
                <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search station, city or corridor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded border border-border bg-background py-2 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-moss focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  className="rounded border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-moss focus:outline-none"
                >
                  <option value="all">All TN Regions</option>
                  <option value="chennai">Chennai & Chengalpattu</option>
                  <option value="trichy">Trichy, Villupuram, Tindivanam</option>
                  <option value="madurai">Madurai & Melur</option>
                  <option value="coimbatore">Coimbatore</option>
                  <option value="salem">Salem</option>
                </select>

                <select
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  className="rounded border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-moss focus:outline-none"
                >
                  <option value="all">All Operator Networks</option>
                  {BRANDS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedRegion("all");
                    setSelectedBrand("all");
                  }}
                  className="border-border text-xs text-muted-foreground hover:text-foreground"
                >
                  Reset
                </Button>
              </div>
            </div>

            {/* Stations Data Table */}
            <div className="overflow-hidden rounded-md border border-border bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-foreground">
                  <thead className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3.5">Station & Highway Node</th>
                      <th className="px-5 py-3.5">District / Town</th>
                      <th className="px-5 py-3.5">Operator</th>
                      <th className="px-5 py-3.5">Max Output</th>
                      <th className="px-5 py-3.5">Pricing</th>
                      <th className="px-5 py-3.5">Real-time Telemetry</th>
                      <th className="px-5 py-3.5 text-right">Quick Status Control</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y border-border divide-border font-sans">
                    {filtered.map((station) => {
                      const currentStatus =
                        manualStatusOverrides[station.id] ||
                        statusMap[station.id]?.status ||
                        "available";

                      const statusBadge =
                        currentStatus === "available"
                          ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/30"
                          : currentStatus === "occupied"
                            ? "bg-amber-500/10 text-amber-700 border-amber-500/30"
                            : currentStatus === "offline"
                              ? "bg-muted text-muted-foreground border-border"
                              : "bg-destructive/10 text-destructive border-destructive/20";

                      return (
                        <tr key={station.id} className="transition-colors hover:bg-muted/30">
                          <td className="px-5 py-4">
                            <div className="font-medium text-foreground">{station.name}</div>
                            <div className="text-xs text-muted-foreground">
                              Corridor: {station.km} km · Detour: {station.detourKm} km
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 rounded bg-muted px-2 py-0.5 text-xs text-foreground">
                              <MapPin className="size-3 text-moss" />
                              {station.town}
                            </span>
                          </td>
                          <td className="px-5 py-4 font-mono text-xs text-muted-foreground">
                            {station.brand}
                          </td>
                          <td className="px-5 py-4 font-medium text-moss">
                            {Math.max(...station.connectors.map((c) => c.kw))} kW
                          </td>
                          <td className="px-5 py-4 text-xs text-muted-foreground">
                            {station.priceLabel}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium uppercase ${statusBadge}`}
                              >
                                <span
                                  className={`size-1.5 rounded-full ${
                                    currentStatus === "available"
                                      ? "bg-emerald-600"
                                      : currentStatus === "occupied"
                                        ? "bg-amber-600"
                                        : "bg-muted-foreground"
                                  }`}
                                />
                                {currentStatus}
                              </span>
                              {updatingId === station.id && (
                                <RefreshCw className="size-3.5 animate-spin text-moss" />
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                title="Mark Available"
                                onClick={() => handleStatusChange(station.id, "available")}
                                disabled={updatingId === station.id}
                                className={`rounded px-2.5 py-1 text-xs transition-colors ${
                                  currentStatus === "available"
                                    ? "bg-emerald-600 font-medium text-white shadow-sm"
                                    : "bg-muted text-foreground hover:bg-muted/80"
                                }`}
                              >
                                Free
                              </button>
                              <button
                                title="Mark Occupied"
                                onClick={() => handleStatusChange(station.id, "occupied")}
                                disabled={updatingId === station.id}
                                className={`rounded px-2.5 py-1 text-xs transition-colors ${
                                  currentStatus === "occupied"
                                    ? "bg-amber-600 font-medium text-white shadow-sm"
                                    : "bg-muted text-foreground hover:bg-muted/80"
                                }`}
                              >
                                Busy
                              </button>
                              <button
                                title="Mark Offline"
                                onClick={() => handleStatusChange(station.id, "offline")}
                                disabled={updatingId === station.id}
                                className={`rounded px-2.5 py-1 text-xs transition-colors ${
                                  currentStatus === "offline"
                                    ? "bg-destructive text-destructive-foreground font-medium"
                                    : "bg-muted text-foreground hover:bg-muted/80"
                                }`}
                              >
                                Off
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Tab: Zeon Network Stations (273 Stations) */}
        {activeTab === "zeon" && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-card p-4">
              <div className="relative min-w-[280px] flex-1">
                <Search className="absolute left-3.5 top-3 size-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search 270+ Zeon stations, malls, resorts, or highway hubs..."
                  value={zeonSearchQuery}
                  onChange={(e) => setZeonSearchQuery(e.target.value)}
                  className="w-full rounded border border-border bg-background py-2 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-moss focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={zeonTownFilter}
                  onChange={(e) => setZeonTownFilter(e.target.value)}
                  className="rounded border border-border bg-background px-3 py-2 text-xs text-foreground focus:border-moss focus:outline-none"
                >
                  <option value="all">All Districts ({ZEON_TN_STATIONS.length})</option>
                  {zeonTowns.map((town) => (
                    <option key={town} value={town}>
                      {town}
                    </option>
                  ))}
                </select>

                <span className="text-xs text-moss font-mono">
                  Showing {filteredZeon.length} of {ZEON_TN_STATIONS.length}
                </span>
              </div>
            </div>

            <div className="overflow-hidden rounded-md border border-border bg-card">
              <div className="max-h-[640px] overflow-y-auto overflow-x-auto">
                <table className="w-full text-left text-sm text-foreground">
                  <thead className="sticky top-0 z-10 border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3.5">#</th>
                      <th className="px-5 py-3.5">Zeon Station Location</th>
                      <th className="px-5 py-3.5">District / Cluster</th>
                      <th className="px-5 py-3.5">Max Output</th>
                      <th className="px-5 py-3.5">Connectors</th>
                      <th className="px-5 py-3.5 text-right">Official Listing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-sans">
                    {filteredZeon.map((st, idx) => (
                      <tr key={st.id} className="transition-colors hover:bg-muted/30">
                        <td className="px-5 py-3 font-mono text-xs text-muted-foreground">{idx + 1}</td>
                        <td className="px-5 py-3">
                          <div className="font-medium text-foreground">{st.name}</div>
                          <div className="text-xs text-muted-foreground font-mono">{st.id}</div>
                        </td>
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center gap-1.5 rounded bg-muted px-2 py-0.5 text-xs text-foreground">
                            <MapPin className="size-3 text-moss" />
                            {st.town}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <span className="font-semibold text-moss">{st.kw} kW</span>
                        </td>
                        <td className="px-5 py-3 text-xs text-muted-foreground">
                          {st.connectors.map((c) => `${c.count}x ${c.type}`).join(", ")}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <a
                            href={st.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-moss hover:underline"
                          >
                            Zeon App Link
                            <ChevronRight className="size-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* Tab 2: District Distribution */}
        {activeTab === "districts" && (
          <section className="space-y-6">
            <div className="rounded-md border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <Sparkles className="size-6 text-moss" />
                <div>
                  <h2 className="text-lg font-semibold text-foreground">
                    Tamil Nadu EV Public Infrastructure Registry
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Sourced from Ministry of Heavy Industries (MHI) and Bureau of Energy Efficiency (BEE) data.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {TN_REGIONS.map((region) => (
                  <div
                    key={region.id}
                    className="flex items-center justify-between rounded-md border border-border bg-muted/20 p-4 transition-colors hover:border-moss"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{region.icon}</span>
                      <div>
                        <h3 className="text-sm font-semibold text-foreground">{region.name}</h3>
                        <p className="text-xs text-muted-foreground">Public Fast & AC Points</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xl font-bold text-moss">
                        {region.totalStations}
                      </span>
                      <p className="label-mono text-muted-foreground">Stations</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Highway Corridor Overview */}
            <div className="rounded-md border border-border bg-card p-6">
              <h3 className="text-base font-semibold text-foreground">Key EV Travel Arteries</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Major highway corridors equipped with multi-brand charging hubs:
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-md border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">NH 32 & NH 38 Corridor</span>
                    <span className="rounded bg-muted px-2 py-0.5 text-xs text-moss font-medium">
                      Chennai → Madurai
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Primary route through Chengalpattu, Tindivanam, Villupuram, Perambalur and Trichy.
                  </p>
                </div>

                <div className="rounded-md border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">NH 44 North-South Highway</span>
                    <span className="rounded bg-muted px-2 py-0.5 text-xs text-moss font-medium">
                      Hosur → Kanyakumari
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Connects Bangalore/Hosur via Dharmapuri, Salem, Namakkal, Dindigul, and Madurai.
                  </p>
                </div>

                <div className="rounded-md border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">NH 544 Kongu Expressway</span>
                    <span className="rounded bg-muted px-2 py-0.5 text-xs text-moss font-medium">
                      Salem → Kochi
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Industrial & tourism corridor via Sankari, Erode, Tiruppur, Coimbatore & Walayar.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Tab 3: Supabase Sync & SQL Schema */}
        {activeTab === "database" && (
          <section className="space-y-6">
            <div className="rounded-md border border-border bg-card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-foreground">Supabase Realtime Telemetry</h3>
                  <p className="text-xs text-muted-foreground">
                    Direct integration with Postgres table `station_status` for live multi-user sync.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`size-2.5 rounded-full ${
                      supabase ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
                    }`}
                  />
                  <span className="text-xs font-mono text-muted-foreground">
                    {supabase ? "Connected to Supabase" : "Mock Realtime Mode"}
                  </span>
                </div>
              </div>

              <div className="mt-6 rounded-md border border-border bg-muted/30 p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="label-mono text-muted-foreground">SQL Migration Script</span>
                  <span className="text-xs text-muted-foreground font-mono">public.station_status</span>
                </div>
                <pre className="overflow-x-auto rounded bg-card border border-border p-3 text-xs font-mono text-foreground">
{`-- Create availability tracking schema
CREATE TABLE IF NOT EXISTS public.station_status (
  station_id text PRIMARY KEY,
  status text NOT NULL CHECK (status IN ('available', 'occupied', 'offline', 'unknown')),
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Supabase Realtime replication
ALTER PUBLICATION supabase_realtime ADD TABLE public.station_status;

-- Enable Row Level Security
ALTER TABLE public.station_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public Read" ON public.station_status FOR SELECT USING (true);
CREATE POLICY "Authenticated Update" ON public.station_status FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Service Role Full Access" ON public.station_status FOR ALL TO service_role USING (true);`}
                </pre>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer in ChargeMate theme */}
      <footer className="mt-auto border-t border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 px-5 py-6 text-xs text-muted-foreground md:px-8">
          <span>ChargeMate Operations & Telemetry Console · Tamil Nadu</span>
          <span>Aligned with BEE, MHI and Tamil Nadu EV Policy</span>
        </div>
      </footer>

      {/* Modal: Add Station in ChargeMate theme */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-md border border-border bg-card p-6 shadow-xl">
            <h3 className="text-base font-semibold text-foreground">Add EV Charging Station</h3>
            <p className="text-xs text-muted-foreground">Register a new charging hub to the ChargeMate directory.</p>

            <form onSubmit={handleAddStation} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-foreground">Station Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Trichy Junction Fast Bay"
                  value={newStation.name}
                  onChange={(e) => setNewStation({ ...newStation, name: e.target.value })}
                  className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-moss focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground">District / Town</label>
                  <select
                    value={newStation.town}
                    onChange={(e) => setNewStation({ ...newStation, town: e.target.value })}
                    className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-moss focus:outline-none"
                  >
                    <option value="Chennai">Chennai</option>
                    <option value="Chengalpattu">Chengalpattu</option>
                    <option value="Tindivanam">Tindivanam</option>
                    <option value="Villupuram">Villupuram</option>
                    <option value="Perambalur">Perambalur</option>
                    <option value="Tiruchirappalli">Tiruchirappalli</option>
                    <option value="Melur">Melur</option>
                    <option value="Madurai">Madurai</option>
                    <option value="Coimbatore">Coimbatore</option>
                    <option value="Salem">Salem</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground">Network Operator</label>
                  <select
                    value={newStation.brand}
                    onChange={(e) => setNewStation({ ...newStation, brand: e.target.value })}
                    className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-moss focus:outline-none"
                  >
                    {BRANDS.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-foreground">Max Power (kW)</label>
                  <input
                    type="number"
                    value={newStation.kw}
                    onChange={(e) => setNewStation({ ...newStation, kw: Number(e.target.value) })}
                    className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-moss focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground">Detour from Highway (km)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={newStation.detourKm}
                    onChange={(e) => setNewStation({ ...newStation, detourKm: Number(e.target.value) })}
                    className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-moss focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="border-border text-foreground hover:bg-muted"
                >
                  Cancel
                </Button>
                <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90">
                  Save Station
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ChargeMateAdmin;
