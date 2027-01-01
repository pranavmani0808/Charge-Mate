import type { User } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { supabase } from "./supabase";

/** Sign-in by email: a link, or a code typed on the same page. No passwords. */

export type Account =
  | { state: "loading" | "off"; user: null } // off: this site has no account service
  | { state: "signed-out"; user: null }
  | { state: "signed-in"; user: User };

const LOADING: Account = { state: "loading", user: null };
let account: Account = supabase ? LOADING : { state: "off", user: null };
let started = false;
const listeners = new Set<() => void>();

// A used or expired link comes back with the reason after the #
let linkFailed =
  typeof window !== "undefined" && /error(_code|_description)?=/.test(window.location.hash);

function start() {
  if (started || !supabase) return;
  started = true;
  supabase.auth.onAuthStateChange((_event, session) => {
    // A token refresh is not news to the page
    if (account.state !== "loading" && account.user?.id === session?.user.id) return;
    account = session
      ? { state: "signed-in", user: session.user }
      : { state: "signed-out", user: null };
    listeners.forEach((notify) => notify());
  });
}

const subscribe = (notify: () => void) => {
  start();
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
};

export const useAccount = () =>
  useSyncExternalStore(
    subscribe,
    () => account,
    () => LOADING,
  );

/** True once, when the rider arrived from a link that no longer works. */
export function takeLinkFailure() {
  const failed = linkFailed;
  linkFailed = false;
  return failed;
}

const friendly = (error: { code?: string | undefined; status?: number | undefined }) => {
  if (error.status === 429)
    return "Too many emails were asked for. Wait a few minutes, then try again.";
  if (error.code === "email_address_not_authorized" || error.code === "unexpected_failure")
    return "We could not send the email. This is a problem on our side, not with your address.";
  if (error.code === "otp_expired")
    return "That code is wrong or too old. Check it, or ask for a new email.";
  if (error.code === "email_address_invalid" || error.code === "validation_failed")
    return "Enter an email address like name@gmail.com.";
  return "That did not work. Check your connection, then try again.";
};

/** Sends the email. Returns what went wrong, or null. The link opens the page the person is on. */
export async function sendSignInEmail(email: string): Promise<string | null> {
  if (!supabase) return "Accounts are not available on this site yet.";
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.href.split("#")[0]! },
  });
  return error ? friendly(error) : null;
}

export async function checkCode(email: string, token: string): Promise<string | null> {
  if (!supabase) return "Accounts are not available on this site yet.";
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  return error ? friendly(error) : null;
}

export async function signOut() {
  await supabase?.auth.signOut({ scope: "local" });
}
