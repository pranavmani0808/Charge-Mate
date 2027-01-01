import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Phone, Search } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ListState, PageTitle, when } from "@/components/AccountParts";
import { SignIn } from "@/components/SignIn";
import { StaffStatus } from "@/components/StaffStatus";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/account";
import {
  claimStation,
  myClaims,
  replyToRequest,
  setStationPhone,
  setStationState,
  stationById,
  stationNumbers,
  stationRequests,
  withdrawClaim,
  type StationClaim,
  addStationBooking,
  cancelRequest,
  setStationOffer,
} from "@/lib/account-data";
import { ALL_DIRECTORY_STATIONS, type Station } from "@/lib/demo-data";
import { brandLabel, pageMeta } from "@/lib/discovery";
import {
  refreshStationLive,
  STAFF_STATES,
  useStationLive,
  type StaffState,
  type StationLive,
} from "@/lib/station-live";

export const Route = createFileRoute("/owner")({
  validateSearch: (s: Record<string, unknown>): { station?: string } =>
    typeof s["station"] === "string" ? { station: s["station"] } : {},
  head: () =>
    pageMeta(
      "Your station",
      "Station owners: tell drivers if your charger is working or busy, and see who is coming.",
    ),
  component: OwnerPage,
});

function OwnerPage() {
  const { station } = Route.useSearch();
  const account = useAccount();
  const asked = station ? stationById(station) : undefined;
  return (
    <main className="mx-auto w-full max-w-4xl px-5 pb-16 pt-8 md:px-8">
      <PageTitle title="Your station">
        Tell drivers if your charger is working, and answer the ones on their way.
      </PageTitle>
      {account.user ? (
        <Stations userId={account.user.id} asked={asked} />
      ) : (
        <SignIn
          title={asked ? `Manage ${asked.name}` : "Sign in to manage your station"}
          text="Use an email the people at the station can open."
        />
      )}
    </main>
  );
}

function Stations({ userId, asked }: { userId: string; asked: Station | undefined }) {
  const claims = useQuery({
    queryKey: ["my-claims", userId],
    queryFn: () => myClaims(userId),
    refetchInterval: (q) => (q.state.data?.some((c) => c.status === "pending") ? 60_000 : false),
  });
  const approved = claims.data?.filter((c) => c.status === "approved") ?? [];
  const others = claims.data?.filter((c) => c.status !== "approved") ?? [];
  const [adding, setAdding] = useState(false);

  if (!claims.data)
    return (
      <ListState query={claims} empty={null}>
        {null}
      </ListState>
    );
  const isNew = asked && !claims.data.some((c) => c.station_id === asked.id);
  return (
    <div className="space-y-10">
      {approved.map((c) => (
        <Dashboard key={c.id} claim={c} />
      ))}
      {others.map((c) => (
        <Waiting key={c.id} claim={c} />
      ))}
      {adding || isNew || !claims.data.length ? (
        <ClaimForm asked={isNew ? asked : undefined} onDone={() => setAdding(false)} />
      ) : (
        <Button variant="outline" onClick={() => setAdding(true)}>
          Add another station
        </Button>
      )}
    </div>
  );
}

