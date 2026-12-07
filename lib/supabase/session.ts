"use client";

import { isAuthApiError, isAuthSessionMissingError, type User } from "@supabase/supabase-js";
import { loadPlayers, savePlayers, takeSession } from "@/lib/players";
import { clearBackup, loadBackup, syncBackup } from "@/lib/sessionBackup";
import { createClient } from "./client";

/**
 * The server said no (account or sign-in gone), as opposed to a network hiccup or a server
 * error, which must never cost anyone their account: those are thrown so the screen can offer
 * "Try again".
 */
function isRejected(e: unknown): boolean {
  if (isAuthSessionMissingError(e)) return true;
  return isAuthApiError(e) && [400, 401, 403, 404].includes(e.status ?? 0);
}

/**
 * The account signed in on this phone, or null if there is none. If the phone lost its
 * sign-in, brings the same passwordless player back from the backup (lib/sessionBackup.ts).
 * Never creates an account.
 */
async function signedInUser(): Promise<User | null> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getSession();
  if (error && !isRejected(error)) throw error;

  if (data.session) {
    syncBackup(data.session);
    const { data: u, error: ue } = await supabase.auth.getUser();
    if (!ue && u.user) return u.user;
    if (ue && !isRejected(ue)) throw ue;
    // The account is gone on the server (e.g. a local db reset): forget it on this phone.
    if (loadBackup()?.userId === data.session.user.id) clearBackup();
    await supabase.auth.signOut({ scope: "local" });
    return null;
  }
  return restoreFromBackup();
}

let restoring: Promise<User | null> | null = null;

/** One restore at a time: MemberGate and the family list both ask on the same page load. */
function restoreFromBackup(): Promise<User | null> {
  restoring ??= restoreOnce().finally(() => {
    restoring = null;
  });
  return restoring;
}

async function restoreOnce(): Promise<User | null> {
  const backup = loadBackup();
  if (!backup) return null;
  const { data, error } = await createClient().auth.refreshSession({ refresh_token: backup.refresh_token });
  if (error) {
    if (!isRejected(error)) throw error; // no internet: keep the backup for next time
    clearBackup();
    return null;
  }
  const user = data.user;
  if (!user) return null;
  // The player who is on now is never also parked: a parked copy of this sign-in is now stale.
  savePlayers(takeSession(loadPlayers(), user.id).list);
  return user;
}

/**
 * Make sure this device is signed in, anonymously if needed. Browser only, so link-preview
 * bots (Messenger, Viber) never create accounts. Never signs in again over a valid session,
 * and never over a network hiccup (that would lose the player's account).
 */
export async function ensureSignedIn(): Promise<User> {
  const user = await signedInUser();
  if (user) return user;
  const anon = await createClient().auth.signInAnonymously();
  if (anon.error || !anon.data.user) throw anon.error ?? new Error("sign-in failed");
  return anon.data.user;
}

/** Signed-in user if there is one, without creating an account. */
export async function currentUser(): Promise<User | null> {
  return signedInUser();
}
