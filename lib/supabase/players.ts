"use client";

import { BUDDIES, type Buddy } from "@/lib/avatar";
import { hasHostPassword } from "@/lib/hostLogin";
import { loadMyProfile } from "@/lib/picture";
import {
  loadPlayers,
  park,
  removePlayer,
  savePlayers,
  takeSession,
  upsertHint,
  type ParkedSession,
  type PlayerHint,
} from "@/lib/players";
import { moveAlertsHere } from "@/lib/push";
import { createClient } from "./client";

/**
 * Switching players on one phone (spec §3b, data-model "Several players on one phone").
 * NEVER call signOut() here: its default scope revokes the parked player's sign-in, and an
 * anonymous kid's account can't come back. A host's sign-in is never kept on the phone;
 * switching into a host asks for the host password.
 */

/** What the screen knows about the player who is on now. */
export type CurrentPlayer = { name: string; isHost: boolean };

export class PlayerError extends Error {
  constructor(public code: "NEEDS_HOST_PASSWORD" | "PLAYER_GONE" | "NOT_SIGNED_IN") {
    super(code);
  }
}

/** Name + picture hint for the player who is on now (never their photo). */
async function hintFor(userId: string, email: string | null | undefined, name: string): Promise<PlayerHint> {
  const p = await loadMyProfile(userId).catch(() => null);
  const buddy = p?.buddy && BUDDIES.includes(p.buddy as Buddy) ? (p.buddy as Buddy) : null;
  return {
    id: userId,
    name,
    buddy,
    santaHat: p?.santa_hat ?? false,
    hostLogin: hasHostPassword({ email }) ? email! : null,
  };
}

/** Keeps the list's hint for the player who is on now fresh (switcher sheet). */
export async function rememberCurrentPlayer(me: CurrentPlayer) {
  const { data } = await createClient().auth.getSession();
  const user = data.session?.user;
  if (!user || !me.name) return;
  savePlayers(upsertHint(loadPlayers(), await hintFor(user.id, user.email, me.name)));
}

/**
 * Freshly refreshed sign-in of the player who is on now, so nothing rotates it after we save it
 * (proxy.ts only refreshes a token that is about to run out). A host without a password can't
 * be parked: there would be no way back into their families.
 */
async function capture(me: CurrentPlayer) {
  const supabase = createClient();
  const { data, error } = await supabase.auth.refreshSession();
  if (error) throw error;
  const s = data.session;
  if (!s?.user) throw new PlayerError("NOT_SIGNED_IN");
  const hint = await hintFor(s.user.id, s.user.email, me.name || "Player");
  if (me.isHost && !hint.hostLogin) throw new PlayerError("NEEDS_HOST_PASSWORD");
  const tokens: ParkedSession = { access_token: s.access_token, refresh_token: s.refresh_token };
  return { hint, tokens };
}

/** Puts the player who was on back if the switch failed half way. */
async function restore(tokens: ParkedSession) {
  await createClient().auth.setSession(tokens).catch(() => {});
}

/** Switch to another player on this phone. `password` is needed for a host. */
export async function switchPlayer(me: CurrentPlayer, targetId: string, password?: string) {
  const supabase = createClient();
  const { hint, tokens } = await capture(me);
  const list = loadPlayers();
  const target = list.find((p) => p.id === targetId);
  if (!target) throw new PlayerError("PLAYER_GONE");

  if (target.hostLogin) {
    const { error } = await supabase.auth.signInWithPassword({ email: target.hostLogin, password: password ?? "" });
    if (error) {
      await restore(tokens);
      throw error;
    }
    savePlayers(park(list, hint, tokens));
  } else {
    const taken = takeSession(list, targetId);
    if (!taken.session) throw new PlayerError("PLAYER_GONE");
    // Always refresh (never setSession): a kid parked for an hour or a night has an expired
    // access token anyway, so the fresh and the stale case go through the same path.
    const { data, error } = await supabase.auth.refreshSession({ refresh_token: taken.session.refresh_token });
    if (error || data.user?.id !== targetId) {
      await restore(tokens);
      // That sign-in no longer works (or is someone else's): take them off this phone.
      savePlayers(removePlayer(park(list, hint, tokens), targetId));
      throw new PlayerError("PLAYER_GONE");
    }
    savePlayers(park(taken.list, hint, tokens));
  }
  await moveAlertsHere().catch(() => {});
}

/** "Someone new on this phone": parks the player who is on now and starts a fresh account. */
export async function addNewPlayer(me: CurrentPlayer) {
  const supabase = createClient();
  const { hint, tokens } = await capture(me);
  const { error } = await supabase.auth.signInAnonymously();
  if (error) {
    await restore(tokens);
    throw error;
  }
  savePlayers(park(loadPlayers(), hint, tokens));
  await moveAlertsHere().catch(() => {});
}

/** Takes a parked player off this phone. Their account stays; it is just no longer here. */
export function forgetPlayer(id: string) {
  savePlayers(removePlayer(loadPlayers(), id));
}

/** Friendly words for switch errors. */
export function playerError(e: unknown): string {
  if (e instanceof PlayerError) {
    if (e.code === "NEEDS_HOST_PASSWORD") return "Pick your host password first, so you can come back.";
    if (e.code === "PLAYER_GONE") return "That player needs to join again on this phone.";
    return "Oops, something went wrong. Please try again!";
  }
  const msg = typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : "";
  if (/invalid login|invalid credentials/i.test(msg)) return "That password doesn’t match. Try again.";
  if (/rate|too many/i.test(msg)) return "Too many tries. Wait a little, then try again.";
  if (/fetch|network/i.test(msg)) return "No internet right now. Try again in a moment!";
  return "Oops, something went wrong. Please try again!";
}
