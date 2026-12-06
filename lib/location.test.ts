import { describe, expect, it } from "vitest";
import { isSpot, locationMessage, safePlaceKind } from "./location";

describe("safePlaceKind", () => {
  it("finds home and office in English and Tagalog", () => {
    expect(safePlaceKind("My home")).toBe("home");
    expect(safePlaceKind("Bahay ni Lola")).toBe("home");
    expect(safePlaceKind("My office")).toBe("office");
    expect(safePlaceKind("Opisina")).toBe("office");
    expect(safePlaceKind("Gym")).toBe("other");
    expect(safePlaceKind("Homestead")).toBe("other");
  });
});

describe("location helpers", () => {
  it("tells a reading from a problem", () => {
    expect(isSpot({ lat: 14.6, lng: 121 })).toBe(true);
    expect(isSpot("denied")).toBe(false);
  });
  it("has plain words for every problem", () => {
    for (const p of ["denied", "unavailable", "unsupported"] as const) {
      expect(locationMessage(p)).not.toMatch(/geolocation|permission|GPS|error/i);
    }
  });
});
