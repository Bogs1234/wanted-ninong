/**
 * Derived game status (docs/data-model.md "Derived values"). Computed, never stored.
 */
import type { Database } from "@/lib/database.types";

export type LinkStatus = Database["public"]["Enums"]["link_status"];
export type CatchStatus = Database["public"]["Enums"]["catch_status"];
export type PosterStatus = "wanted" | "spotted" | "caught";

export type Link = {
  ninong_id: string;
  inaanak_id: string;
  status: LinkStatus;
  catch_status: CatchStatus;
  huli_sighting: string | null;
  huli_sent_at: string | null;
};

/** A sighting counts as "recent" for 24 hours (spec §5). */
export const RECENT_MS = 24 * 60 * 60 * 1000;

export function isRecent(iso: string | null | undefined, now: Date): boolean {
  return !!iso && now.getTime() - new Date(iso).getTime() < RECENT_MS;
}

/**
 * B1 card, for one child and one ninong: caught if this child's link is surrendered,
 * else spotted if he was seen (visible sighting) in the last 24 hours, else wanted.
 */
export function cardStatus(myLink: Pick<Link, "catch_status">, lastSeenAt: string | null, now: Date): PosterStatus {
  if (myLink.catch_status === "surrendered") return "caught";
  return isRecent(lastSeenAt, now) ? "spotted" : "wanted";
}

/**
 * B2 poster, for everyone: Caught only when every accepted inaanak was surrendered to
 * (spec §8). Otherwise spotted / wanted from the latest sighting.
 */
export function posterStatus(
  ninongLinks: Pick<Link, "status" | "catch_status">[],
  lastSeenAt: string | null,
  now: Date,
): PosterStatus {
  const accepted = ninongLinks.filter((l) => l.status === "accepted");
  if (accepted.length > 0 && accepted.every((l) => l.catch_status === "surrendered")) return "caught";
  return isRecent(lastSeenAt, now) ? "spotted" : "wanted";
}

/** "X of Y": accepted links that are surrendered / all accepted links. */
export function caughtCount(links: Pick<Link, "status" | "catch_status">[]) {
  const accepted = links.filter((l) => l.status === "accepted");
  return { caught: accepted.filter((l) => l.catch_status === "surrendered").length, total: accepted.length };
}

/** D2: this ninong's pending "Huli ka!" links (inaanaks still in the family), newest first. */
export function pendingHuli<L extends Link>(links: L[], ninong: string, members: Set<string>): L[] {
  return links
    .filter((l) => l.ninong_id === ninong && l.status === "accepted" && l.catch_status === "huli_sent" && members.has(l.inaanak_id))
    .sort((a, b) => (b.huli_sent_at ?? "").localeCompare(a.huli_sent_at ?? ""));
}

/** Join names the way people talk: "Mika", "Mika and Bea", "Mika, Paolo and Bea". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
