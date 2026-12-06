import { describe, expect, it } from "vitest";
import { ampersandNames, cleanCode, isKid, newsBadges, roleLine } from "./families";

const base = { status: "approved" as const, role: "relative" as const, is_host: false, kid_names: null, ninong_count: null };

describe("roleLine", () => {
  it("ninong lists his kids with &", () => {
    expect(roleLine({ ...base, role: "ninong", kid_names: ["Mika", "Paolo", "Bea"] })).toBe("Ninong of Mika, Paolo & Bea");
    expect(roleLine({ ...base, role: "ninong", kid_names: [] })).toBe("Ninong");
    expect(roleLine({ ...base, role: "friend" })).toBe("Spotter");
  });
  it("host spotter", () => {
    expect(roleLine({ ...base, is_host: true })).toBe("Host · Spotter");
  });
  it("inaanak counts ninongs", () => {
    expect(roleLine({ ...base, role: "inaanak", ninong_count: 1 })).toBe("Inaanak · 1 ninong to catch");
    expect(roleLine({ ...base, role: "inaanak", ninong_count: 3 })).toBe("Inaanak · 3 ninongs to catch");
  });
  it("pending says nothing about the family", () => {
    expect(roleLine({ ...base, status: "pending", role: "ninong", kid_names: ["X"] })).toBe("Waiting for the host to say yes");
  });
});

describe("newsBadges", () => {
  it("join requests first, then sightings", () => {
    expect(newsBadges({ status: "approved", new_sightings: 1, join_requests: 2 })).toEqual(["2 want to join", "1 new sighting"]);
    expect(newsBadges({ status: "approved", new_sightings: 3, join_requests: 1 })).toEqual(["1 wants to join", "3 new sightings"]);
  });
  it("nothing for zero, null or pending", () => {
    expect(newsBadges({ status: "approved", new_sightings: 0, join_requests: null })).toEqual([]);
    expect(newsBadges({ status: "pending", new_sightings: 5, join_requests: 5 })).toEqual([]);
  });
});

describe("helpers", () => {
  it("ampersandNames", () => {
    expect(ampersandNames([])).toBe("");
    expect(ampersandNames(["Andrea", "Lucas"])).toBe("Andrea & Lucas");
  });
  it("cleanCode drops confusable letters", () => {
    expect(cleanCode("parol7!")).toBe("PAR7");
    expect(cleanCode(" y77d77 ")).toBe("Y77D77");
  });
  it("isKid: any inaanak membership", () => {
    expect(isKid([{ role: "ninong" }, { role: "inaanak" }])).toBe(true);
    expect(isKid([{ role: "relative" }])).toBe(false);
  });
});
