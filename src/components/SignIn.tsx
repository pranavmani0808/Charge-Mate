import { Loader2, Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { checkCode, sendSignInEmail, takeLinkFailure, useAccount } from "@/lib/account";

/** Email sign-in that stays on the page, so a trip or form being filled in is not lost. */
export function SignIn({ title, text }: { title: string; text: string }) {
  const { state } = useAccount();
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (takeLinkFailure())
      setError("That sign-in link was already used or is too old. Ask for a new one.");
  }, []);

  if (state === "loading")
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Checking your account
      </p>
    );
  if (state === "off")
    return (
      <p className="text-sm text-muted-foreground">Accounts are not available on this site yet.</p>
    );

  const run = async (e: FormEvent | null, job: () => Promise<string | null>) => {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    const failed = await job().catch(
      () => "That did not work. Check your connection, then try again.",
    );
    setError(failed);
    setBusy(false);
    return !failed;
  };
  const send = async (e: FormEvent | null) => {
    const to = email.trim();
    if (await run(e, () => sendSignInEmail(to))) setSentTo(to);
  };

  return (
    <section
      aria-label={title}
      className="w-full max-w-md rounded-lg border border-border bg-card p-5 md:p-6"
    >
      <h2 className="text-lg font-semibold">{sentTo ? "Check your email" : title}</h2>
      {sentTo ? (
        <form
          onSubmit={(e) => void run(e, () => checkCode(sentTo, code.replace(/\s/g, "")))}
          className="mt-2"
        >
          <p className="text-sm text-muted-foreground">
            We wrote to <span className="break-all font-medium text-foreground">{sentTo}</span>. Tap
            the link in that email. If it shows a code, you can type it here instead.
          </p>
          <label htmlFor="sign-in-code" className="mt-4 block text-sm font-medium">
            Code from the email
          </label>
          <input
            id="sign-in-code"
            className="field-input mt-2 font-mono"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={12}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <Button type="submit" variant="lime" className="mt-4 h-11 w-full" disabled={busy}>
            {busy ? "Checking…" : "Sign in"}
          </Button>
          <div className="mt-2 flex justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => void send(null)}
            >
              Send it again
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSentTo("");
                setCode("");
                setError(null);
              }}
            >
              Use another email
            </Button>
          </div>
        </form>
      ) : (
        <form onSubmit={(e) => void send(e)} className="mt-2">
          <p className="text-sm text-muted-foreground">{text}</p>
          <label htmlFor="sign-in-email" className="mt-4 block text-sm font-medium">
            Your email
          </label>
          <input
            id="sign-in-email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            className="field-input mt-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Button type="submit" variant="lime" className="mt-4 h-11 w-full" disabled={busy}>
            <Mail /> {busy ? "Sending…" : "Email me a sign-in link"}
          </Button>
          <p className="mt-3 text-xs text-muted-foreground">
            No password. A new email makes a new account.
          </p>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 rounded-md border border-destructive p-3 text-sm">
          {error}
        </p>
      )}
    </section>
  );
}
