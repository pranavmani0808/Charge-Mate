import { Link } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { LocationPermissionBanner } from "./LocationPermissionBanner";
export function Wordmark() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2 text-foreground">
      <span className="grid size-7 place-items-center rounded-sm bg-primary text-lime">
        <Zap className="size-4" fill="currentColor" />
      </span>
      <span className="text-lg font-semibold">ChargeMate</span>
    </Link>
  );
}
const nav = [
  { to: "/", label: "Explore" },
  { to: "/stations", label: "Stations" },
  { to: "/planner", label: "Trip planner", search: { from: "Chennai", to: "Madurai" } },
  { to: "/partners", label: "Partners" },
  { to: "/settings", label: "Settings" },
] as const;
export function SiteHeader() {
  return (
    <header className="border-b border-border bg-card">
      <LocationPermissionBanner />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 px-5 pt-4 md:h-16 md:flex-nowrap md:px-8 md:pt-0">
        <Wordmark />
        <nav className="order-3 mt-3 flex w-full items-center justify-between gap-2 md:order-none md:mt-0 md:w-auto md:gap-5 lg:gap-7">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              {...("search" in n ? { search: n.search } : {})}
              activeOptions={{ exact: true, includeSearch: false }}
              className="whitespace-nowrap border-b-2 border-transparent py-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground data-[status=active]:border-moss data-[status=active]:text-foreground md:py-5 md:text-sm"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <span className="label-mono flex shrink-0 items-center gap-1.5 text-muted-foreground">
          <span className="size-1.5 rounded-full bg-moss" />
          Design preview
        </span>
      </div>
    </header>
  );
}
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-3 px-5 py-6 text-xs text-muted-foreground md:px-8">
        <span>ChargeMate · Tamil Nadu</span>
        <span>
          Station data: Open Charge Map, CC BY 4.0, Bureau of Energy Efficiency (BEE) list to 26 Oct 2025, and{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">
            © OpenStreetMap contributors
          </a>
          , ODbL. Live availability comes only from connected networks.
        </span>
      </div>
    </footer>
  );
}
