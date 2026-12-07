import { hasHostPassword } from "./hostLogin";

/**
 * Backup of the sign-in of the player who is on now (Dec 7). Kids and other grown-ups have no
 * password (rule 5), so if the phone loses the sign-in cookies their account could never come
 * back. On an iPhone Home Screen app the browser can drop cookies written by the page after a
 * few days, while localStorage stays. So the latest refresh token is copied here, and when the
 * phone has no sign-in at all it is used to bring the same account back.
 *
 * Never holds a host who has a password (they come back with it, and the host lock must hold).
 * Kept on this phone only, like `wn:players`.
 */
export type SessionBackup = { userId: string; refresh_token: string };

type SessionLike = {
  refresh_token: string;
  user: { id: string; is_anonymous?: boolean; email?: string | null };
};

const KEY = "wn:me";

/**
 * Everyone but a host with a password is backed up (the host lock must hold). A kid or grown-up
 * with a player password is backed up too: switching to them stays one tap anyway.
 */
export const shouldBackUp = (user: SessionLike["user"]) => !!user.id && !hasHostPassword(user);

export function parseBackup(raw: string | null): SessionBackup | null {
  if (!raw) return null;
  try {
    const b: unknown = JSON.parse(raw);
    if (!b || typeof b !== "object") return null;
    const { userId, refresh_token } = b as Record<string, unknown>;
    if (typeof userId !== "string" || !userId || typeof refresh_token !== "string" || !refresh_token) return null;
    return { userId, refresh_token };
  } catch {
    return null;
  }
}

/** What to keep for this sign-in: the backup, or null to clear it (a host with a password). */
export const backupFor = (s: SessionLike): SessionBackup | null =>
  shouldBackUp(s.user) ? { userId: s.user.id, refresh_token: s.refresh_token } : null;

export function loadBackup(): SessionBackup | null {
  try {
    return parseBackup(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function clearBackup() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}

/** Copies the sign-in on now into the backup. Synchronous: safe inside onAuthStateChange. */
export function syncBackup(s: SessionLike) {
  const b = backupFor(s);
  if (!b) return clearBackup();
  try {
    const old = loadBackup();
    if (old?.userId === b.userId && old.refresh_token === b.refresh_token) return;
    localStorage.setItem(KEY, JSON.stringify(b));
  } catch {}
}
