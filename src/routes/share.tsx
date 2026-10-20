import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Clock, Plug, IndianRupee, CalendarCheck } from "lucide-react";

export const Route = createFileRoute("/share")({
  head: () => ({
    meta: [
      { title: "Share a home charger — ChargeMate (coming later)" },
      {
        name: "description",
        content:
          "A future ChargeMate feature letting home charger owners list their charger with consent, time slots and pricing.",
      },
      { property: "og:title", content: "Share a home charger — ChargeMate" },
      {
        property: "og:description",
        content: "Coming later: list your home EV charger on your own terms.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Share,
});

const items = [
  {
    icon: ShieldCheck,
    t: "Consent first",
    d: "Only the owner can list a charger, and can pause or remove it at any time.",
  },
  {
    icon: Clock,
    t: "Your time slots",
    d: "Choose the hours guests may charge — weekday evenings, weekends, or by request.",
  },
  {
    icon: Plug,
    t: "Connector & power",
    d: "Describe the socket and output, e.g. Type 2 at 7.4 kW, so drivers know what to expect.",
  },
  {
    icon: IndianRupee,
    t: "Your pricing",
    d: "Set a per-kWh or per-session rate. Payment handling will be added later.",
  },
  {
    icon: CalendarCheck,
    t: "Booking, later",
    d: "Requests and confirmations will arrive in a future release.",
  },
];

function Share() {
  return (
    <div className="min-h-screen">
      <main className="mx-auto w-full max-w-5xl px-4 py-9 md:px-6 md:py-10">
        <span className="label-mono inline-block border border-warn px-2 py-1 text-foreground">
          Coming later · Not yet available
        </span>
        <h1 className="mt-5 max-w-2xl text-3xl font-semibold md:text-4xl">
          Share a home charger with drivers passing through.
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          A home charger should only be shared with its owner's explicit consent. Owners will choose
          access, time slots and terms; listing and booking are not available in this preview.
        </p>

        <div className="mt-10 grid border-t border-border md:grid-cols-2">
          {items.map(({ icon: I, t, d }) => (
            <div
              key={t}
              className="flex gap-4 border-b border-border py-6 md:odd:pr-8 md:even:border-l md:even:pl-8"
            >
              <I className="mt-0.5 size-5 shrink-0 text-moss" />
              <div>
                <h3 className="font-semibold">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 border border-border bg-card p-6 opacity-80">
          <p className="label-mono text-muted-foreground">Listing form preview</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {["Connector", "Power (kW)", "Price / kWh"].map((l) => (
              <div key={l}>
                <div className="text-xs text-muted-foreground">{l}</div>
                <div className="mt-1 h-10 border border-dashed border-input" />
              </div>
            ))}
          </div>
          <Button disabled variant="secondary" className="mt-5">
            List my charger — coming later
          </Button>
        </div>
        <Link
          to="/"
          className="mt-8 inline-block text-sm underline underline-offset-4 hover:text-moss"
        >
          ← Back to search
        </Link>
      </main>
    </div>
  );
}
