import type { Database } from "@/lib/database.types";

/** One row of my_families() (migration 0006). Counts and names are null while pending. */
type Row = Database["public"]["Functions"]["my_families"]["Returns"][number];
export type MyFamily = Omit<Row, "kid_names" | "ninong_count" | "new_sightings" | "join_requests"> & {
  kid_names: string[] | null;
  ninong_count: number | null;
  new_sightings: number | null;
  join_requests: number | null;
};

/** Same alphabet as new_invite_code(): no I, L, O, 0, 1. */
const CODE_CHARS = /[^A-HJKMNP-Z2-9]/g;
export const cleanCode = (raw: string) => raw.toUpperCase().replace(CODE_CHARS, "").slice(0, 6);

/** "Mika", "Mika & Paolo", "Mika, Paolo & Bea" (Families design). */
export function ampersandNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

/** The grey line under a family's name in the switcher (E2). */
export function roleLine(f: Pick<MyFamily, "status" | "role" | "is_host" | "kid_names" | "ninong_count">): string {
  if (f.status === "pending") return "Waiting for the host to say yes";
  let line: string;
  if (f.role === "ninong") {
    const kids = f.kid_names ?? [];
    line = kids.length ? `Ninong of ${ampersandNames(kids)}` : "Ninong";
  } else if (f.role === "inaanak") {
    const n = f.ninong_count ?? 0;
    line = n ? `Inaanak · ${n} ${n === 1 ? "ninong" : "ninongs"} to catch` : "Inaanak";
  } else {
    line = "Spotter";
  }
  return f.is_host ? `Host · ${line}` : line;
}

/** Red news pills: "2 want to join" (host) and "1 new sighting". */
export function newsBadges(f: Pick<MyFamily, "status" | "new_sightings" | "join_requests">): string[] {
  if (f.status !== "approved") return [];
  const out: string[] = [];
  const j = f.join_requests ?? 0;
  if (j > 0) out.push(`${j} ${j === 1 ? "wants" : "want"} to join`);
  const s = f.new_sightings ?? 0;
  if (s > 0) out.push(`${s} new ${s === 1 ? "sighting" : "sightings"}`);
  return out;
}

/** A person is treated as a kid if they are an inaanak in any family (even while waiting). */
export const isKid = (fams: Pick<MyFamily, "role">[]) => fams.some((f) => f.role === "inaanak");

/** Philippine mobile number in E.164 without "+": "0917 123 4567" / "9171234567" / "+63917..." -> "639171234567". */
export function phPhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("63")) d = d.slice(2);
  else if (d.startsWith("0")) d = d.slice(1);
  return /^9\d{9}$/.test(d) ? `63${d}` : null;
}

/** "639171234567" -> "+63 917 ••• 4567" (never show the whole number on screen). */
export function maskPhone(e164: string): string {
  const d = e164.replace(/\D/g, "");
  if (d.length < 7) return "your number";
  const local = d.startsWith("63") ? d.slice(2) : d;
  return `+63 ${local.slice(0, 3)} ••• ${local.slice(-4)}`;
}

const LAST_KEY = "wn:last-family";
export const rememberFamily = (fid: string) => {
  try {
    localStorage.setItem(LAST_KEY, fid);
  } catch {}
};
export const lastFamily = (): string | null => {
  try {
    return localStorage.getItem(LAST_KEY);
  } catch {
    return null;
  }
};
