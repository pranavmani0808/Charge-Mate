import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, CircleCheck } from "lucide-react";
import plaza from "@/assets/charging-plaza.jpg";
import { PartnerForm } from "@/components/PartnerForm";
import { pageMeta } from "@/lib/discovery";

export const Route = createFileRoute("/partners")({
  head: () =>
    pageMeta(
      "Partners",
      "List charging stations, connect a charging network, plan fleet charging or ask about station data with ChargeMate in Tamil Nadu.",
    ),
  component: Partners,
});

const OFFERS = [
  {
    title: "Charging networks",
    detail: "Start with a spreadsheet of your sites. An OCPI 2.2.1 connection is in testing.",
  },
  {
    title: "Station owners",
    detail: "Add your site, or correct its connectors, power and opening hours.",
  },
  {
    title: "Fleets and developers",
    detail: "Share your routes or data needs. The station data API is still in development.",
  },
];

function Partners() {
  return (
    <main className="mx-auto grid w-full max-w-7xl items-start gap-8 px-5 pb-16 pt-9 md:px-8 md:pt-12 lg:grid-cols-[5fr_7fr] lg:gap-12">
      <div>
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-moss">
          <Building2 className="size-3.5" />
          For partners
        </div>
        <h1 className="text-balance text-3xl font-semibold leading-tight md:text-4xl">
          Put your chargers on the route.
        </h1>
        <p className="mt-3 text-sm text-muted-foreground md:text-base">
          Run a charging network, own a station or manage a fleet in Tamil Nadu? Tell us what you
          have, and what you want drivers to find.
        </p>
        <p className="mt-3 text-sm">
          Own one station?{" "}
          <Link to="/for-stations" className="font-medium underline">
            See what you get
          </Link>
        </p>
        <section
          aria-labelledby="partner-offers"
          className="mt-7 rounded-lg bg-primary p-3 text-primary-foreground"
        >
          <img
            src={plaza}
            alt="An electric car charging at a roadside station lined with palm trees"
            width={1536}
            height={1024}
            className="aspect-[16/9] w-full rounded-md object-cover"
          />
          <div className="px-2 pb-3 pt-5">
            <h2 id="partner-offers" className="font-semibold">
              Where we can start
            </h2>
            <ul className="mt-4 space-y-4">
              {OFFERS.map((offer) => (
                <li key={offer.title} className="flex gap-3 text-sm">
                  <CircleCheck className="mt-0.5 size-4 shrink-0 text-lime" />
                  <div>
                    <p className="font-medium">{offer.title}</p>
                    <p className="mt-0.5 text-primary-foreground/75">{offer.detail}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
      <PartnerForm />
    </main>
  );
}
