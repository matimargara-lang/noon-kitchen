import { expect, it } from "vitest";
import { describeHours } from "./describe-hours.js";

it("escribe las horas en punto sin los minutos", () => {
  expect(describeHours({ opensAt: "11:30", closesAt: "15:00" })).toBe("de 11:30 a 15");
  expect(describeHours({ opensAt: "12:00", closesAt: "14:45" })).toBe("de 12 a 14:45");
});
