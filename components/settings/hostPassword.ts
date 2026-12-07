"use client";

import { hasAnyPassword, hasHostPassword, newHostLogin, newPlayerLogin } from "@/lib/hostLogin";
import { createClient } from "@/lib/supabase/client";

export const meUserKey = ["me-user"] as const;

export type PasswordKind = "host" | "player";

/**
 * Set (or change) the password on this account. The first time, the account also gets its
 * made-up login name; it stays the same account, so all families stay. A host gets a host login
 * name (switching to them on a shared phone asks for it); everyone else a player login name.
 * A host who already has a host password keeps it when asked for a player password. Throws on failure.
 */
export async function setMyPassword(password: string, kind: PasswordKind): Promise<void> {
  const supabase = createClient();
  const { data, error: e } = await supabase.auth.getUser();
  if (e) throw e;
  const keep = kind === "host" ? hasHostPassword(data.user) : hasAnyPassword(data.user);
  const email = kind === "host" ? newHostLogin() : newPlayerLogin();
  const { data: updated, error } = await supabase.auth.updateUser(keep ? { password } : { email, password });
  if (error) throw error;
  // The project must save the login name at once (Confirm email off). Otherwise it waits for a
  // mail that can never arrive, and nobody could sign in with it on a new phone.
  const ok = kind === "host" ? hasHostPassword(updated.user) : hasAnyPassword(updated.user);
  if (!ok) throw new Error("login name not saved");
}

/** Host password (create flow, host profile). */
export const setHostPassword = (password: string) => setMyPassword(password, "host");
