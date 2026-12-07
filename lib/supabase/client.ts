"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/lib/database.types";
import { syncBackup } from "@/lib/sessionBackup";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

/** Supabase client for Client Components. One shared instance per tab. */
export function createClient() {
  if (client) return client;
  const c = createBrowserClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  client = c;
  keepBackupFresh(c);
  return c;
}

/**
 * Keeps `wn:me` (lib/sessionBackup.ts) on the latest refresh token. The listener stays sync:
 * awaiting a supabase call inside onAuthStateChange deadlocks. A sign-out never clears the
 * backup: that is exactly the case it is for. proxy.ts can rotate the token in the cookies
 * without an event, so it is copied again whenever the app comes back to the front.
 */
function keepBackupFresh(c: NonNullable<typeof client>) {
  if (typeof window === "undefined") return;
  c.auth.onAuthStateChange((_event, session) => {
    if (session) syncBackup(session);
  });
  const resync = () => {
    if (document.visibilityState !== "visible") return;
    c.auth
      .getSession()
      .then(({ data }) => data.session && syncBackup(data.session))
      .catch(() => {});
  };
  document.addEventListener("visibilitychange", resync);
  window.addEventListener("pageshow", resync);
}
