/**
 * Host password (decided Dec 6, replaces the recovery phone number).
 * Supabase Auth needs a login name next to a password, so a host's account gets a made-up one on
 * a `.invalid` domain: never shown, never mailed. On a new phone the host types the family code,
 * and `host_sign_in_name(code)` turns it into this login name (see migration 0008).
 */
export const HOST_LOGIN_DOMAIN = "hosts.wanted-ninong.invalid";
export const HOST_PASSWORD_MIN = 8;

export function newHostLogin(): string {
  return `h-${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}@${HOST_LOGIN_DOMAIN}`;
}

export function hasHostPassword(user: { email?: string | null } | null | undefined): boolean {
  return !!user?.email?.endsWith(`@${HOST_LOGIN_DOMAIN}`);
}

/**
 * Kids and other grown-ups can pick a password too (decided Dec 7, migration 0013). Same idea,
 * own made-up login name. On a new phone they type the family code, their nickname in that
 * family and the password. Unlike a host, switching to them on a shared phone stays one tap.
 */
export const PLAYER_LOGIN_DOMAIN = "players.wanted-ninong.invalid";

export function newPlayerLogin(): string {
  return `p-${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}@${PLAYER_LOGIN_DOMAIN}`;
}

export function hasPlayerPassword(user: { email?: string | null } | null | undefined): boolean {
  return !!user?.email?.endsWith(`@${PLAYER_LOGIN_DOMAIN}`);
}

/** A host or player password is set on this account. */
export const hasAnyPassword = (user: { email?: string | null } | null | undefined) =>
  hasHostPassword(user) || hasPlayerPassword(user);

export const passwordOk = (pw: string) => pw.length >= HOST_PASSWORD_MIN;

/** Friendly words for password errors. No technical words on screen. */
export function passwordError(e: unknown): string {
  const msg = typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "");
  if (/TOO_MANY_TRIES|rate|too many/i.test(msg)) return "Too many tries. Wait a little, then try again.";
  if (/invalid login|invalid credentials|NOT_FOUND/i.test(msg))
    return "Those don’t match. Check them and try again.";
  if (/at least|weak|short/i.test(msg)) return `Use at least ${HOST_PASSWORD_MIN} letters or numbers.`;
  if (/same.*password|different from the old/i.test(msg)) return "That’s already your password.";
  if (/fetch|network/i.test(msg)) return "No internet right now. Try again in a moment!";
  return "Oops, something went wrong. Please try again!";
}
