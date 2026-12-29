import { expect, it } from "vitest";
import { getKitchenDate, getNextServiceDay, getPreviousServiceDay } from "./service-day.js";

const FRIDAY = "2027-01-08";
const SATURDAY = "2027-01-09";
const SUNDAY = "2027-01-10";
const MONDAY = "2027-01-11";

it("saltea el fin de semana para los dos lados", () => {
  expect(getNextServiceDay(FRIDAY)).toBe(MONDAY);
  expect(getPreviousServiceDay(MONDAY)).toBe(FRIDAY);
  expect(getNextServiceDay(MONDAY)).toBe("2027-01-12");
});

it("un sábado o un domingo muestra el lunes", () => {
  expect(getKitchenDate(null, SATURDAY)).toBe(MONDAY);
  expect(getKitchenDate(null, SUNDAY)).toBe(MONDAY);
  expect(getKitchenDate(null, FRIDAY)).toBe(FRIDAY);
});

it("respeta el día de la dirección solo si el local atiende", () => {
  expect(getKitchenDate(MONDAY, FRIDAY)).toBe(MONDAY);
  expect(getKitchenDate(SUNDAY, FRIDAY)).toBe(FRIDAY);
  expect(getKitchenDate("cualquiera", FRIDAY)).toBe(FRIDAY);
});
