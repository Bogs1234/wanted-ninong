"use client";

import type { User } from "@supabase/supabase-js";
import { createClient } from "./client";

/**
 * Make sure this device is signed in, anonymously if needed. Browser only, so link-preview
 * bots (Messenger, Viber) never create accounts. Never signs in again over a valid session.
 */
export async function ensureSignedIn(): Promise<User> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.getUser();
  if (data.user && !error) return data.user;

  // A stale cookie (e.g. the user was deleted by a local db reset) -> start fresh.
  if (error) await supabase.auth.signOut({ scope: "local" });

  const anon = await supabase.auth.signInAnonymously();
  if (anon.error || !anon.data.user) throw anon.error ?? new Error("sign-in failed");
  return anon.data.user;
}

/** Signed-in user if there is one, without creating an account. */
export async function currentUser(): Promise<User | null> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const { data: u, error } = await supabase.auth.getUser();
  return error ? null : u.user;
}
