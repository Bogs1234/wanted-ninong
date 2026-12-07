import { describe, expect, it } from "vitest";
import {
  HOST_LOGIN_DOMAIN,
  hasAnyPassword,
  hasHostPassword,
  hasPlayerPassword,
  newHostLogin,
  newPlayerLogin,
  passwordError,
  passwordOk,
} from "./hostLogin";

describe("host login", () => {
  it("makes a random login name on the never-delivered domain", () => {
    const a = newHostLogin();
    expect(a).toMatch(/^h-[0-9a-f]{16}@hosts\.wanted-ninong\.invalid$/);
    expect(newHostLogin()).not.toBe(a);
  });

  it("knows who has a host password", () => {
    expect(hasHostPassword({ email: `h-abc@${HOST_LOGIN_DOMAIN}` })).toBe(true);
    expect(hasHostPassword({ email: "someone@example.com" })).toBe(false);
    expect(hasHostPassword({ email: null })).toBe(false);
    expect(hasHostPassword(null)).toBe(false);
  });

  it("makes player login names on their own domain", () => {
    const p = newPlayerLogin();
    expect(p).toMatch(/^p-[0-9a-f]{16}@players\.wanted-ninong\.invalid$/);
    expect(hasPlayerPassword({ email: p })).toBe(true);
    expect(hasHostPassword({ email: p })).toBe(false);
    expect(hasAnyPassword({ email: p })).toBe(true);
    expect(hasAnyPassword({ email: newHostLogin() })).toBe(true);
    expect(hasAnyPassword({ email: null })).toBe(false);
  });

  it("needs at least 8 characters", () => {
    expect(passwordOk("1234567")).toBe(false);
    expect(passwordOk("parol-26")).toBe(true);
  });

  it("uses friendly words", () => {
    expect(passwordError({ message: "Invalid login credentials" })).toMatch(/don’t match/);
    expect(passwordError({ message: "TOO_MANY_TRIES" })).toMatch(/Too many tries/);
    expect(passwordError({ message: "Password should be at least 8 characters." })).toMatch(/at least 8/);
    expect(passwordError(new Error("Failed to fetch"))).toMatch(/No internet/);
  });
});
