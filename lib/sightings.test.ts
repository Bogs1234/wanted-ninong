import { describe, expect, it } from "vitest";
import {
  cleanPlace,
  countToday,
  helpedCatchCount,
  lookingLine,
  placeProblem,
  shortName,
  sightingPhotoPath,
  tallyReactions,
} from "./sightings";

describe("sightingPhotoPath", () => {
  it("is {family}/{sighting}.jpg in lowercase", () => {
    expect(sightingPhotoPath("AB-C", "D-EF")).toBe("ab-c/d-ef.jpg");
  });
});

describe("place name", () => {
  it("trims and squeezes spaces", () => {
    expect(cleanPlace("  SM   North EDSA ")).toBe("SM North EDSA");
  });
  it("needs 2 to 80 letters", () => {
    expect(placeProblem(" ")).not.toBeNull();
    expect(placeProblem("a")).not.toBeNull();
    expect(placeProblem("SM")).toBeNull();
    expect(placeProblem("x".repeat(80))).toBeNull();
    expect(placeProblem("x".repeat(81))).not.toBeNull();
  });
});

describe("shortName", () => {
  it("drops the Ninong prefix", () => {
    expect(shortName("Ninong Jun")).toBe("Jun");
    expect(shortName("ninong  Boy")).toBe("Boy");
    expect(shortName("Tito Rey")).toBe("Tito Rey");
    expect(shortName("Ninong")).toBe("Ninong");
  });
});

describe("lookingLine", () => {
  const k = (name: string, caught = false) => ({ name, caught });
  it("names up to three kids who are still looking", () => {
    expect(lookingLine([k("Mika")])).toBe("Mika is looking");
    expect(lookingLine([k("Mika"), k("Paolo"), k("Bea")])).toBe("Mika, Paolo & Bea are looking");
    expect(lookingLine([k("Mika", true), k("Bea")])).toBe("Bea is looking");
  });
  it("counts when more than three", () => {
    expect(lookingLine(["A", "B", "C", "D", "E"].map((n) => k(n)))).toBe("5 inaanaks are looking");
  });
  it("celebrates when everyone caught him", () => {
    expect(lookingLine([k("Mika", true)])).toBe("Mika got him!");
    expect(lookingLine([k("A", true), k("B", true), k("C", true), k("D", true)])).toBe("All 4 inaanaks got him!");
  });
});

describe("helpedCatchCount", () => {
  it("counts distinct ninongs caught from my sightings", () => {
    const links = [
      { ninong_id: "jun", catch_status: "surrendered" as const, huli_sighting: "s1" },
      { ninong_id: "jun", catch_status: "surrendered" as const, huli_sighting: "s2" },
      { ninong_id: "rey", catch_status: "huli_sent" as const, huli_sighting: "s1" },
      { ninong_id: "boy", catch_status: "surrendered" as const, huli_sighting: "other" },
      { ninong_id: "carlo", catch_status: "surrendered" as const, huli_sighting: null },
    ];
    expect(helpedCatchCount(links, ["s1", "s2"])).toBe(1);
    expect(helpedCatchCount(links, [])).toBe(0);
  });
});

describe("countToday", () => {
  it("uses the Manila calendar day", () => {
    const now = new Date("2026-12-12T01:00:00Z"); // 9:00 AM Dec 12 in Manila
    const rows = [
      { created_at: "2026-12-11T16:30:00Z" }, // 12:30 AM Dec 12 Manila -> today
      { created_at: "2026-12-11T15:30:00Z" }, // 11:30 PM Dec 11 Manila -> yesterday
      { created_at: "2026-12-12T00:59:00Z" },
    ];
    expect(countToday(rows, now)).toBe(2);
  });
});

describe("tallyReactions", () => {
  it("counts per sighting and marks mine", () => {
    const t = tallyReactions(
      [
        { sighting_id: "a", user_id: "me", kind: "huli" },
        { sighting_id: "a", user_id: "x", kind: "huli" },
        { sighting_id: "a", user_id: "x", kind: "haha" },
        { sighting_id: "b", user_id: "x", kind: "nope" },
      ],
      "me",
    );
    expect(t.get("a")).toMatchObject({ huli: 2, haha: 1 });
    expect([...t.get("a")!.mine]).toEqual(["huli"]);
    expect(t.has("b")).toBe(false);
  });
});
