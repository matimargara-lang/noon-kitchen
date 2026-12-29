import { expect, it } from "vitest";
import { formatWeek } from "./format-date.js";

it("nombra el mes una sola vez si la semana no lo cruza", () => {
  expect(formatWeek("2027-01-04")).toBe("4 al 8 de enero");
});

it("nombra los dos meses si la semana los cruza", () => {
  expect(formatWeek("2026-12-28")).toBe("28 de diciembre al 1 de enero");
});
