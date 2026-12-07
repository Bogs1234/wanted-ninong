/**
 * Family board layout (pure math, no React). Ninongs sit in a row at the top, their inaanaks in a
 * row below, joined by curvy "string" lines. Everyone else (relatives, friends) is scattered
 * loosely underneath. Positions are seeded from user ids, so the board never jumps around.
 */
import type { Role } from "@/lib/roles";
import type { Link } from "@/lib/status";

export type BoardMember = { user_id: string; roles: Role[] };
export type BoardLink = Pick<Link, "ninong_id" | "inaanak_id" | "status" | "catch_status">;
export type CardKind = "ninong" | "inaanak" | "other";

export type PlacedCard = {
  id: string;
  kind: CardKind;
  /** Top-left corner in board px. */
  x: number;
  y: number;
  /** Degrees. Only scattered cards tilt, so string ends stay exact. */
  rotate: number;
};

export type BoardString = {
  ninongId: string;
  inaanakId: string;
  caught: boolean;
  /** SVG path "d" (one cubic bezier). */
  d: string;
  /** Bulbs along a caught string. */
  bulbs: { x: number; y: number }[];
};

export type Band = { kind: CardKind; y: number };

export type Board = {
  width: number;
  height: number;
  card: number;
  cards: PlacedCard[];
  strings: BoardString[];
  bands: Band[];
};

/** Square card size in px (fits 3 across at 335px). */
export const CARD = 92;
const MIN_GAP = 16;
/** Room above each band for its small label. */
const LABEL = 26;
const ROW_GAP = 22;
/** Vertical space the strings hang through. */
const STRING_GAP = 110;
const BAND_GAP = 34;
const SCATTER_ROW_GAP = 30;
/** Max tilt of a scattered card. */
const MAX_TILT = 6;

