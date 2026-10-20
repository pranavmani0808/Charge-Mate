import { Link } from "@tanstack/react-router";

export function Wordmark() {
  return (
    <Link to="/" className="flex items-center gap-2 text-foreground">
      <span className="grid size-6 place-items-center bg-primary text-lime">
        <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor"><path d="M9.5 1 3 9h4l-1 6 6.5-8h-4z" /></svg>
      </span>
      <span className="text-[17px] font-semibold tracking-tight">ChargeMate</span>
    </Link>
  );
}

const nav = [
  { to: "/", label: "Explore" },
  { to: "/planner", label: "Route Planner", search: { from: "Chennai", to: "Madurai" } },
  { to: "/share", label: "Share a Charger" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:px-6">
        <Wordmark />
        <nav className="flex items-center gap-1 text-sm">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              {...("search" in n ? { search: n.search } : {})}
              activeOptions={{ exact: true, includeSearch: false }}
              className="whitespace-nowrap px-1.5 py-1.5 text-[13px] sm:px-2.5 sm:text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:text-foreground data-[status=active]:underline data-[status=active]:decoration-lime data-[status=active]:decoration-2 data-[status=active]:underline-offset-[6px] max-sm:[&:nth-child(1)]:hidden"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <span className="label-mono hidden border border-border px-2 py-1 text-muted-foreground md:inline">Preview · Demo data</span>
      </div>
    </header>
  );
}
