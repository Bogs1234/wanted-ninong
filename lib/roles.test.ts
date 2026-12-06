import { describe, expect, it } from "vitest";
import { hasRole, isSpotterRole, rolesLabel, toggleRole } from "./roles";

describe("toggleRole", () => {
  it("adds and removes grown-up roles", () => {
    expect(toggleRole([], "ninong")).toEqual(["ninong"]);
    expect(toggleRole(["ninong"], "relative")).toEqual(["relative", "ninong"]);
    expect(toggleRole(["relative", "ninong"], "friend")).toEqual(["relative", "ninong", "friend"]);
    expect(toggleRole(["relative", "ninong"], "ninong")).toEqual(["relative"]);
  });

  it("keeps an Inaanak alone", () => {
    expect(toggleRole(["ninong", "relative"], "inaanak")).toEqual(["inaanak"]);
    expect(toggleRole(["inaanak"], "ninong")).toEqual(["ninong"]);
    expect(toggleRole(["inaanak"], "inaanak")).toEqual([]);
  });
});

describe("rolesLabel", () => {
  it("joins in screen order", () => {
    expect(rolesLabel(["friend"])).toBe("Friend");
    expect(rolesLabel(["ninong", "relative"])).toBe("Relative & Ninong");
    expect(rolesLabel(["friend", "ninong", "relative"])).toBe("Relative, Ninong & Friend");
    expect(rolesLabel([])).toBe("");
  });
});

describe("role checks", () => {
  it("treats friends like relatives", () => {
    expect(isSpotterRole("friend")).toBe(true);
    expect(isSpotterRole("relative")).toBe(true);
    expect(isSpotterRole("ninong")).toBe(false);
    expect(isSpotterRole("inaanak")).toBe(false);
  });

  it("finds a role in the list", () => {
    expect(hasRole({ roles: ["ninong", "friend"] }, "friend")).toBe(true);
    expect(hasRole({ roles: ["ninong", "friend"] }, "relative")).toBe(false);
  });
});
