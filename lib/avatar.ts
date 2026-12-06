export const BUDDIES = ["star", "tree", "gift", "bell", "snowman"] as const;
export type Buddy = (typeof BUDDIES)[number];

/** Fallback colours from docs/design-tokens.md. Gold uses ink text. */
export const AVATAR_COLORS = [
  { bg: "#C62828", fg: "#FFFFFF" },
  { bg: "#17603A", fg: "#FFFFFF" },
  { bg: "#9A5C00", fg: "#FFFFFF" }, // gold-dark (AA with white)
  { bg: "#5B3B8C", fg: "#FFFFFF" },
  { bg: "#F4B400", fg: "#2B1B17" },
] as const;

/** Family titles that come before the real name ("Ninong Jun" -> "J"). */
const TITLES = new Set([
  "ninong", "ninang", "tito", "tita", "lolo", "lola", "kuya", "ate",
  "tatay", "nanay", "mama", "papa", "uncle", "auntie", "aunt",
]);

/** One capital letter for the avatar, skipping family titles. */
export function initialOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const real = words.find((w) => !TITLES.has(w.toLowerCase())) ?? words[0];
  const first = Array.from(real)[0] ?? "?";
  return first.toLocaleUpperCase("en-PH");
}

/** Same name always gets the same colour. */
export function colorFor(seed: string) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.codePointAt(0)!) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
