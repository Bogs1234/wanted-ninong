import { describe, expect, it } from "vitest";
import { classify, isQuietHours, message, sendAfter } from "../supabase/functions/push/logic";

const F = "fam-1";
// Manila is UTC+8: 22:00 Manila = 14:00 UTC, 07:00 Manila = 23:00 UTC the day before.
const manila = (iso: string) => new Date(`${iso}+08:00`);

describe("quiet hours (Asia/Manila)", () => {
  it("is quiet from 10 PM to 7 AM", () => {
    expect(isQuietHours(manila("2026-12-15T21:59:59"))).toBe(false);
    expect(isQuietHours(manila("2026-12-15T22:00:00"))).toBe(true);
    expect(isQuietHours(manila("2026-12-16T03:00:00"))).toBe(true);
    expect(isQuietHours(manila("2026-12-16T06:59:59"))).toBe(true);
    expect(isQuietHours(manila("2026-12-16T07:00:00"))).toBe(false);
    expect(isQuietHours(manila("2026-12-16T12:00:00"))).toBe(false);
  });

  it("sends at once outside quiet hours", () => {
    const d = manila("2026-12-15T21:59:00");
    expect(sendAfter(d).getTime()).toBe(d.getTime());
  });

  it("waits until 7 AM the next morning when it is late at night", () => {
    expect(sendAfter(manila("2026-12-15T22:00:00")).toISOString()).toBe(manila("2026-12-16T07:00:00").toISOString());
    expect(sendAfter(manila("2026-12-31T23:30:00")).toISOString()).toBe(manila("2027-01-01T07:00:00").toISOString());
  });

  it("waits until 7 AM the same morning after midnight", () => {
    expect(sendAfter(manila("2026-12-16T00:10:00")).toISOString()).toBe(manila("2026-12-16T07:00:00").toISOString());
    expect(sendAfter(manila("2026-12-16T06:59:00")).toISOString()).toBe(manila("2026-12-16T07:00:00").toISOString());
  });
});

describe("classify", () => {
  const sighting = { id: "s1", family_id: F, ninong_id: "n1", spotter_id: "r1", hidden: false };

  it("never fires a sighting alert on insert (the photo is not there yet)", () => {
    expect(classify({ type: "INSERT", table: "sightings", record: { ...sighting, photo_path: null } })).toBeNull();
  });

  it("fires when the photo gets attached", () => {
    const e = classify({
      type: "UPDATE",
      table: "sightings",
      record: { ...sighting, photo_path: "x.jpg" },
      old_record: { ...sighting, photo_path: null },
    });
    expect(e).toEqual({ kind: "sighting", fid: F, sightingId: "s1", ninongId: "n1", spotterId: "r1" });
  });

  it("ignores hidden posts and other sighting updates", () => {
    expect(
      classify({ type: "UPDATE", table: "sightings", record: { ...sighting, photo_path: "x", hidden: true }, old_record: { ...sighting, photo_path: null } }),
    ).toBeNull();
    expect(
      classify({ type: "UPDATE", table: "sightings", record: { ...sighting, photo_path: "x", hidden: true }, old_record: { ...sighting, photo_path: "x" } }),
    ).toBeNull();
  });

  const link = { family_id: F, ninong_id: "n1", inaanak_id: "k1", status: "accepted", huli_sighting: "s1" };
  it("Huli ka: looking -> huli_sent", () => {
    expect(
      classify({ type: "UPDATE", table: "godchild_links", record: { ...link, catch_status: "huli_sent" }, old_record: { ...link, catch_status: "looking" } }),
    ).toEqual({ kind: "huli", fid: F, ninongId: "n1", inaanakId: "k1", sightingId: "s1" });
  });

  it("Surrender: huli_sent -> surrendered", () => {
    expect(
      classify({ type: "UPDATE", table: "godchild_links", record: { ...link, catch_status: "surrendered" }, old_record: { ...link, catch_status: "huli_sent" } }),
    ).toEqual({ kind: "surrender", fid: F, ninongId: "n1", inaanakId: "k1" });
  });

  it("a Huli ka undone by hiding a post sends nothing", () => {
    expect(
      classify({ type: "UPDATE", table: "godchild_links", record: { ...link, catch_status: "looking" }, old_record: { ...link, catch_status: "huli_sent" } }),
    ).toBeNull();
  });

  it("inaanak request on insert", () => {
    expect(classify({ type: "INSERT", table: "godchild_links", record: { ...link, status: "requested", catch_status: "looking" } })).toEqual({
      kind: "ninong_request",
      fid: F,
      ninongId: "n1",
      inaanakId: "k1",
    });
  });

  const mem = { family_id: F, user_id: "u1" };
  it("join request and approval", () => {
    expect(classify({ type: "INSERT", table: "memberships", record: { ...mem, status: "pending" } })).toEqual({ kind: "join_request", fid: F, userId: "u1" });
    expect(classify({ type: "INSERT", table: "memberships", record: { ...mem, status: "approved" } })).toBeNull();
    expect(
      classify({ type: "UPDATE", table: "memberships", record: { ...mem, status: "pending" }, old_record: { ...mem, status: "declined" } }),
    ).toEqual({ kind: "join_request", fid: F, userId: "u1" });
    expect(
      classify({ type: "UPDATE", table: "memberships", record: { ...mem, status: "approved" }, old_record: { ...mem, status: "pending" } }),
    ).toEqual({ kind: "approved", fid: F, userId: "u1" });
    expect(
      classify({ type: "UPDATE", table: "memberships", record: { ...mem, status: "removed" }, old_record: { ...mem, status: "approved" } }),
    ).toBeNull();
  });

  it("ignores rows without a family", () => {
    expect(classify({ type: "INSERT", table: "memberships", record: { user_id: "u1", status: "pending" } })).toBeNull();
  });
});

describe("message", () => {
  const family = "Santos–Reyes Clan";
  it("matches the spec texts, with a place name only", () => {
    const s = message({ kind: "sighting", fid: F, sightingId: "s1", ninongId: "n1", spotterId: "r1" }, { family, ninong: "Ninong Jun", place: "SM North EDSA" });
    expect(s.body).toBe("Ninong Jun spotted at SM North EDSA!");
    expect(s.url).toBe(`/f/${F}/wanted/n1`);
    expect(s.title).toBe(family);
    expect(message({ kind: "huli", fid: F, ninongId: "n1", inaanakId: "k1", sightingId: "s1" }, { family, kid: "Paolo" }).body).toBe(
      "Huli ka, Ninong! Paolo found you.",
    );
    expect(message({ kind: "surrender", fid: F, ninongId: "n1", inaanakId: "k1" }, { family, ninong: "Ninong Jun" }).body).toBe(
      "Ninong Jun surrendered! Aguinaldo is on the way.",
    );
    expect(message({ kind: "join_request", fid: F, userId: "u" }, { family, member: "Tita Lorna" }).body).toBe(
      "Tita Lorna wants to join Santos–Reyes Clan.",
    );
    expect(message({ kind: "approved", fid: F, userId: "u" }, { family }).body).toBe("You're in! Welcome to Santos–Reyes Clan.");
    expect(message({ kind: "ninong_request", fid: F, ninongId: "n1", inaanakId: "k1" }, { family, kid: "Mika" }).body).toBe(
      "Mika wants you on the Wanted list.",
    );
  });
});
