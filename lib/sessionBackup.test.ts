import { describe, expect, it } from "vitest";
import { backupFor, parseBackup, shouldBackUp } from "./sessionBackup";

const kid = { id: "mika", is_anonymous: true, email: null };
const hostNoPassword = { id: "papa", is_anonymous: true, email: null };
const host = { id: "papa", is_anonymous: false, email: "h-1@hosts.wanted-ninong.invalid" };

describe("shouldBackUp", () => {
  it("backs up everyone but a host with a password", () => {
    expect(shouldBackUp(kid)).toBe(true);
    expect(shouldBackUp(hostNoPassword)).toBe(true);
    expect(shouldBackUp(host)).toBe(false);
    expect(shouldBackUp({ id: "lorna", is_anonymous: false, email: "p-1@players.wanted-ninong.invalid" })).toBe(true);
    expect(shouldBackUp({ id: "" })).toBe(false);
  });
});

describe("backupFor", () => {
  it("keeps the user id and refresh token, never the access token", () => {
    expect(backupFor({ refresh_token: "r1", user: kid })).toEqual({ userId: "mika", refresh_token: "r1" });
  });
  it("clears for a host with a password", () => {
    expect(backupFor({ refresh_token: "r1", user: host })).toBeNull();
  });
});

describe("parseBackup", () => {
  it("reads a good backup", () => {
    expect(parseBackup(JSON.stringify({ userId: "mika", refresh_token: "r1" }))).toEqual({
      userId: "mika",
      refresh_token: "r1",
    });
  });
  it("drops junk", () => {
    expect(parseBackup(null)).toBeNull();
    expect(parseBackup("{bad")).toBeNull();
    expect(parseBackup("[]")).toBeNull();
    expect(parseBackup(JSON.stringify({ userId: "mika" }))).toBeNull();
    expect(parseBackup(JSON.stringify({ userId: "", refresh_token: "r1" }))).toBeNull();
  });
});
