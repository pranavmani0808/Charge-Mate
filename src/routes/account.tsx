import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Phone, Trash2 } from "lucide-react";
import { ListState, PageTitle, when } from "@/components/AccountParts";
import { DriverDetailsForm } from "@/components/DriverDetailsForm";
import { SignIn } from "@/components/SignIn";
import { StaffStatus } from "@/components/StaffStatus";
import { Button } from "@/components/ui/button";
import { signOut, useAccount } from "@/lib/account";
import {
  cancelRequest,
  deleteMyAccount,
  deleteTrip,
  isAdmin,
  myRequests,
  myTrips,
  stationById,
  type ChargeRequest,
  type SavedTrip,
} from "@/lib/account-data";
import { pageMeta } from "@/lib/discovery";
import { staffUpdate, useStationLive } from "@/lib/station-live";

export const Route = createFileRoute("/account")({
  head: () => pageMeta("Your account", "Your saved trips and what stations answered."),
  component: AccountPage,
});

function AccountPage() {
  const account = useAccount();
  return (
    <main className="mx-auto w-full max-w-4xl px-5 pb-16 pt-8 md:px-8">
      <PageTitle title="Your account">
        {account.user ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="break-all">{account.user.email}</span>
            <Button variant="outline" size="sm" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        ) : (
          "Save your trips, and ask a station before you drive there."
        )}
      </PageTitle>
      {account.user ? (
        <SignedIn userId={account.user.id} />
      ) : (
        <SignIn
          title="Sign in or make an account"
          text="For drivers and station owners. It is free."
        />
      )}
    </main>
  );
}

function SignedIn({ userId }: { userId: string }) {
  const admin = useQuery({ queryKey: ["is-admin", userId], queryFn: isAdmin });
  const leave = useMutation({ mutationFn: deleteMyAccount, onSuccess: signOut });
  return (
    <div className="space-y-10">
      <DriverDetailsForm userId={userId} />
      <Requests userId={userId} />
      <Trips userId={userId} />
      <section className="flex flex-wrap gap-3 border-t border-border pt-6">
        <Button asChild variant="outline">
          <Link to="/owner">
            I run a station <ArrowRight />
          </Link>
        </Button>
        {admin.data && (
          <Button asChild variant="outline">
            <Link to="/admin">
              Approve station owners <ArrowRight />
            </Link>
          </Button>
        )}
        <Button
          variant="ghost"
          className="text-destructive"
          disabled={leave.isPending}
          onClick={() => {
            if (
              confirm(
                "Delete your account, your details, saved trips, requests and any station you manage? This cannot be undone.",
              )
            )
              leave.mutate();
          }}
        >
          Delete my account
        </Button>
        {leave.error && (
          <p role="alert" className="w-full text-sm text-destructive">
            Your account was not deleted. Try again in a minute.
          </p>
        )}
      </section>
    </div>
  );
}

const ANSWER: Record<ChargeRequest["status"], string> = {
  waiting: "No answer yet",
  ready: "Station says: come, it is working",
  busy: "Station says: busy, expect a wait",
  down: "Station says: not working",
  cancelled: "You cancelled this",
};

