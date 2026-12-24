import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import {
  Building2,
  Check,
  CircleCheck,
  Code,
  Cpu,
  MapPin,
  MessageSquare,
  Network,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import plaza from "@/assets/charging-plaza.jpg";
import { Button } from "@/components/ui/button";
import { pageMeta } from "@/lib/discovery";
import {
  partnerEnquirySchema,
  submitPartnerEnquiry,
  type PartnerEnquiry,
  type PartnerInterest,
} from "@/lib/partner-enquiry";

export const Route = createFileRoute("/partners")({
  head: () =>
    pageMeta(
      "Partners",
      "List charging stations, connect a charging network, plan fleet charging or ask about station data with ChargeMate in Tamil Nadu.",
    ),
  component: Partners,
});

const INTERESTS: { value: PartnerInterest; label: string; icon: LucideIcon; prompt: string }[] = [
  {
    value: "network",
    label: "Connect a network",
    icon: Network,
    prompt: "How many sites do you run, in which districts, and do you support OCPI?",
  },
  {
    value: "station",
    label: "Add or correct a station",
    icon: MapPin,
    prompt: "Where is the station, and which connectors, power and opening hours does it have?",
  },
  {
    value: "fleet",
    label: "Charge a fleet",
    icon: Truck,
    prompt: "How many vehicles do you run, on which routes, and where do they charge today?",
  },
  {
    value: "api",
    label: "Use station data",
    icon: Code,
    prompt: "What are you building, and which station details does it need?",
  },
  {
    value: "equipment",
    label: "Hardware or software",
    icon: Cpu,
    prompt: "What do you make, and who uses it at charging sites today?",
  },
  {
    value: "other",
    label: "Another idea",
    icon: MessageSquare,
    prompt: "What do you have in mind?",
  },
];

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

const EMPTY: PartnerEnquiry = {
  interest: "network",
  name: "",
  company: "",
  email: "",
  phone: "",
  message: "",
};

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

function PartnerForm() {
  const [result, setResult] = useState<"idle" | "sent" | "failed">("idle");
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PartnerEnquiry>({
    resolver: zodResolver(partnerEnquirySchema),
    defaultValues: EMPTY,
  });
  const interest = watch("interest");
  const prompt = INTERESTS.find((item) => item.value === interest)?.prompt;

  const onSubmit = async (enquiry: PartnerEnquiry) => {
    setResult("idle");
    const saved = await submitPartnerEnquiry(enquiry);
    if (saved) reset(EMPTY);
    setResult(saved ? "sent" : "failed");
  };

  if (result === "sent") {
    return (
      <section role="status" className="rounded-lg border border-border bg-card p-6 md:p-8">
        <span className="grid size-9 place-items-center rounded-md bg-accent text-accent-foreground">
          <Check className="size-5" />
        </span>
        <h2 className="mt-4 text-xl font-semibold">Your enquiry was sent</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          We will reply to the email address you gave.
        </p>
        <Button variant="outline" className="mt-6" onClick={() => setResult("idle")}>
          Send another enquiry
        </Button>
      </section>
    );
  }

  const describe = (name: keyof PartnerEnquiry) => ({
    id: `partner-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `partner-${name}-error` : undefined,
  });

  return (
    <section
      aria-labelledby="partner-form-title"
      className="rounded-lg border border-border bg-card p-5 md:p-7"
    >
      <h2 id="partner-form-title" className="text-xl font-semibold">
        Start a conversation
      </h2>
      <p className="mt-1 border-b border-border pb-5 text-sm text-muted-foreground">
        Choose a topic, then tell us how to reach you.
      </p>
      {/* method="post" keeps contact details out of the URL if the page is not yet interactive. */}
      <form method="post" noValidate onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-5">
        <fieldset>
          <legend className="text-sm font-medium">What would you like to do?</legend>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {INTERESTS.map(({ value, label, icon: Icon }) => (
              <label
                key={value}
                className="group flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border border-border bg-background px-3 text-sm font-medium transition-colors hover:border-moss has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring"
              >
                <input type="radio" value={value} className="sr-only" {...register("interest")} />
                <Icon className="size-4 shrink-0 text-moss group-has-[:checked]:text-lime" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="name" label="Your name" error={errors.name?.message}>
            <input
              className="field-input"
              autoComplete="name"
              required
              {...describe("name")}
              {...register("name")}
            />
          </Field>
          <Field name="company" label="Company" optional error={errors.company?.message}>
            <input
              className="field-input"
              autoComplete="organization"
              {...describe("company")}
              {...register("company")}
            />
          </Field>
          <Field name="email" label="Email" error={errors.email?.message}>
            <input
              type="email"
              className="field-input"
              autoComplete="email"
              required
              {...describe("email")}
              {...register("email")}
            />
          </Field>
          <Field name="phone" label="Phone" optional error={errors.phone?.message}>
            <input
              type="tel"
              className="field-input"
              autoComplete="tel"
              {...describe("phone")}
              {...register("phone")}
            />
          </Field>
        </div>
        <Field name="message" label="Message" error={errors.message?.message}>
          <textarea
            rows={5}
            className="field-input h-auto min-h-32 resize-y py-2.5"
            placeholder={prompt}
            required
            {...describe("message")}
            {...register("message")}
          />
        </Field>
        {result === "failed" && (
          <p role="alert" className="rounded-md border border-destructive p-3 text-sm">
            Your enquiry was not sent. Everything you typed is still here, so please try again in a
            few minutes.
          </p>
        )}
        <Button type="submit" disabled={isSubmitting} className="h-11 w-full px-6 sm:w-auto">
          {isSubmitting ? "Sending…" : "Send enquiry"}
        </Button>
      </form>
    </section>
  );
}

function Field({
  name,
  label,
  optional,
  error,
  children,
}: {
  name: keyof PartnerEnquiry;
  label: string;
  optional?: boolean;
  error: string | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`partner-${name}`} className="mb-2 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      {children}
      {error && (
        <p id={`partner-${name}-error`} className="mt-1.5 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
