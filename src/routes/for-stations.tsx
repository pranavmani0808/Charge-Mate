import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, CarFront, Phone, ToggleRight, type LucideIcon } from "lucide-react";
import plaza from "@/assets/charging-plaza.jpg";
import { PartnerForm } from "@/components/PartnerForm";
import { Button } from "@/components/ui/button";
import { ALL_DIRECTORY_STATIONS } from "@/lib/demo-data";
import { pageMeta } from "@/lib/discovery";

export const Route = createFileRoute("/for-stations")({
  head: () =>
    pageMeta(
      "For station owners",
      "Run an EV charging station in Tamil Nadu? Tell drivers it is working, see who is coming and answer them, free on ChargeMate.",
    ),
  component: ForStations,
});

// Only what works today. Nothing here books a slot, takes money or promises more drivers.
const GAINS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: ToggleRight,
    title: "Say it is working, in one tap",
    text: "Drivers see “working and free”, “busy” or “not working” on your station, with the time you said it. If you say it is not working, trip plans skip you until you change it.",
  },
  {
    icon: CarFront,
    title: "Know who is coming",
    text: "A driver sends their arrival time, car and connector before they set off. You answer: come, busy or not working.",
  },
  {
    icon: Phone,
    title: "Get the call, not the complaint",
    text: "Add a phone number if you want one. Drivers can ring you before they turn off the highway.",
  },
  {
    icon: BarChart3,
    title: "See the drivers we send",
    text: "Count how many opened directions to you, saved a trip with a stop at your station, or told you they are coming.",
  },
];

const STEPS = [
  ["Find your station", "Sign in with your email and pick it from the list."],
  [
    "We check it is yours",
    "We may call the number you give. Nobody else can speak for your station.",
  ],
  [
    "Tap your status",
    "Works on any phone. Keep the page open at the counter to see drivers coming.",
  ],
] as const;

function ForStations() {
  const listed = ALL_DIRECTORY_STATIONS.filter((s) => s.state === "Tamil Nadu").length;
  return (
    <main className="mx-auto w-full max-w-7xl px-5 pb-16 pt-9 md:px-8 md:pt-12">
      <section className="grid items-center gap-8 lg:grid-cols-[6fr_5fr] lg:gap-12">
        <div>
          <p className="text-sm font-medium text-moss">For station owners</p>
          <h1 className="mt-3 text-balance text-3xl font-semibold leading-tight md:text-5xl">
            Drivers pass chargers they are not sure about.
          </h1>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Tell them yours is working. ChargeMate lists {listed} checked stations in Tamil Nadu,
            and yours may already be one of them. Managing it is free.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="lime" className="h-11 px-6">
              <Link to="/owner">
                Manage your station <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-11 px-6">
              <a href="#contact">Talk to us first</a>
            </Button>
          </div>
        </div>
        <img
          src={plaza}
          alt="An electric car charging at a roadside station lined with palm trees"
          width={1536}
          height={1024}
          className="aspect-[3/2] w-full rounded-lg object-cover"
        />
      </section>

      <section aria-labelledby="gains" className="mt-14 border-t border-border pt-8">
        <h2 id="gains" className="text-2xl font-semibold">
          What you get today
        </h2>
        <ul className="mt-6 grid gap-x-10 gap-y-7 sm:grid-cols-2">
          {GAINS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-accent text-moss">
                <Icon className="size-5" />
              </span>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14 grid gap-8 rounded-lg bg-primary p-6 text-primary-foreground md:grid-cols-[2fr_3fr] md:p-9">
        <div>
          <h2 className="text-2xl font-semibold">How to start</h2>
          <p className="mt-3 text-sm text-primary-foreground/75">
            To be clear: ChargeMate is new. We do not book slots, take payments or promise a number
            of drivers. Your numbers page shows what really happened.
          </p>
        </div>
        <ol className="space-y-5">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-lime font-mono text-sm text-lime-foreground">
                {i + 1}
              </span>
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-0.5 text-sm text-primary-foreground/75">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="contact" className="mt-14 grid scroll-mt-4 gap-8 lg:grid-cols-[2fr_3fr]">
        <div>
          <h2 className="text-2xl font-semibold">Talk to us</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            Station not in the list, wrong details or a question? Write to us and we will reply by
            email.
          </p>
          <p className="mt-4 text-sm">
            Run many sites or a network?{" "}
            <Link to="/partners" className="font-medium underline">
              See partners
            </Link>
          </p>
        </div>
        <PartnerForm topic="station" />
      </section>
    </main>
  );
}