function Requests({ userId }: { userId: string }) {
  const client = useQueryClient();
  const live = useStationLive();
  const requests = useQuery({
    queryKey: ["my-requests", userId],
    queryFn: () => myRequests(userId),
    refetchInterval: 20_000,
  });
  const cancel = useMutation({
    mutationFn: cancelRequest,
    onSettled: () => void client.invalidateQueries({ queryKey: ["my-requests"] }),
  });
  return (
    <section>
      <h2 className="text-xl font-semibold">Stations you asked</h2>
      <ListState
        query={requests}
        empty="Nothing yet. Open a station and choose “Tell them you are coming”. It shows where the staff use ChargeMate."
      >
        <ul className="mt-4 space-y-3">
          {requests.data?.map((r) => {
            const past = Date.parse(r.arrive_at) < Date.now() - 3600_000;
            const phone = live.get(r.station_id)?.phone;
            const needsPlanB =
              !past && (r.status === "waiting" || r.status === "busy" || r.status === "down");
            const at = stationById(r.station_id);
            return (
              <li key={r.id} className="rounded-md border border-border bg-card p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to="/station/$id"
                      params={{ id: r.station_id }}
                      className="font-semibold hover:text-moss"
                    >
                      {r.station_name}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Arriving {when(r.arrive_at)}
                    </p>
                  </div>
                  <span
                    className={`rounded px-2 py-1 text-xs font-medium ${r.status === "ready" ? "bg-accent text-accent-foreground" : r.status === "down" ? "bg-destructive/10 text-destructive" : "bg-muted"}`}
                  >
                    {ANSWER[r.status]}
                    {r.replied_at && r.status !== "cancelled" && `, ${when(r.replied_at)}`}
                  </span>
                </div>
                {needsPlanB && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    {r.status === "waiting"
                      ? "Do not count on this charger until they answer."
                      : "Pick another charger to be safe."}
                  </p>
                )}
                {!past && r.status !== "cancelled" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {phone && (
                      <Button asChild size="sm" variant="outline">
                        <a href={`tel:${phone.replace(/[^+\d]/g, "")}`}>
                          <Phone /> Call the station
                        </a>
                      </Button>
                    )}
                    {needsPlanB && at && (
                      <Button asChild size="sm" variant="outline">
                        <Link to="/stations" search={{ city: at.town.replace(/^Near /, "") }}>
                          Chargers near there
                        </Link>
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={cancel.isPending}
                      onClick={() => cancel.mutate(r.id)}
                    >
                      I am not coming
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </ListState>
      {cancel.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {cancel.error.message}
        </p>
      )}
    </section>
  );
}

function Trips({ userId }: { userId: string }) {
  const client = useQueryClient();
  const trips = useQuery({ queryKey: ["my-trips", userId], queryFn: myTrips });
  const remove = useMutation({
    mutationFn: deleteTrip,
    onSettled: () => void client.invalidateQueries({ queryKey: ["my-trips"] }),
  });
  return (
    <section>
      <h2 className="text-xl font-semibold">Saved trips</h2>
      <ListState
        query={trips}
        empty={
          <>
            No trips saved.{" "}
            <Link to="/planner" search={{ from: "Chennai", to: "Madurai" }} className="underline">
              Plan a trip
            </Link>
            , then choose “Save this trip”.
          </>
        }
      >
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {trips.data?.map((t) => (
            <TripCard key={t.id} trip={t} onDelete={() => remove.mutate(t.id)} />
          ))}
        </ul>
      </ListState>
      {remove.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {remove.error.message}
        </p>
      )}
    </section>
  );
}

function TripCard({ trip: t, onDelete }: { trip: SavedTrip; onDelete: () => void }) {
  const live = useStationLive();
  const name = `${t.search.from} to ${t.search.to}`;
  return (
    <li className="flex flex-col rounded-md border border-border bg-card p-4 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{name}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {t.distance_km} km · {t.station_ids.length}{" "}
            {t.station_ids.length === 1 ? "charging stop" : "charging stops"}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Delete ${name}`}
          onClick={() => confirm(`Delete the trip ${name}?`) && onDelete()}
        >
          <Trash2 />
        </Button>
      </div>
      <ol className="mt-3 space-y-2">
        {t.station_ids.map((id) => {
          const row = live.get(id);
          return (
            <li key={id} className="border-l-2 border-border pl-3">
              <Link to="/station/$id" params={{ id }} className="hover:text-moss">
                {stationById(id)?.name ?? "A station no longer listed"}
              </Link>
              {staffUpdate(row) ? (
                <StaffStatus live={row} />
              ) : (
                <p className="text-xs text-muted-foreground">No live status from this station</p>
              )}
            </li>
          );
        })}
      </ol>
      <Button asChild variant="outline" size="sm" className="mt-4 self-start">
        <Link to="/planner" search={t.search}>
          Open trip <ArrowRight />
        </Link>
      </Button>
    </li>
  );
}
