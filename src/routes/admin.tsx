import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ListState, PageTitle, when } from "@/components/AccountParts";
import { SignIn } from "@/components/SignIn";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/account";
import {
  allClaims,
  decideClaim,
  isAdmin,
  stationById,
  stationNumbers,
  type StationClaim,
} from "@/lib/account-data";
import { pageMeta } from "@/lib/discovery";

export const Route = createFileRoute("/admin")({
  head: () => {
    const head = pageMeta("Admin", "ChargeMate admin.");
    return { meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: AdminPage,
});

function AdminPage() {
  const { user } = useAccount();
  const admin = useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: isAdmin,
    enabled: Boolean(user),
  });
  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-8 md:px-8">
      <PageTitle title="Station owners and demand" />
      {!user ? (
        <SignIn title="Admin sign-in" text="Use your admin email." />
      ) : admin.data ? (
        <div className="space-y-12">
          <Claims />
          <Demand />
        </div>
      ) : (
        <p className="text-sm">
          {admin.isPending
            ? "Checking…"
            : admin.isError
              ? "Could not check your access. Reload to try again."
              : "This account has no admin access."}
        </p>
      )}
    </main>
  );
}

function Claims() {
  const client = useQueryClient();
  const claims = useQuery({
    queryKey: ["all-claims"],
    queryFn: allClaims,
    refetchInterval: 60_000,
  });
  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => decideClaim(id, approve),
    onSettled: () => void client.invalidateQueries({ queryKey: ["all-claims"] }),
  });
  const order = (c: StationClaim) => (c.status === "pending" ? 0 : 1);
  const sorted = [...(claims.data ?? [])].sort((a, b) => order(a) - order(b));
  return (
    <section>
      <h2 className="text-xl font-semibold">People who say they run a station</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Call them before you approve. An approved owner speaks for the station to every driver.
      </p>
      <ListState query={claims} empty="Nobody has asked yet.">
        <ul className="mt-4 space-y-3">
          {sorted.map((c) => (
            <li key={c.id} className="rounded-md border border-border bg-card p-4 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <Link
                  to="/station/$id"
                  params={{ id: c.station_id }}
                  className="font-semibold hover:text-moss"
                >
                  {stationById(c.station_id)?.name ?? `${c.station_name} (not listed)`}
                </Link>
                <span className="text-xs text-muted-foreground">
                  {c.status}, asked {when(c.created_at)}
                </span>
              </div>
              <p className="mt-2">
                {c.contact_name},{" "}
                <a className="text-moss underline" href={`tel:${c.phone.replace(/[^+\d]/g, "")}`}>
                  {c.phone}
                </a>
              </p>
              <p className="mt-1 break-words text-muted-foreground">{c.proof}</p>
              <div className="mt-3 flex gap-2">
                {c.status !== "approved" && (
                  <Button
                    size="sm"
                    variant="lime"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ id: c.id, approve: true })}
                  >
                    Approve
                  </Button>
                )}
                {c.status !== "rejected" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={decide.isPending}
                    onClick={() => decide.mutate({ id: c.id, approve: false })}
                  >
                    {c.status === "approved" ? "Take access away" : "Reject"}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </ListState>
      {decide.error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {decide.error.message}
        </p>
      )}
    </section>
  );
}

function Demand() {
  const numbers = useQuery({ queryKey: ["station-numbers", "all"], queryFn: stationNumbers });
  return (
    <section>
      <h2 className="text-xl font-semibold">Stations drivers want most</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Last 30 days. Call the top ones first, with their own numbers. Anyone can tap, so treat a
        sudden jump with care.
      </p>
      <ListState query={numbers} empty="No taps counted yet.">
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-y border-border bg-muted text-xs text-muted-foreground">
              <tr>
                {["Station", "Directions", "Want to charge", "Saved trips", "Asked"].map((h) => (
                  <th key={h} className="px-3 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {numbers.data?.map((n) => (
                <tr key={n.station_id} className="border-b border-border">
                  <td className="px-3 py-3">
                    <Link
                      to="/station/$id"
                      params={{ id: n.station_id }}
                      className="font-medium hover:text-moss"
                    >
                      {stationById(n.station_id)?.name ?? n.station_id}
                    </Link>
                  </td>
                  {[n.directions, n.wants, n.trips, n.requests].map((v, i) => (
                    <td key={i} className="px-3 py-3 font-mono">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ListState>
    </section>
  );
}
