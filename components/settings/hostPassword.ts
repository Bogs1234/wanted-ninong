"use client";

import { hasHostPassword, newHostLogin } from "@/lib/hostLogin";
import { createClient } from "@/lib/supabase/client";

export const meUserKey = ["me-user"] as const;

/**
 * Set (or change) the host password on this account. The first time, the account also gets its
 * made-up login name; it stays the same account, so all families stay. Throws on failure.
 */
export async function setHostPassword(password: string): Promise<void> {
  const supabase = createClient();
  const { data, error: e } = await supabase.auth.getUser();
  if (e) throw e;
  const attrs = hasHostPassword(data.user) ? { password } : { email: newHostLogin(), password };
  const { data: updated, error } = await supabase.auth.updateUser(attrs);
  if (error) throw error;
  // The project must save the login name at once (Confirm email off). Otherwise it waits for a
  // mail that can never arrive, and the host could not sign in on a new phone.
  if (!hasHostPassword(updated.user)) throw new Error("login name not saved");
}
