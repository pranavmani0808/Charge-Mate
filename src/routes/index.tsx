import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SearchForm } from "@/components/SearchForm";
import { BRANDS, CORRIDOR } from "@/lib/demo-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ChargeMate — Find the right EV charger along your Tamil Nadu journey" },
      { name: "description", content: "Multi-brand EV charger discovery and route planning across Tamil Nadu. Design preview with demo data." },
      { property: "og:title", content: "ChargeMate — EV charging along your route" },
      { property: "og:description", content: "Plan Tamil Nadu road trips with multi-brand charger discovery. Design preview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const steps = [
  ["01", "Set your trip", "Origin and destination — city, landmark or address."],
  ["02", "Filter what fits your car", "Connector, power tier, brand and opening hours."],
  ["03", "Pick a stop", "Compare detour, indicative price and amenities in one list."],
];

function Index() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 md:px-6">
        <section className="grid gap-10 py-12 md:py-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="flex flex-col justify-center">
            <p className="label-mono mb-5 flex items-center gap-2 text-moss"><span className="size-1.5 bg-lime" /> Tamil Nadu · Multi-brand</p>
            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
              The right charger,<br />right where your<br />journey needs it.
            </h1>
            <p className="mt-5 max-w-md text-[17px] leading-relaxed text-muted-foreground">
              ChargeMate brings stations from every major network onto one route — so you plan stops, not apps.
            </p>
          </div>
          <div className="flex flex-col justify-center">
            <SearchForm />
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>Try:</span>
              <Link to="/planner" search={{ from: "Chennai", to: "Madurai" }} className="underline-offset-4 hover:text-foreground hover:underline">Chennai → Madurai</Link>
              <Link to="/planner" search={{ from: "Madurai", to: "Chennai" }} className="underline-offset-4 hover:text-foreground hover:underline">Madurai → Chennai</Link>
              <Link to="/planner" search={{ from: "Coimbatore", to: "Ooty" }} className="underline-offset-4 hover:text-foreground hover:underline">Coimbatore → Ooty</Link>
            </div>
          </div>
        </section>

        <section className="grid border-y border-border md:grid-cols-3">
          {steps.map(([n, t, d], i) => (
            <div key={n} className={`py-6 md:px-6 ${i ? "border-t border-border md:border-l md:border-t-0" : "md:pl-0"}`}>
              <span className="label-mono text-muted-foreground">{n}</span>
              <h3 className="mt-2 font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-8 py-12 md:grid-cols-[1fr_2fr]">
          <div>
            <p className="label-mono text-muted-foreground">Featured corridor</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{CORRIDOR.from} → {CORRIDOR.to}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{CORRIDOR.via} · ~{CORRIDOR.distanceKm} km · {CORRIDOR.driveTime} (illustrative)</p>
          </div>
          <div>
            <p className="label-mono text-muted-foreground">Networks shown in this preview</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {BRANDS.map((b) => <li key={b} className="border border-border px-3 py-1.5 text-sm">{b}</li>)}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">Brand names are used as sample entries. Station details and availability in this preview are demo data, not verified or live.</p>
          </div>
        </section>
      </main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-6 text-xs text-muted-foreground md:flex-row md:px-6">
          <span>ChargeMate · Design preview</span>
          <span>All stations, prices and availability are sample data.</span>
        </div>
      </footer>
    </div>
  );
}
