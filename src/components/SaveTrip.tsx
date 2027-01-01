import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bookmark, Check } from "lucide-react";
import { useEffect, useState } from "react";
import { SignIn } from "@/components/SignIn";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/account";
import { saveTrip, type SavedTrip } from "@/lib/account-data";
import { supabase } from "@/lib/supabase";

export function SaveTrip({ trip }: { trip: Omit<SavedTrip, "id" | "created_at"> }) {
  const { state } = useAccount();
  const [wanted, setWanted] = useState(false);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: saveTrip,
    onSuccess: () => void client.invalidateQueries({ queryKey: ["my-trips"] }),
  });
  const { mutate, reset } = save;

  // A changed plan is a different trip to save
  const key = JSON.stringify(trip);
  useEffect(() => reset(), [key, reset]);
  // Signing in was only a step towards saving
  useEffect(() => {
    if (!wanted || state !== "signed-in") return;
    setWanted(false);
    mutate(JSON.parse(key) as typeof trip);
  }, [wanted, state, key, mutate]);

  if (!supabase) return null;
  if (wanted && state !== "signed-in")
    return (
      <div className="mt-4">
        <SignIn title="Sign in to save this trip" text="See it again on any phone or computer." />
      </div>
    );
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {save.isSuccess ? (
        <p role="status" className="flex items-center gap-2 text-sm font-medium">
          <Check className="size-4 text-moss" /> Trip saved.
          <Link to="/account" className="underline">
            See your trips
          </Link>
        </p>
      ) : (
        <Button variant="outline" disabled={save.isPending} onClick={() => setWanted(true)}>
          <Bookmark /> {save.isPending ? "Saving…" : "Save this trip"}
        </Button>
      )}
      {save.error && (
        <p role="alert" className="text-sm text-destructive">
          {save.error.message}
        </p>
      )}
    </div>
  );
}
