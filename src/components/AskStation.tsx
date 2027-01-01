import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Check, Hand, Phone } from "lucide-react";
import { useState, type FormEvent } from "react";
import { SignIn } from "@/components/SignIn";
import { StaffStatus } from "@/components/StaffStatus";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/account";
import { askStation, isAdmin, myDetails, type DriverDetails } from "@/lib/account-data";
import { EV_PROFILES, type Station } from "@/lib/demo-data";
import { logInterest, useStationLive, type StationLive } from "@/lib/station-live";
import { supabase } from "@/lib/supabase";
import { useUserSettings } from "@/lib/UserSettingsProvider";

const SOON = [
  [30, "In 30 minutes"],
  [60, "In 1 hour"],
  [120, "In 2 hours"],
  [180, "In 3 hours"],
  [300, "In 5 hours"],
] as const;

/** What the staff say, and a way to ask them, or to say you would if they were here. */
export function AskStation({ station }: { station: Station }) {
  const live = useStationLive().get(station.id);
  if (!supabase) return null;
  return (
    <section
      id="ask"
      aria-label="Ask the station"
      className="rounded-lg border border-border bg-card p-5"
    >
      {live ? <Ask station={station} live={live} /> : <Want station={station} />}
    </section>
  );
}

function Want({ station }: { station: Station }) {
  const [state, setState] = useState<"idle" | "saving" | "done" | "failed">("idle");
  return (
    <>
      <h2 className="font-semibold">Ask before you drive</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Nobody from this station is on ChargeMate yet, so you cannot ask them here. Tell us you want
        to charge here, and we will show the station how many drivers said so.
      </p>
      {state === "done" ? (
        <p role="status" className="mt-4 flex items-center gap-2 text-sm font-medium">
          <Check className="size-4 text-moss" /> Counted. This does not tell the station you are
          coming.
        </p>
      ) : (
        <Button
          variant="outline"
          className="mt-4"
          disabled={state === "saving"}
          onClick={async () => {
            setState("saving");
            setState((await logInterest(station.id, "want")) ? "done" : "failed");
          }}
        >
          <Hand /> I want to charge here
        </Button>
      )}
      {state === "failed" && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          That was not counted. Try again in a minute.
        </p>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        Is this your station?{" "}
        <Link to="/owner" search={{ station: station.id }} className="underline">
          Manage it for free
        </Link>
      </p>
    </>
  );
}

function Ask({ station, live }: { station: Station; live: StationLive }) {
  const account = useAccount();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  return (
    <>
      <h2 className="font-semibold">Ask before you drive</h2>
      <div className="mt-3">
        <StaffStatus live={live} />
        {!live.state && (
          <p className="text-xs text-muted-foreground">The staff have not set a status yet.</p>
        )}
      </div>
      {sent ? (
        <p role="status" className="mt-4 rounded-md bg-accent p-3 text-sm">
          Sent to the station. Their answer will show in{" "}
          <Link to="/account" className="font-medium underline">
            your account
          </Link>
          . This holds no slot, so keep a second charger in mind until they answer.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {!open && (
            <Button variant="lime" onClick={() => setOpen(true)}>
              <Hand /> Tell them you are coming
            </Button>
          )}
          {live.phone && (
            <Button asChild variant="outline">
              <a href={`tel:${live.phone.replace(/[^+\d]/g, "")}`}>
                <Phone /> Call {live.phone}
              </a>
            </Button>
          )}
        </div>
      )}
      {open && !sent && (
        <div className="mt-4">
          {account.state === "signed-in" ? (
            <AskWithDetails
              userId={account.user.id}
              station={station}
              onSent={() => setSent(true)}
              onClose={() => setOpen(false)}
            />
          ) : (
            <SignIn
              title="Sign in to ask the station"
              text="The station answers in your ChargeMate account."
            />
          )}
        </div>
      )}
    </>
  );
}

type AskProps = { station: Station; onSent: () => void; onClose: () => void };

/** Waits for the saved details, so the form opens already filled in. */
function AskWithDetails({ userId, ...props }: AskProps & { userId: string }) {
  const details = useQuery({ queryKey: ["my-details", userId], queryFn: myDetails });
  const admin = useQuery({ queryKey: ["is-admin", userId], queryFn: isAdmin });
  if (admin.data)
    return (
      <p className="text-sm text-muted-foreground">
        This is the admin account, which cannot book. Use another email to book as a driver.
      </p>
    );
  if (details.isPending || admin.isPending)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading your details
      </p>
    );
  return <AskForm {...props} details={details.data ?? null} />;
}

function AskForm({
  station,
  details,
  onSent,
  onClose,
}: {
  details: DriverDetails | null;
  station: Station;
  onSent: () => void;
  onClose: () => void;
}) {
  const { settings } = useUserSettings();
  const car = EV_PROFILES.find((p) => p.id === settings.defaultEvModel);
  const plugs = [...new Set(station.connectors.map((c) => c.type))];
  const [minutes, setMinutes] = useState("60");
  const client = useQueryClient();
  const ask = useMutation({
    mutationFn: askStation,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["my-requests"] });
      onSent();
    },
  });

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    const arrive =
      minutes === "pick" ? new Date(text("at")) : new Date(Date.now() + Number(minutes) * 60_000);
    ask.mutate({
      station_id: station.id,
      station_name: station.name.slice(0, 200),
      car: text("car"),
      connector: text("connector"),
      arrive_at: arrive.toISOString(),
      phone: text("phone") || null,
    });
  };
  // datetime-local wants the rider's own clock, without a zone
  const local = (t: number) =>
    new Date(t - new Date(t).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

  return (
    <form onSubmit={submit} className="space-y-4 border-t border-border pt-4">
      <label className="block text-sm font-medium">
        When will you arrive?
        <select
          className="field-input mt-2"
          value={minutes}
          onChange={(e) => setMinutes(e.target.value)}
        >
          {SOON.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
          <option value="pick">Choose a day and time</option>
        </select>
      </label>
      {minutes === "pick" && (
        <label className="block text-sm font-medium">
          Day and time
          <input
            name="at"
            type="datetime-local"
            required
            min={local(Date.now())}
            max={local(Date.now() + 6.9 * 24 * 3600_000)}
            className="field-input mt-2"
          />
        </label>
      )}
      <label className="block text-sm font-medium">
        Your car
        <input
          name="car"
          maxLength={60}
          defaultValue={details?.car ?? (car && car.id !== "custom" ? car.name : "")}
          className="field-input mt-2"
        />
      </label>
      {plugs.length > 0 && (
        <label className="block text-sm font-medium">
          Connector
          <select
            name="connector"
            defaultValue={
              plugs.includes(settings.chargingPortType) ? settings.chargingPortType : plugs[0]
            }
            className="field-input mt-2"
          >
            {plugs.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
      )}
      <label className="block text-sm font-medium">
        Phone <span className="font-normal text-muted-foreground">(optional)</span>
        <input
          name="phone"
          type="tel"
          autoComplete="tel"
          defaultValue={details?.phone ?? ""}
          pattern="\+?[0-9 \(\)\-]{7,20}"
          title="7 to 20 digits"
          className="field-input mt-2"
        />
        <span className="mt-1.5 block text-xs font-normal text-muted-foreground">
          Only this station sees your phone, until a day after you arrive.
        </span>
      </label>
      {ask.error && (
        <p role="alert" className="text-sm text-destructive">
          {ask.error.message}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" variant="lime" disabled={ask.isPending}>
          {ask.isPending ? "Sending…" : "Send to the station"}
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
