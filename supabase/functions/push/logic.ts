// Pure push logic: which event a webhook is, what the alert says, quiet hours.
// No imports, so both the Edge Function (Deno) and vitest (Node) can use it.
// Texts follow docs/spec.md §9. Alerts never carry photos or coordinates, only a typed place name.

type Row = Record<string, unknown>;

export type Webhook = {
  type?: string;
  table?: string;
  record?: Row | null;
  old_record?: Row | null;
};

export type PushEvent =
  | { kind: "sighting"; fid: string; sightingId: string; ninongId: string; spotterId: string }
  | { kind: "huli"; fid: string; ninongId: string; inaanakId: string; sightingId: string }
  | { kind: "surrender"; fid: string; ninongId: string; inaanakId: string }
  | { kind: "ninong_request"; fid: string; ninongId: string; inaanakId: string }
  | { kind: "join_request"; fid: string; userId: string }
  | { kind: "approved"; fid: string; userId: string };

export type PushKind = PushEvent["kind"];

const str = (v: unknown) => (typeof v === "string" && v.length > 0 ? v : null);

/** Works out the game event from a database webhook, or null when nothing should be sent. */
export function classify(w: Webhook): PushEvent | null {
  const r = w.record ?? null;
  const o = w.old_record ?? null;
  if (!r) return null;
  const fid = str(r.family_id);
  if (!fid) return null;

  if (w.table === "sightings") {
    // Only when the photo gets attached: the row exists before its photo.
    if (w.type !== "UPDATE" || !o || o.photo_path || !r.photo_path || r.hidden) return null;
    const sightingId = str(r.id), ninongId = str(r.ninong_id), spotterId = str(r.spotter_id);
    if (!sightingId || !ninongId || !spotterId) return null;
    return { kind: "sighting", fid, sightingId, ninongId, spotterId };
  }

  if (w.table === "godchild_links") {
    const ninongId = str(r.ninong_id), inaanakId = str(r.inaanak_id);
    if (!ninongId || !inaanakId) return null;
    if (w.type === "INSERT") {
      return r.status === "requested" ? { kind: "ninong_request", fid, ninongId, inaanakId } : null;
    }
    if (w.type !== "UPDATE" || !o || o.catch_status === r.catch_status) return null;
    if (r.catch_status === "huli_sent" && o.catch_status === "looking") {
      const sightingId = str(r.huli_sighting);
      return sightingId ? { kind: "huli", fid, ninongId, inaanakId, sightingId } : null;
    }
    if (r.catch_status === "surrendered" && o.catch_status === "huli_sent") {
      return { kind: "surrender", fid, ninongId, inaanakId };
    }
    return null;
  }

  if (w.table === "memberships") {
    const userId = str(r.user_id);
    if (!userId) return null;
    if (w.type === "INSERT") return r.status === "pending" ? { kind: "join_request", fid, userId } : null;
    if (w.type !== "UPDATE" || !o || o.status === r.status) return null;
    if (r.status === "pending") return { kind: "join_request", fid, userId };
    if (r.status === "approved" && o.status === "pending") return { kind: "approved", fid, userId };
    return null;
  }

  return null;
}

export type Message = { title: string; body: string; url: string; tag: string };

/** Alert text. `title` is the family name, so people in two families know which one. */
export function message(
  e: PushEvent,
  names: { family: string; ninong?: string; kid?: string; member?: string; place?: string },
): Message {
  const title = names.family;
  const base = `/f/${e.fid}`;
  switch (e.kind) {
    case "sighting":
      return {
        title,
        body: `${names.ninong} spotted at ${names.place}!`,
        url: `${base}/wanted/${e.ninongId}`,
        tag: `sighting:${e.fid}:${e.ninongId}`,
      };
    case "huli":
      return {
        title,
        body: `Huli ka, Ninong! ${names.kid} found you.`,
        url: `${base}/huli/${e.sightingId}`,
        tag: `huli:${e.fid}`,
      };
    case "surrender":
      return {
        title,
        body: `${names.ninong} surrendered! Aguinaldo is on the way.`,
        url: `${base}/caught/${e.ninongId}`,
        tag: `surrender:${e.fid}:${e.ninongId}`,
      };
    case "ninong_request":
      // Neutral on purpose: we never store a kid's gender.
      return {
        title,
        body: `${names.kid} wants you on the Wanted list.`,
        url: `${base}/accept`,
        tag: `request:${e.fid}`,
      };
    case "join_request":
      return {
        title,
        body: `${names.member} wants to join ${names.family}.`,
        url: `${base}/approve`,
        tag: `join:${e.fid}`,
      };
    case "approved":
      return {
        title,
        body: `You're in! Welcome to ${names.family}.`,
        url: base,
        tag: `approved:${e.fid}`,
      };
  }
}

/** Manila is UTC+8 all year (no daylight saving). */
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000;
export const QUIET_START_HOUR = 22;
export const QUIET_END_HOUR = 7;

/** Hour of day (0-23) in Manila. */
export function manilaHour(d: Date): number {
  return new Date(d.getTime() + MANILA_OFFSET_MS).getUTCHours();
}

/** 10 PM to 7 AM Manila time. */
export function isQuietHours(d: Date): boolean {
  const h = manilaHour(d);
  return h >= QUIET_START_HOUR || h < QUIET_END_HOUR;
}

/** When an alert made at `d` may go out: now, or 7:00 AM Manila after quiet hours. */
export function sendAfter(d: Date): Date {
  if (!isQuietHours(d)) return d;
  const local = new Date(d.getTime() + MANILA_OFFSET_MS); // Manila wall clock, read with getUTC*
  const seven = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), QUIET_END_HOUR);
  const day = 24 * 60 * 60 * 1000;
  const next = local.getUTCHours() >= QUIET_START_HOUR ? seven + day : seven;
  return new Date(next - MANILA_OFFSET_MS);
}
