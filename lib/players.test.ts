import { describe, expect, it } from "vitest";
import { canSwitchTo, otherPlayers, park, parsePlayers, removePlayer, takeSession, upsertHint, type Player } from "./players";

const tokens = { access_token: "a1", refresh_token: "r1" };
const mama = { id: "mama", name: "Tita Lorna", buddy: "star" as const, santaHat: true, hostLogin: null };
const papa = { id: "papa", name: "Tito Ben", buddy: null, santaHat: false, hostLogin: "h-1@hosts.wanted-ninong.invalid" };
const mika = { id: "mika", name: "Mika", buddy: "gift" as const, santaHat: true, hostLogin: null };

describe("parsePlayers", () => {
  it("drops junk, duplicates and host sign-ins", () => {
    const raw = JSON.stringify([
      { ...mika, session: tokens },
      { ...mika, name: "dup", session: null },
      { ...papa, session: tokens },
      { id: 3, name: "bad" },
      { ...mama, buddy: "dragon", session: null },
    ]);
    const list = parsePlayers(raw);
    expect(list.map((p) => p.id)).toEqual(["mika", "papa"]);
    expect(list[0].session).toEqual(tokens);
    expect(list[1].session).toBeNull();
  });
  it("empty or broken storage is an empty list", () => {
    expect(parsePlayers(null)).toEqual([]);
    expect(parsePlayers("{oops")).toEqual([]);
    expect(parsePlayers('{"id":"x"}')).toEqual([]);
  });
});

describe("park and switch", () => {
  it("parks a kid with their sign-in, then hands it out once", () => {
    let list = park([], mika, tokens);
    expect(list[0].session).toEqual(tokens);
    const taken = takeSession(list, "mika");
    expect(taken.session).toEqual(tokens);
    list = taken.list;
    expect(list[0].session).toBeNull();
    expect(takeSession(list, "mika").session).toBeNull();
  });
  it("never keeps a host's sign-in", () => {
    const list = park([], papa, tokens);
    expect(list[0].session).toBeNull();
    expect(canSwitchTo(list[0])).toBe(true); // by password
  });
  it("refreshing a hint keeps the saved sign-in and the order", () => {
    let list = park(park([], mika, tokens), mama, { access_token: "a2", refresh_token: "r2" });
    list = upsertHint(list, { ...mika, name: "Mika B." });
    expect(list.map((p) => p.name)).toEqual(["Mika B.", "Tita Lorna"]);
    expect(list[0].session).toEqual(tokens);
  });
  it("becoming a host drops a saved sign-in", () => {
    const list = upsertHint(park([], mama, tokens), { ...mama, hostLogin: "h-2@hosts.wanted-ninong.invalid" });
    expect(list[0].session).toBeNull();
  });
  it("a kid with no saved sign-in can't be switched in", () => {
    const p: Player = { ...mika, session: null };
    expect(canSwitchTo(p)).toBe(false);
  });
  it("others and remove", () => {
    const list = park(park([], mika, tokens), mama, null);
    expect(otherPlayers(list, "mama").map((p) => p.id)).toEqual(["mika"]);
    expect(removePlayer(list, "mika").map((p) => p.id)).toEqual(["mama"]);
  });
});
