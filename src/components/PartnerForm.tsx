import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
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
import { Button } from "@/components/ui/button";
import {
  partnerEnquirySchema,
  submitPartnerEnquiry,
  type PartnerEnquiry,
  type PartnerInterest,
} from "@/lib/partner-enquiry";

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

const EMPTY: PartnerEnquiry = {
  interest: "network",
  name: "",
  company: "",
  email: "",
  phone: "",
  message: "",
};

/** With a topic, the form is for that one audience and the topic choice is left out. */
export function PartnerForm({ topic }: { topic?: PartnerInterest }) {
  const [result, setResult] = useState<"idle" | "sent" | "failed">("idle");
  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PartnerEnquiry>({
    resolver: zodResolver(partnerEnquirySchema),
    defaultValues: { ...EMPTY, interest: topic ?? EMPTY.interest },
  });
  const interest = watch("interest");
  const prompt = INTERESTS.find((item) => item.value === interest)?.prompt;

  const onSubmit = async (enquiry: PartnerEnquiry) => {
    setResult("idle");
    const saved = await submitPartnerEnquiry(enquiry);
    if (saved) reset();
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
        {topic ? "Tell us how to reach you." : "Choose a topic, then tell us how to reach you."}
      </p>
      {/* method="post" keeps contact details out of the URL if the page is not yet interactive. */}
      <form method="post" noValidate onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-5">
        {!topic && (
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
        )}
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
