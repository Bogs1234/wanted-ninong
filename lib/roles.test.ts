import { describe, expect, it } from "vitest";
import { dropsInaanak, hasRole, isSpotterRole, lockedRolesFor, rolesLabel, sameRoles, toggleRole } from "./roles";

describe("changing roles after joining", () => {
  it("lets anyone switch unless a challenged Ninong", () => {
    expect(lockedRolesFor(["inaanak"], false)).toEqual([]);
    expect(lockedRolesFor(["ninong", "relative"], false)).toEqual([]);
    expect(lockedRolesFor(["relative"], true)).toEqual([]);
    expect(lockedRolesFor(["ninong", "relative"], true)).toEqual(["ninong", "inaanak"]);
  });

  it("spots dropping Inaanak", () => {
    expect(dropsInaanak(["inaanak"], ["relative"])).toBe(true);
    expect(dropsInaanak(["inaanak"], ["inaanak"])).toBe(false);
    expect(dropsInaanak(["relative"], ["inaanak"])).toBe(false);
  });

  it("ignores order", () => {
    expect(sameRoles(["ninong", "relative"], ["relative", "ninong"])).toBe(true);
    expect(sameRoles(["ninong"], ["ninong", "friend"])).toBe(false);
  });
});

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