function Waiting({ claim }: { claim: StationClaim }) {
  const client = useQueryClient();
  const withdraw = useMutation({
    mutationFn: withdrawClaim,
    onSettled: () => void client.invalidateQueries({ queryKey: ["my-claims"] }),
  });
  return (
    <section className="rounded-lg border border-border bg-card p-5 text-sm">
      <h2 className="text-lg font-semibold">{claim.station_name}</h2>
      <p className="mt-2 text-muted-foreground">
        {claim.status === "pending"
          ? `Waiting for approval. We check that you run this station, and may call ${claim.phone}. This page changes once it is approved.`
          : "We could not confirm that you run this station. Remove this and send it again with more detail, or write to us."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={withdraw.isPending}
          onClick={() => withdraw.mutate(claim.id)}
        >
          {claim.status === "pending" ? "Withdraw" : "Remove"}
        </Button>
        {claim.status === "rejected" && (
          <Button asChild variant="ghost" size="sm">
            <Link to="/for-stations" hash="contact">
              Write to us
            </Link>
          </Button>
        )}
      </div>
      {withdraw.error && (
        <p role="alert" className="mt-2 text-destructive">
          {withdraw.error.message}
        </p>
      )}
    </section>
  );
}

function Dashboard({ claim }: { claim: StationClaim }) {
  const live = useStationLive().get(claim.station_id);
  const client = useQueryClient();
  const numbers = useQuery({
    queryKey: ["station-numbers", claim.user_id],
    queryFn: stationNumbers,
    refetchInterval: 5 * 60_000,
  });
  const mine = numbers.data?.find((n) => n.station_id === claim.station_id);
  const leave = useMutation({
    mutationFn: withdrawClaim,
    onSuccess: () => {
      void refreshStationLive();
      void client.invalidateQueries({ queryKey: ["my-claims"] });
    },
  });
  return (
    <section aria-label={claim.station_name} className="rounded-lg border border-border bg-card">
      <div className="border-b border-border p-5 md:p-6">
        <h2 className="text-xl font-semibold">{claim.station_name}</h2>
        <Link
          to="/station/$id"
          params={{ id: claim.station_id }}
          className="mt-1 inline-block text-xs text-muted-foreground underline"
        >
          See what drivers see
        </Link>
        <StateButtons stationId={claim.station_id} live={live} />
      </div>
      <OfferForm key={live?.station_id ?? ""} stationId={claim.station_id} live={live} />
      <Arrivals stationId={claim.station_id} name={claim.station_name} />
      <div className="border-b border-border p-5 md:p-6">
        <h3 className="font-semibold">Drivers in the last 30 days</h3>
        {numbers.isError ? (
          <p role="alert" className="mt-3 text-sm">
            Could not load the numbers.
          </p>
        ) : (
          <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {(
              [
                ["directions", "opened directions to you"],
                ["trips", "saved a trip with a stop here"],
                ["requests", "told you they are coming"],
                ["wants", "said they want to charge here"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-xs text-muted-foreground">{label}</dt>
                <dd className="text-2xl font-semibold">
                  {numbers.isPending ? "…" : (mine?.[key] ?? 0)}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <p className="mt-4 text-xs text-muted-foreground">
          These are taps and messages on ChargeMate, not completed charges. We cannot see who
          plugged in.
        </p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4 p-5 md:p-6">
        <PhoneForm stationId={claim.station_id} live={live} />
        <Button
          variant="ghost"
          size="sm"
          disabled={leave.isPending}
          onClick={() =>
            confirm(`Stop managing ${claim.station_name}? Its live status will be removed.`) &&
            leave.mutate(claim.id)
          }
        >
          Stop managing
        </Button>
        {leave.error && (
          <p role="alert" className="w-full text-sm text-destructive">
            {leave.error.message}
          </p>
        )}
      </div>
    </section>
  );
}

const PICKED: Record<StaffState, string> = {
  working: "border-moss bg-moss text-white",
  busy: "border-warn bg-warn text-foreground",
  down: "border-destructive bg-destructive text-destructive-foreground",
};

function StateButtons({ stationId, live }: { stationId: string; live: StationLive | undefined }) {
  const [note, setNote] = useState<string>();
  const text = note ?? live?.note ?? "";
  const set = useMutation({
    mutationFn: (state: StaffState) => setStationState(stationId, state, text),
    onSuccess: async () => {
      await refreshStationLive();
      setNote(undefined);
    },
  });
  return (
    <div className="mt-5">
      <p id={`state-${stationId}`} className="text-sm font-medium">
        How is your charger right now?
      </p>
      <div
        role="group"
        aria-labelledby={`state-${stationId}`}
        className="mt-3 grid gap-2 sm:grid-cols-3"
      >
        {STAFF_STATES.map((s) => {
          const on = live?.state === s.id;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={on}
              disabled={set.isPending}
              onClick={() => set.mutate(s.id)}
              className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-base font-semibold transition-colors disabled:opacity-60 ${on ? PICKED[s.id] : "border-input bg-background hover:bg-accent"}`}
            >
              {on && <Check className="size-5" />}
              {s.label}
            </button>
          );
        })}
      </div>
      <label className="mt-4 block text-sm font-medium">
        Note for drivers <span className="font-normal text-muted-foreground">(optional)</span>
        <input
          className="field-input mt-2"
          maxLength={140}
          placeholder="For example: one of two guns working"
          value={text}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      {note !== undefined && note !== (live?.note ?? "") && (
        <p className="mt-2 text-xs">Tap a status above to publish this note.</p>
      )}
      <div className="mt-4">
        {live?.state ? (
          <StaffStatus live={live} />
        ) : (
          <p className="text-xs text-muted-foreground">Drivers see no live status yet.</p>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Tap again to refresh the time. Drivers stop trusting “free” after 12 hours and “busy”
          after 2.
        </p>
      </div>
      {set.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {set.error.message}
        </p>
      )}
    </div>
  );
}

function Arrivals({ stationId, name }: { stationId: string; name: string }) {
  const client = useQueryClient();
  const requests = useQuery({
    queryKey: ["station-requests", stationId],
    queryFn: () => stationRequests(stationId),
    refetchInterval: 20_000,
    refetchIntervalInBackground: true, // the tab title below is the only alert
  });
  const reply = useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: "ready" | "busy" | "down" }) =>
      replyToRequest(id, answer),
    onSettled: () => void client.invalidateQueries({ queryKey: ["station-requests", stationId] }),
  });
  const remove = useMutation({
    mutationFn: cancelRequest,
    onSettled: () => void client.invalidateQueries({ queryKey: ["station-requests", stationId] }),
  });
  const open = requests.data?.filter((r) => r.status === "waiting").length ?? 0;
  useEffect(() => {
    if (!open) return;
    const before = document.title;
    document.title = `(${open}) Driver waiting: ${name}`;
    return () => {
      document.title = before;
    };
  }, [open, name]);

  return (
    <div className="border-b border-border p-5 md:p-6">
      <h3 className="font-semibold">
        Bookings and arrivals{open > 0 && <span className="text-moss"> · {open} to answer</span>}
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Keep this page open. New drivers show here within 20 seconds. We do not send a message or
        call yet, and ChargeMate cannot lock the charger, so keep it free yourself.
      </p>
      <AddBooking stationId={stationId} name={name} />
      <ListState query={requests} empty="No bookings or arrivals yet.">
        <ul className="mt-4 divide-y divide-border">
          {requests.data?.map((r) => (
            <li key={r.id} className="py-4 text-sm first:pt-0 last:pb-0">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                <p className="font-semibold">
                  {r.car || "A driver"}, {when(r.arrive_at)}
                </p>
                {r.phone && r.status !== "cancelled" && (
                  <a
                    href={`tel:${r.phone.replace(/[^+\d]/g, "")}`}
                    className="inline-flex items-center gap-1.5 font-medium text-moss"
                  >
                    <Phone className="size-4" /> {r.phone}
                  </a>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {r.added_by_station ? "Added by the station" : r.connector}
              </p>
              {r.status === "cancelled" ? (
                <p className="mt-2 text-xs font-medium">
                  {r.added_by_station ? "Removed" : "Cancelled by the driver"}
                </p>
              ) : r.added_by_station ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="mt-2"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(r.id)}
                >
                  Remove this booking
                </Button>
              ) : (
                <div
                  role="group"
                  aria-label={`Answer ${r.car || "the driver"}, arriving ${when(r.arrive_at)}`}
                  className="mt-3 flex flex-wrap gap-2"
                >
                  {(
                    [
                      ["ready", "Come, it is working"],
                      ["busy", "Busy, expect a wait"],
                      ["down", "Not working"],
                    ] as const
                  ).map(([answer, label]) => (
                    <Button
                      key={answer}
                      size="sm"
                      variant={r.status === answer ? "default" : "outline"}
                      aria-pressed={r.status === answer}
                      disabled={reply.isPending}
                      onClick={() => reply.mutate({ id: r.id, answer })}
                    >
                      {r.status === answer && <Check />}
                      {label}
                    </Button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </ListState>
      {remove.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {remove.error.message}
        </p>
      )}
      {reply.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {reply.error.message}
        </p>
      )}
    </div>
  );
}

function OfferForm({ stationId, live }: { stationId: string; live: StationLive | undefined }) {
  const save = useMutation({
    mutationFn: ({ kw, price }: { kw: number | null; price: number | null }) =>
      setStationOffer(stationId, kw, price),
    onSuccess: refreshStationLive,
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const number = (key: string) => Number(form.get(key)) || null;
        save.mutate({ kw: number("kw"), price: number("price") });
      }}
      onChange={() => save.isSuccess && save.reset()}
      className="border-b border-border p-5 md:p-6"
    >
      <h3 className="font-semibold">Your power and price</h3>
      <p className="mt-1 text-xs text-muted-foreground">Drivers see this as coming from you.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Fastest charger (kW)
          <input
            name="kw"
            type="number"
            min={1}
            max={500}
            defaultValue={live?.max_kw ?? ""}
            className="field-input mt-2"
          />
        </label>
        <label className="block text-sm font-medium">
          Price per kWh (₹)
          <input
            name="price"
            type="number"
            min={1}
            max={100}
            step="0.01"
            defaultValue={live?.price_per_kwh ?? ""}
            className="field-input mt-2"
          />
        </label>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Button type="submit" variant="outline" disabled={save.isPending}>
          Save power and price
        </Button>
        {save.isSuccess && (
          <span role="status" className="text-xs">
            Saved.
          </span>
        )}
      </div>
      {save.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {save.error.message}
        </p>
      )}
    </form>
  );
}

function AddBooking({ stationId, name }: { stationId: string; name: string }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const add = useMutation({
    mutationFn: addStationBooking,
    onSuccess: () => {
      setOpen(false);
      void client.invalidateQueries({ queryKey: ["station-requests", stationId] });
    },
  });
  // datetime-local wants the device's own clock, without a zone
  const local = (t: number) =>
    new Date(t - new Date(t).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  if (!open)
    return (
      <Button variant="outline" size="sm" className="mt-3" onClick={() => setOpen(true)}>
        Add a booking
      </Button>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const text = (key: string) => String(form.get(key) ?? "").trim();
        add.mutate({
          station: stationId,
          station_title: name.slice(0, 200),
          arrives: new Date(text("at")).toISOString(),
          vehicle: text("car"),
          contact: text("phone") || null,
        });
      }}
      className="mt-3 grid gap-3 rounded-md border border-border p-4 sm:grid-cols-3"
    >
      <label className="block text-sm font-medium">
        Arrival time
        <input
          name="at"
          type="datetime-local"
          required
          defaultValue={local(Date.now() + 3600_000)}
          min={local(Date.now())}
          max={local(Date.now() + 6.9 * 24 * 3600_000)}
          className="field-input mt-2"
        />
      </label>
      <label className="block text-sm font-medium">
        Car
        <input name="car" maxLength={60} required className="field-input mt-2" />
      </label>
      <label className="block text-sm font-medium">
        Phone <span className="font-normal text-muted-foreground">(optional)</span>
        <input
          name="phone"
          type="tel"
          pattern="\+?[0-9 \(\)\-]{7,20}"
          title="7 to 20 digits"
          className="field-input mt-2"
        />
      </label>
      <div className="flex gap-2 sm:col-span-3">
        <Button type="submit" variant="lime" size="sm" disabled={add.isPending}>
          Save booking
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Close
        </Button>
      </div>
      {add.error && (
        <p role="alert" className="text-sm text-destructive sm:col-span-3">
          {add.error.message}
        </p>
      )}
    </form>
  );
}

function PhoneForm({ stationId, live }: { stationId: string; live: StationLive | undefined }) {
  const [phone, setPhone] = useState<string>();
  const save = useMutation({
    mutationFn: () => setStationPhone(stationId, phone ?? ""),
    onSuccess: async () => {
      await refreshStationLive();
      setPhone(undefined);
    },
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="w-full max-w-sm"
    >
      <label className="block text-sm font-medium">
        Phone drivers can call{" "}
        <span className="font-normal text-muted-foreground">(optional, shown to everyone)</span>
        <span className="mt-2 flex gap-2">
          <input
            type="tel"
            className="field-input"
            pattern="\+?[0-9 \(\)\-]{7,20}"
            title="7 to 20 digits"
            value={phone ?? live?.phone ?? ""}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Button
            type="submit"
            variant="outline"
            className="h-11"
            disabled={save.isPending || phone === undefined}
          >
            Save
          </Button>
        </span>
      </label>
      {save.isSuccess && phone === undefined && (
        <p role="status" className="mt-2 text-xs">
          Saved.
        </p>
      )}
      {save.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {save.error.message}
        </p>
      )}
    </form>
  );
}

function ClaimForm({ asked, onDone }: { asked: Station | undefined; onDone: () => void }) {
  const [station, setStation] = useState(asked);
  const [query, setQuery] = useState("");
  const client = useQueryClient();
  const claim = useMutation({
    mutationFn: claimStation,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["my-claims"] });
      onDone();
    },
  });
  const words = query.trim().toLowerCase();
  const found = useMemo(
    () =>
      words.length < 3
        ? []
        : ALL_DIRECTORY_STATIONS.filter((s) => {
            const text =
              `${s.name} ${brandLabel(s.brand)} ${s.town} ${s.address ?? ""} ${s.location?.place ?? ""}`.toLowerCase();
            return words.split(/\s+/).every((w) => text.includes(w));
          }).slice(0, 8),
    [words],
  );

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    claim.mutate({
      station_id: station!.id,
      station_name: station!.name.slice(0, 200),
      contact_name: text("name"),
      phone: text("phone"),
      proof: text("proof"),
    });
  };
  const notListed = (
    <Link to="/for-stations" hash="contact" className="underline">
      Ask us to add it
    </Link>
  );

  if (!station)
    return (
      <section>
        <h2 className="text-xl font-semibold">Find your station</h2>
        <label className="relative mt-4 block max-w-md">
          <span className="sr-only">Station name, network or town</span>
          <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" />
          <input
            type="search"
            className="field-input pl-9"
            placeholder="Station name, network or town"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {words.length >= 3 && (
          <ul className="mt-3 max-w-2xl divide-y divide-border border-y border-border">
            {found.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium">{s.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {brandLabel(s.brand)} · {s.address ?? s.town}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label={`This is mine: ${s.name}`}
                  onClick={() => setStation(s)}
                >
                  This is mine
                </Button>
              </li>
            ))}
            {!found.length && (
              <li className="py-3 text-sm text-muted-foreground">No station matches that.</li>
            )}
          </ul>
        )}
        <p className="mt-4 text-sm text-muted-foreground">Not in the list? {notListed}.</p>
      </section>
    );

  return (
    <form
      onSubmit={submit}
      className="max-w-xl space-y-5 rounded-lg border border-border bg-card p-5 md:p-6"
    >
      <div>
        <h2 className="text-lg font-semibold">{station.name}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {brandLabel(station.brand)} · {station.address ?? station.town}
        </p>
        <Button
          type="button"
          variant="link"
          className="h-auto px-0 text-xs"
          onClick={() => setStation(undefined)}
        >
          Choose a different station
        </Button>
      </div>
      <label className="block text-sm font-medium">
        Your name
        <input
          name="name"
          required
          maxLength={80}
          autoComplete="name"
          className="field-input mt-2"
        />
      </label>
      <label className="block text-sm font-medium">
        Phone we can check with
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          pattern="\+?[0-9 \(\)\-]{7,20}"
          title="7 to 20 digits"
          className="field-input mt-2"
        />
        <span className="mt-1.5 block text-xs font-normal text-muted-foreground">
          Only for checking. Drivers do not see it.
        </span>
      </label>
      <label className="block text-sm font-medium">
        How do you run this station?
        <textarea
          name="proof"
          required
          minLength={5}
          maxLength={500}
          rows={3}
          placeholder="For example: I own the hotel where it stands, GST name and a photo on request"
          className="field-input mt-2 h-auto min-h-24 py-2.5"
        />
      </label>
      {claim.error && (
        <p role="alert" className="text-sm text-destructive">
          {claim.error.message}
        </p>
      )}
      <Button type="submit" variant="lime" className="h-11" disabled={claim.isPending}>
        {claim.isPending ? "Sending…" : "Send for approval"}
      </Button>
    </form>
  );
}
