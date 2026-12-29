import { expect, it } from "vitest";
import { findCenterArea } from "./fit-photo.js";

it("usa toda la imagen si ya tiene la proporción justa", () => {
  expect(findCenterArea(4000, 3000)).toEqual({ x: 0, y: 0, width: 4000, height: 3000 });
});

it("recorta los costados de una foto apaisada y los extremos de una vertical", () => {
  expect(findCenterArea(2000, 750)).toEqual({ x: 500, y: 0, width: 1000, height: 750 });
  expect(findCenterArea(1200, 1600)).toEqual({ x: 0, y: 350, width: 1200, height: 900 });
});
