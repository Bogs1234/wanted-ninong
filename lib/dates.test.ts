import { describe, expect, it } from "vitest";
import { christmasCountdown, manilaDate, timeAgo } from "./dates";

describe("manilaDate", () => {
  it("uses Manila time, not the phone's", () => {
    // 2026-12-06 17:00 UTC is already Dec 7, 1 AM in Manila (UTC+8).
    expect(manilaDate(new Date("2026-12-06T17:00:00Z"))).toEqual([2026, 12, 7]);
  });
});

describe("christmasCountdown", () => {
  it("counts days to Christmas (design sample: Dec 6 -> 19 days)", () => {
    expect(christmasCountdown(new Date("2026-12-06T04:00:00Z"))).toEqual({ label: "CHRISTMAS IN", value: "19 days" });
  });
  it("says 1 day on Christmas Eve", () => {
    expect(christmasCountdown(new Date("2026-12-24T04:00:00Z")).value).toBe("1 day");
  });
  it("flips at Manila midnight", () => {
    // Dec 24, 16:30 UTC = Dec 25, 00:30 Manila
    expect(christmasCountdown(new Date("2026-12-24T16:30:00Z"))).toEqual({ label: "IT’S CHRISTMAS!", value: "Today" });
  });
  it("counts down to Three Kings after Christmas, never 'Christmas in 364 days'", () => {
    expect(christmasCountdown(new Date("2026-12-26T04:00:00Z"))).toEqual({ label: "GAME ENDS IN", value: "11 days" });
    expect(christmasCountdown(new Date("2027-01-05T04:00:00Z"))).toEqual({ label: "GAME ENDS IN", value: "1 day" });
    expect(christmasCountdown(new Date("2027-01-06T04:00:00Z"))).toEqual({ label: "GAME ENDS", value: "Today" });
  });
  it("counts to the coming Christmas outside the season", () => {
    expect(christmasCountdown(new Date("2027-11-25T04:00:00Z")).value).toBe("30 days");
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-12-06T12:00:00Z");
  it.each([
    ["2026-12-06T11:59:30Z", "just now"],
    ["2026-12-06T11:45:00Z", "15 min ago"],
    ["2026-12-06T11:00:00Z", "1 hour ago"],
    ["2026-12-06T07:00:00Z", "5 hours ago"],
    ["2026-12-05T11:00:00Z", "1 day ago"],
    ["2026-12-04T12:00:00Z", "2 days ago"],
  ])("%s -> %s", (iso, text) => {
    expect(timeAgo(iso, now)).toBe(text);
  });
});
