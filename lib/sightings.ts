/** Pure helpers for sightings (C1–C3, B3). No network, no React. */
import { manilaDate } from "./dates"; // relative: vitest has no "@/" alias
import type { Link } from "./status";

export const PLACE_MIN = 2;
export const PLACE_MAX = 80;
export const NOTE_MAX = 200;

/** Storage path of a sighting photo. Must equal family_id::text || '/' || id || '.jpg' (lowercase uuids). */
export function sightingPhotoPath(fid: string, sid: string) {
  return `${fid.toLowerCase()}/${sid.toLowerCase()}.jpg`;
}

/** Tidy a typed place name: trim and squeeze spaces. */
export function cleanPlace(s: string) {
  return s.replace(/\s+/g, " ").trim();
}

/** Kid-friendly problem with the place name, or null when it's fine. */
export function placeProblem(s: string): string | null {
  const p = cleanPlace(s);
  if (p.length < PLACE_MIN) return "Type the place where you saw him.";
  if (p.length > PLACE_MAX) return `Keep the place short (up to ${PLACE_MAX} letters).`;
  return null;
}

/** "Ninong Jun" -> "Jun" for small chips. Keeps the name if nothing is left. */
export function shortName(nickname: string) {
  const s = nickname.replace(/^\s*ninong\s+/i, "").trim();
  return s || nickname.trim();
}

/** Names joined with "&": "Mika", "Mika & Bea", "Mika, Paolo & Bea". */
export function joinAmp(names: string[]) {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

/**
 * C1 line under a ninong: who is still looking for him.
 * `kids` are his accepted inaanaks here with whether each one caught him.
 */
export function lookingLine(kids: { name: string; caught: boolean }[]) {
  const total = kids.length;
  const looking = kids.filter((k) => !k.caught).map((k) => k.name);
  if (total === 0) return "";
  if (looking.length === 0) return total === 1 ? `${kids[0].name} got him!` : `All ${total} inaanaks got him!`;
  if (looking.length > 3) return `${looking.length} inaanaks are looking`;
  return `${joinAmp(looking)} ${looking.length === 1 ? "is" : "are"} looking`;
}

/**
 * How many ninongs this spotter helped catch: distinct ninongs with a surrendered link
 * whose "Huli ka" was sent from one of the spotter's sightings.
 */
export function helpedCatchCount(
  links: Pick<Link, "ninong_id" | "catch_status" | "huli_sighting">[],
  mySightingIds: Iterable<string>,
) {
  const mine = new Set(mySightingIds);
  const ninongs = new Set<string>();
  for (const l of links)
    if (l.catch_status === "surrendered" && l.huli_sighting && mine.has(l.huli_sighting)) ninongs.add(l.ninong_id);
  return ninongs.size;
}

/** Sightings posted today, Manila time ("3 new today"). */
export function countToday(sightings: { created_at: string }[], now: Date) {
  const today = manilaDate(now).join("-");
  return sightings.filter((s) => manilaDate(new Date(s.created_at)).join("-") === today).length;
}

export type ReactionKind = "huli" | "haha";
export type ReactionTally = { huli: number; haha: number; mine: Set<ReactionKind> };

/** Count reactions per sighting, and which ones are mine. */
export function tallyReactions(rows: { sighting_id: string; user_id: string; kind: string }[], me: string) {
  const out = new Map<string, ReactionTally>();
  for (const r of rows) {
    if (r.kind !== "huli" && r.kind !== "haha") continue;
    const t = out.get(r.sighting_id) ?? { huli: 0, haha: 0, mine: new Set<ReactionKind>() };
    t[r.kind] += 1;
    if (r.user_id === me) t.mine.add(r.kind);
    out.set(r.sighting_id, t);
  }
  return out;
}

/** Preset reasons for reporting a post. No free text: kids report too, and it is not a chat. */
export const REPORT_REASONS = [
  "A stranger is in the photo",
  "It's not Ninong",
  "It's not nice",
  "Something else",
] as const;
