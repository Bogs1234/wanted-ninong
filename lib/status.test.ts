import { describe, expect, it } from "vitest";
import { cardStatus, caughtCount, joinNames, pendingHuli, posterStatus, type Link } from "./status";

describe("pendingHuli (D2)", () => {
  const l = (inaanak_id: string, catch_status: Link["catch_status"], huli_sent_at: string | null, ninong_id = "jun"): Link => ({
    ninong_id,
    inaanak_id,
    status: "accepted",
    catch_status,
    huli_sent_at,
    huli_sighting: null,
  });
  it("lists this ninong's waiting Huli ka, newest first, only kids still here", () => {
    const rows = [
      l("mika", "huli_sent", "2026-12-06T10:00:00Z"),
      l("paolo", "huli_sent", "2026-12-06T11:00:00Z"),
      l("bea", "surrendered", "2026-12-06T09:00:00Z"),
      l("gone", "huli_sent", "2026-12-06T12:00:00Z"),
      l("mika", "huli_sent", "2026-12-06T12:00:00Z", "rey"),
    ];
    expect(pendingHuli(rows, "jun", new Set(["mika", "paolo", "bea"])).map((x) => x.inaanak_id)).toEqual(["paolo", "mika"]);
  });
});

const now = new Date("2026-12-06T12:00:00Z");
const recent = "2026-12-06T11:45:00Z";
const old = "2026-12-04T12:00:00Z";

describe("cardStatus (B1, one child)", () => {
  it("caught when this child's link is surrendered, even if spotted", () => {
    expect(cardStatus({ catch_status: "surrendered" }, recent, now)).toBe("caught");
  });
  it("spotted with a sighting in the last 24h", () => {
    expect(cardStatus({ catch_status: "looking" }, recent, now)).toBe("spotted");
    expect(cardStatus({ catch_status: "huli_sent" }, recent, now)).toBe("spotted");
  });
  it("wanted with no sighting or an old one", () => {
    expect(cardStatus({ catch_status: "looking" }, null, now)).toBe("wanted");
    expect(cardStatus({ catch_status: "looking" }, old, now)).toBe("wanted");
  });
});

describe("posterStatus (B2, everyone)", () => {
  it("caught only when every accepted inaanak was surrendered to", () => {
    const links = [
      { status: "accepted", catch_status: "surrendered" },
      { status: "accepted", catch_status: "looking" },
    ] as const;
    expect(posterStatus([...links], null, now)).toBe("wanted");
    expect(posterStatus([...links], recent, now)).toBe("spotted");
    expect(
      posterStatus(
        [
          { status: "accepted", catch_status: "surrendered" },
          { status: "accepted", catch_status: "surrendered" },
        ],
        recent,
        now,
      ),
    ).toBe("caught");
  });
  it("ignores requests he hasn't accepted", () => {
    expect(
      posterStatus(
        [
          { status: "accepted", catch_status: "surrendered" },
          { status: "requested", catch_status: "looking" },
          { status: "declined", catch_status: "looking" },
        ],
        null,
        now,
      ),
    ).toBe("caught");
  });
  it("is never caught with no accepted inaanaks", () => {
    expect(posterStatus([], null, now)).toBe("wanted");
  });
});

describe("caughtCount", () => {
  it("counts accepted links only", () => {
    expect(
      caughtCount([
        { status: "accepted", catch_status: "surrendered" },
        { status: "accepted", catch_status: "huli_sent" },
        { status: "accepted", catch_status: "looking" },
        { status: "requested", catch_status: "looking" },
      ]),
    ).toEqual({ caught: 1, total: 3 });
  });
});

describe("joinNames", () => {
  it.each([
    [[], ""],
    [["Mika"], "Mika"],
    [["Mika", "Bea"], "Mika and Bea"],
    [["Mika", "Paolo", "Bea"], "Mika, Paolo and Bea"],
  ])("%j", (names, text) => {
    expect(joinNames(names)).toBe(text);
  });
});
