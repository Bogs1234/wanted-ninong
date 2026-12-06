import { BUDDIES, type Buddy } from "./avatar";

/**
 * Several players on one phone (spec §3b, decided Dec 7). Kept on this phone only: the server
 * never learns who shares a phone. Pure list logic here; signing in and out is in
 * `lib/supabase/players.ts`.
 */
export type ParkedSession = { access_token: string; refresh_token: string };

export type Player = {
  /** Supabase auth user id. */
  id: string;
  /** Nickname to show on this phone (from one of their families). */
  name: string;
  buddy: Buddy | null;
  santaHat: boolean;
  /** Host login name. Set = switching in asks for the host password. */
  hostLogin: string | null;
  /** Saved sign-in of a parked player. Never kept for a host, never for the player who is on now. */
  session: ParkedSession | null;
};

export type PlayerHint = Omit<Player, "session">;

const KEY = "wn:players";
const MAX_PLAYERS = 8;

function isPlayer(x: unknown): x is Player {
  if (!x || typeof x !== "object") return false;
  const p = x as Record<string, unknown>;
  const s = p.session as Record<string, unknown> | null;
  return (
    typeof p.id === "string" &&
    typeof p.name === "string" &&
    (p.buddy === null || BUDDIES.includes(p.buddy as Buddy)) &&
    typeof p.santaHat === "boolean" &&
    (p.hostLogin === null || typeof p.hostLogin === "string") &&
    (s === null ||
      (typeof s === "object" && typeof s.access_token === "string" && typeof s.refresh_token === "string"))
  );
}

/** Reads the saved list; anything broken is dropped. A host never keeps a saved sign-in. */
export function parsePlayers(raw: string | null): Player[] {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    return list
      .filter(isPlayer)
      .filter((p) => !seen.has(p.id) && !!seen.add(p.id))
      .map((p) => (p.hostLogin ? { ...p, session: null } : p))
      .slice(0, MAX_PLAYERS);
  } catch {
    return [];
  }
}

/** Adds or refreshes a player's name and picture hint. Keeps their place and any saved sign-in. */
export function upsertHint(list: Player[], hint: PlayerHint): Player[] {
  const i = list.findIndex((p) => p.id === hint.id);
  if (i === -1) return [...list, { ...hint, session: null }].slice(-MAX_PLAYERS);
  const old = list[i];
  const next = { ...old, ...hint, session: hint.hostLogin ? null : old.session };
  return list.map((p, j) => (j === i ? next : p));
}

/** Parks the player who is on now: saves their sign-in, unless they are a host. */
export function park(list: Player[], me: PlayerHint, session: ParkedSession | null): Player[] {
  const withMe = upsertHint(list, me);
  return withMe.map((p) => (p.id === me.id ? { ...p, session: me.hostLogin ? null : session } : p));
}

/** The player being switched in: their saved sign-in is used once and dropped. */
export function takeSession(list: Player[], id: string): { session: ParkedSession | null; list: Player[] } {
  const p = list.find((x) => x.id === id);
  return {
    session: p?.session ?? null,
    list: list.map((x) => (x.id === id ? { ...x, session: null } : x)),
  };
}

export const removePlayer = (list: Player[], id: string) => list.filter((p) => p.id !== id);

/** Everyone on this phone except the player who is on now. */
export const otherPlayers = (list: Player[], currentId: string | null) => list.filter((p) => p.id !== currentId);

/** A player that can still be switched in: a host (by password) or a parked sign-in. */
export const canSwitchTo = (p: Player) => !!p.hostLogin || !!p.session;

export function loadPlayers(): Player[] {
  try {
    return parsePlayers(localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

export function savePlayers(list: Player[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
}
