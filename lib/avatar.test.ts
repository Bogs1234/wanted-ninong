import { describe, expect, it } from "vitest";
import { AVATAR_COLORS, colorFor, initialOf } from "./avatar";

describe("initialOf", () => {
  it("skips family titles", () => {
    expect(initialOf("Ninong Jun")).toBe("J");
    expect(initialOf("Tita Lorna")).toBe("L");
    expect(initialOf("ninang bea")).toBe("B");
  });
  it("uses the first word when there is no title", () => {
    expect(initialOf("Mika")).toBe("M");
    expect(initialOf("  paolo  ")).toBe("P");
  });
  it("falls back to the title itself when that is all there is", () => {
    expect(initialOf("Ninong")).toBe("N");
  });
  it("handles empty names", () => {
    expect(initialOf("")).toBe("?");
  });
});

describe("colorFor", () => {
  it("is stable for the same seed", () => {
    expect(colorFor("Ninong Jun")).toBe(colorFor("Ninong Jun"));
  });
  it("always returns one of the palette colours", () => {
    for (const s of ["a", "Mika", "Tita Lorna", "Ninong Carlo", "Ñino"]) {
      expect(AVATAR_COLORS).toContain(colorFor(s));
    }
  });
});