/** FNV-1a: same text, same number. */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Seeded number in [-1, 1). Salted so it doesn't line up with the avatar colour hash. */
function wobble(seed: string, salt: string): number {
  return (hash(`board:${salt}:${seed}`) / 0x100000000) * 2 - 1;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Only accepted links between two approved members are drawn (rule 4: no string before he accepts). */
export function visibleLinks(members: BoardMember[], links: BoardLink[]): BoardLink[] {
  const ids = new Set(members.map((m) => m.user_id));
  return links.filter((l) => l.status === "accepted" && ids.has(l.ninong_id) && ids.has(l.inaanak_id));
}

/** Point on a cubic bezier at t. */
export function bezierPoint(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number,
): [number, number] {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}

/** Cards per row at this width. */
export function columnsFor(width: number): number {
  return Math.max(2, Math.floor((width + MIN_GAP) / (CARD + MIN_GAP)));
}

/** Centres of n cards spread evenly across the width. */
function centres(n: number, width: number): number[] {
  return Array.from({ length: n }, (_, i) => (width * (i + 0.5)) / n);
}

function chunk<T>(list: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/**
 * A hanging, slightly wavy string from the bottom of a ninong card to the top of an inaanak card.
 * Never a straight line: it bows sideways (seeded per pair) and droops more the further it travels.
 */
export function stringPath(from: [number, number], to: [number, number], seed: string) {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const dy = y2 - y1;
  const dir = wobble(seed, "bow") < 0 ? -1 : 1;
  const bow = dir * (16 + Math.abs(wobble(seed, "size")) * 14);
  const sag = Math.min(40, Math.abs(x2 - x1) * 0.12);
  const c1: [number, number] = [x1 + bow, y1 + dy * 0.6 + sag];
  const c2: [number, number] = [x2 - bow * 0.6, y2 - dy * 0.3 + sag * 0.5];
  const d = `M ${round(x1)} ${round(y1)} C ${round(c1[0])} ${round(c1[1])}, ${round(c2[0])} ${round(c2[1])}, ${round(x2)} ${round(y2)}`;
  const bulbs = [0.2, 0.4, 0.6, 0.8].map((t) => {
    const [x, y] = bezierPoint(from, c1, c2, to, t);
    return { x: round(x), y: round(y) };
  });
  return { d, bulbs, c1, c2 };
}

/**
 * Lay out the board for this width. Members keep their order within a band (join order), except
 * inaanaks, who sit under the middle of their ninongs so strings cross as little as possible.
 */
export function layoutBoard(members: BoardMember[], links: BoardLink[], width: number): Board {
  const shown = visibleLinks(members, links);
  const cols = columnsFor(width);

  const ninongs = members.filter((m) => m.roles.includes("ninong"));
  const ninongIds = new Set(ninongs.map((m) => m.user_id));
  const inaanaks = members.filter((m) => !ninongIds.has(m.user_id) && m.roles.includes("inaanak"));
  const inaanakIds = new Set(inaanaks.map((m) => m.user_id));
  const others = members.filter((m) => !ninongIds.has(m.user_id) && !inaanakIds.has(m.user_id));

  const cards: PlacedCard[] = [];
  const bands: Band[] = [];
  const pos = new Map<string, PlacedCard>();
  let y = 0;

  const placeRows = (list: BoardMember[], kind: CardKind) => {
    bands.push({ kind, y });
    y += LABEL;
    chunk(list, cols).forEach((row, r) => {
      if (r > 0) y += ROW_GAP;
      centres(row.length, width).forEach((cx, i) => {
        const card = { id: row[i].user_id, kind, x: round(cx - CARD / 2), y, rotate: 0 };
        cards.push(card);
        pos.set(card.id, card);
      });
      y += CARD;
    });
  };

  if (ninongs.length) placeRows(ninongs, "ninong");

  if (inaanaks.length) {
    // Barycentre of each kid's ninongs; kids with no string go last, in join order.
    const order = new Map(inaanaks.map((m, i) => [m.user_id, i]));
    const centreOf = (id: string) => {
      const xs = shown
        .filter((l) => l.inaanak_id === id && pos.has(l.ninong_id))
        .map((l) => pos.get(l.ninong_id)!.x);
      return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : Infinity;
    };
    const keyed = inaanaks.map((m) => ({ m, c: centreOf(m.user_id) }));
    keyed.sort((a, b) => a.c - b.c || order.get(a.m.user_id)! - order.get(b.m.user_id)!);
    if (ninongs.length) y += STRING_GAP - LABEL;
    placeRows(
      keyed.map((k) => k.m),
      "inaanak",
    );
  }

  if (others.length) {
    if (cards.length) y += BAND_GAP;
    bands.push({ kind: "other", y });
    y += LABEL;
    // Rows alternate full and one-short, like bricks, then every card gets a seeded nudge and tilt.
    let i = 0;
    let r = 0;
    while (i < others.length) {
      const per = r % 2 === 0 ? cols : Math.max(1, cols - 1);
      const row = others.slice(i, i + per);
      if (r > 0) y += SCATTER_ROW_GAP;
      const slot = width / row.length;
      // A tilted square needs a little more room than its side.
      const tiltPad = (CARD / 2) * (Math.cos((MAX_TILT * Math.PI) / 180) + Math.sin((MAX_TILT * Math.PI) / 180) - 1);
      const slackX = Math.max(0, (slot - CARD) / 2 - tiltPad - 1);
      const slackY = SCATTER_ROW_GAP / 2 - tiltPad - 1;
      centres(row.length, width).forEach((cx, j) => {
        const id = row[j].user_id;
        cards.push({
          id,
          kind: "other",
          x: round(cx - CARD / 2 + wobble(id, "x") * Math.min(slackX, 22)),
          y: round(y + slackY + wobble(id, "y") * slackY),
          rotate: round(wobble(id, "tilt") * MAX_TILT),
        });
      });
      y += CARD + slackY * 2;
      i += per;
      r++;
    }
  }

  // Only between a card in the Ninong row and one in the Inaanak row (roles may have changed since).
  const strung = shown.filter((l) => pos.get(l.ninong_id)?.kind === "ninong" && pos.get(l.inaanak_id)?.kind === "inaanak");
  const strings: BoardString[] = strung.map((l) => {
    const n = pos.get(l.ninong_id)!;
    const k = pos.get(l.inaanak_id)!;
    const from: [number, number] = [n.x + CARD / 2, n.y + CARD - 4];
    const to: [number, number] = [k.x + CARD / 2, k.y + 4];
    const { d, bulbs } = stringPath(from, to, `${l.ninong_id}>${l.inaanak_id}`);
    return { ninongId: l.ninong_id, inaanakId: l.inaanak_id, caught: l.catch_status === "surrendered", d, bulbs };
  });

  return { width, height: Math.ceil(y), card: CARD, cards, strings, bands };
}
