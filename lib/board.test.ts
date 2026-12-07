import { describe, expect, it } from "vitest";
import { CARD, columnsFor, layoutBoard, visibleLinks, type BoardLink, type BoardMember, type PlacedCard } from "./board";

const m = (user_id: string, ...roles: BoardMember["roles"]): BoardMember => ({ user_id, roles });
const link = (ninong_id: string, inaanak_id: string, over: Partial<BoardLink> = {}): BoardLink => ({
  ninong_id,
  inaanak_id,
  status: "accepted",
  catch_status: "looking",
  ...over,
});

const members = [
  m("jun", "ninong"),
  m("ben", "ninong", "relative"),
  m("rod", "ninong"),
  m("mika", "inaanak"),
  m("jojo", "inaanak"),
  m("bea", "inaanak"),
  m("ana", "inaanak"),
  m("lorna", "relative"),
  m("tess", "friend"),
  m("lito", "relative"),
  m("cora", "relative", "friend"),
];
const links = [
  link("jun", "mika"),
  link("ben", "mika", { catch_status: "surrendered" }),
  link("rod", "jojo", { catch_status: "huli_sent" }),
  link("rod", "bea", { status: "requested" }),
  link("jun", "ana", { status: "declined" }),
  link("jun", "pending-kid"),
];

/** Corners of a card after its tilt, as an axis-aligned box. */
function box(c: PlacedCard) {
  const r = (Math.abs(c.rotate) * Math.PI) / 180;
  const half = (CARD / 2) * (Math.cos(r) + Math.sin(r));
  const cx = c.x + CARD / 2;
  const cy = c.y + CARD / 2;
  return { l: cx - half, r: cx + half, t: cy - half, b: cy + half };
}

describe("visibleLinks", () => {
  it("keeps only accepted links between approved members", () => {
    const shown = visibleLinks(members, links);
    expect(shown.map((l) => `${l.ninong_id}>${l.inaanak_id}`)).toEqual(["jun>mika", "ben>mika", "rod>jojo"]);
  });
});

describe("layoutBoard", () => {
  it("puts ninongs on top, inaanaks below, everyone else scattered underneath", () => {
    const b = layoutBoard(members, links, 350);
    const kind = (id: string) => b.cards.find((c) => c.id === id)!.kind;
    expect(kind("ben")).toBe("ninong");
    expect(kind("mika")).toBe("inaanak");
    expect(kind("cora")).toBe("other");
    const maxNinongY = Math.max(...b.cards.filter((c) => c.kind === "ninong").map((c) => c.y));
    const minKidY = Math.min(...b.cards.filter((c) => c.kind === "inaanak").map((c) => c.y));
    const maxKidY = Math.max(...b.cards.filter((c) => c.kind === "inaanak").map((c) => c.y));
    const minOtherY = Math.min(...b.cards.filter((c) => c.kind === "other").map((c) => box(c).t));
    expect(minKidY).toBeGreaterThan(maxNinongY + CARD + 40);
    expect(minOtherY).toBeGreaterThan(maxKidY + CARD);
    expect(b.bands.map((x) => x.kind)).toEqual(["ninong", "inaanak", "other"]);
  });

  it("draws one curvy string per accepted link, gold when caught", () => {
    const b = layoutBoard(members, links, 350);
    expect(b.strings).toHaveLength(3);
    for (const s of b.strings) expect(s.d).toMatch(/^M [\d.-]+ [\d.-]+ C /);
    expect(b.strings.find((s) => s.ninongId === "ben")!.caught).toBe(true);
    expect(b.strings.find((s) => s.ninongId === "rod")!.caught).toBe(false);
    // Not straight: the middle bulb is off the straight line between the ends.
    for (const s of b.strings) {
      const [, x1, y1, , , , , , x2, y2] = s.d.replace(/,/g, "").split(" ").map(Number);
      const { x, y } = s.bulbs[1];
      const off = Math.abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / Math.hypot(x2 - x1, y2 - y1);
      expect(off).toBeGreaterThan(4);
    }
  });

  it("is stable: same input, same board", () => {
    expect(layoutBoard(members, links, 350)).toEqual(layoutBoard([...members], [...links], 350));
  });

  it("a kid sits under the middle of their ninongs", () => {
    const b = layoutBoard(members, links, 440);
    const x = (id: string) => b.cards.find((c) => c.id === id)!.x;
    const kids = b.cards.filter((c) => c.kind === "inaanak").map((c) => c.id);
    expect(kids.indexOf("mika")).toBeLessThan(kids.indexOf("jojo"));
    expect(x("mika")).toBeLessThan(x("jojo"));
  });

  it.each([335, 350, 390, 440])("at %ipx every card is inside the board and none overlap", (width) => {
    const many = [
      ...members,
      ...Array.from({ length: 9 }, (_, i) => m(`kid${i}`, "inaanak")),
      ...Array.from({ length: 7 }, (_, i) => m(`rel${i}`, i % 2 ? "friend" : "relative")),
    ];
    const b = layoutBoard(many, [...links, link("jun", "kid3"), link("rod", "kid8")], width);
    expect(b.cards).toHaveLength(many.length);
    const boxes = b.cards.map(box);
    for (const x of boxes) {
      expect(x.l).toBeGreaterThanOrEqual(0);
      expect(x.r).toBeLessThanOrEqual(width);
      expect(x.t).toBeGreaterThanOrEqual(0);
      expect(x.b).toBeLessThanOrEqual(b.height);
    }
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const c = boxes[j];
        const overlap = a.l < c.r && c.l < a.r && a.t < c.b && c.t < a.b;
        expect(overlap, `${b.cards[i].id} and ${b.cards[j].id}`).toBe(false);
      }
  });

  it("only scattered cards tilt", () => {
    const b = layoutBoard(members, links, 350);
    for (const c of b.cards) if (c.kind !== "other") expect(c.rotate).toBe(0);
  });

  it("fits 3 across on a 375px phone", () => {
    expect(columnsFor(335)).toBe(3);
    expect(columnsFor(440)).toBe(4);
  });

  it("an empty family is an empty board", () => {
    expect(layoutBoard([], [], 350)).toMatchObject({ height: 0, cards: [], strings: [] });
  });
});
