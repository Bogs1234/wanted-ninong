import { describe, expect, it } from "vitest";
import { fitWithin, squareCrop } from "./images";

describe("fitWithin", () => {
  it("scales landscape down to the max on the long side", () => {
    expect(fitWithin(4000, 3000, 1280)).toEqual({ width: 1280, height: 960 });
  });
  it("scales portrait down to the max on the long side", () => {
    expect(fitWithin(3024, 4032, 1280)).toEqual({ width: 960, height: 1280 });
  });
  it("never scales small images up", () => {
    expect(fitWithin(800, 600, 1280)).toEqual({ width: 800, height: 600 });
  });
});

describe("squareCrop", () => {
  it("crops the middle of a portrait photo", () => {
    expect(squareCrop(3024, 4032)).toEqual({ sx: 0, sy: 504, size: 3024 });
  });
  it("crops the middle of a landscape photo", () => {
    expect(squareCrop(4000, 3000)).toEqual({ sx: 500, sy: 0, size: 3000 });
  });
  it("keeps a square as-is", () => {
    expect(squareCrop(512, 512)).toEqual({ sx: 0, sy: 0, size: 512 });
  });
});
