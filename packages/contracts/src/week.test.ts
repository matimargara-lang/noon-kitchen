import { expect, it } from "vitest";
import { getDaysLeft, getMondayOf, getServiceDays, getShopDate, mondaySchema } from "./week.js";

it("da los cinco días de atención, aunque la semana cruce de mes", () => {
  expect(getServiceDays("2027-03-29")).toEqual([
    "2027-03-29",
    "2027-03-30",
    "2027-03-31",
    "2027-04-01",
    "2027-04-02",
  ]);
});

it("deja solo los días que no pasaron, contando hoy", () => {
  expect(getDaysLeft("2027-01-04", "2027-01-07")).toEqual(["2027-01-07", "2027-01-08"]);
  expect(getDaysLeft("2027-01-04", "2027-01-09")).toEqual([]);
  expect(getDaysLeft("2027-01-04", "2026-12-28")).toHaveLength(5);
});

it("acepta un lunes y rechaza otro día", () => {
  expect(mondaySchema.safeParse("2027-01-04").success).toBe(true);
  expect(mondaySchema.safeParse("2027-01-05").success).toBe(false);
});

it("rechaza una fecha que no existe", () => {
  expect(mondaySchema.safeParse("2027-02-30").success).toBe(false);
});

it("encuentra el lunes de cualquier día de la semana", () => {
  expect(getMondayOf("2027-01-04")).toBe("2027-01-04");
  expect(getMondayOf("2027-01-08")).toBe("2027-01-04");
  expect(getMondayOf("2027-01-10")).toBe("2027-01-04");
});

it("usa la fecha del local aunque en otro lado ya sea mañana", () => {
  expect(getShopDate(new Date("2027-01-05T02:00:00Z"))).toBe("2027-01-04");
});
