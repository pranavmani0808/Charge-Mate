import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FormEvent } from "react";
import { ListState } from "@/components/AccountParts";
import { Button } from "@/components/ui/button";
import { myDetails, saveDetails, type DriverDetails } from "@/lib/account-data";
import { EV_PROFILES } from "@/lib/demo-data";

/** The only things a driver account keeps besides the email address. */
export function DriverDetailsForm({ userId }: { userId: string }) {
  const details = useQuery({ queryKey: ["my-details", userId], queryFn: myDetails });
  return (
    <section>
      <h2 className="text-xl font-semibold">Your details</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        With your email, this is all we keep about you. A station sees your car and phone only when
        you tell it you are coming.
      </p>
      {details.data === undefined ? (
        <ListState query={details} empty="">
          {null}
        </ListState>
      ) : (
        <Fields userId={userId} saved={details.data} />
      )}
    </section>
  );
}

function Fields({ userId, saved }: { userId: string; saved: DriverDetails | null }) {
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: saveDetails,
    onSuccess: (_, details) => client.setQueryData(["my-details", userId], details),
  });
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "").trim();
    save.mutate({ phone: text("phone"), car: text("car"), range_km: Number(text("range")) });
  };
  return (
    <form
      onSubmit={submit}
      onChange={() => save.isSuccess && save.reset()}
      className="mt-4 grid gap-4 md:grid-cols-3"
    >
      <label className="block text-sm font-medium">
        Phone
        <input
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          pattern="\+?[0-9 \(\)\-]{7,20}"
          title="7 to 20 digits"
          defaultValue={saved?.phone}
          className="field-input mt-2"
        />
      </label>
      <label className="block text-sm font-medium">
        Car model
        <input
          name="car"
          required
          maxLength={60}
          list="car-models"
          defaultValue={saved?.car}
          className="field-input mt-2"
        />
        <datalist id="car-models">
          {EV_PROFILES.filter((p) => p.id !== "custom").map((p) => (
            <option key={p.id} value={p.name} />
          ))}
        </datalist>
      </label>
      <label className="block text-sm font-medium">
        Range on a full charge (km)
        <input
          name="range"
          type="number"
          required
          min={50}
          max={1000}
          inputMode="numeric"
          defaultValue={saved?.range_km}
          className="field-input mt-2"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3 md:col-span-3">
        <Button type="submit" variant="lime" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save details"}
        </Button>
        {save.isSuccess && (
          <span role="status" className="text-sm">
            Saved.
          </span>
        )}
        {save.error && (
          <span role="alert" className="text-sm text-destructive">
            {save.error.message}
          </span>
        )}
      </div>
    </form>
  );
}
