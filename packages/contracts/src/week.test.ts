import { expect, it } from "vitest";
import { getServiceDays, mondaySchema } from "./week.js";

it("da los cinco días de atención, aunque la semana cruce de mes", () => {
  expect(getServiceDays("2027-03-29")).toEqual([
    "2027-03-29",
    "2027-03-30",
    "2027-03-31",
    "2027-04-01",
    "2027-04-02",
  ]);
});

it("acepta un lunes y rechaza otro día", () => {
  expect(mondaySchema.safeParse("2027-01-04").success).toBe(true);
  expect(mondaySchema.safeParse("2027-01-05").success).toBe(false);
});

it("rechaza una fecha que no existe", () => {
  expect(mondaySchema.safeParse("2027-02-30").success).toBe(false);
});
