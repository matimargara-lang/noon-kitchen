import type { WeeklyMenu } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { describeDay, describeMissingDays, getStartingDate, toWeekDays } from "./week-days.js";
import { keyOf } from "./week-draft.js";

const MENU: WeeklyMenu = { monday: "2027-01-04", publishedAt: null, items: [] };
const SALAD = { date: "2027-01-06", dishId: "ensalada", price: "8000", stock: "20" };
const PIE = { date: "2027-01-07", dishId: "tarta", price: "", stock: "5" };

const WEEK = {
  menu: MENU,
  closedDays: [{ date: "2027-01-05", reason: "Feriado" }],
  draft: [SALAD, PIE],
  errors: new Map([[keyOf(PIE), { price: "Escribí un precio." }]]),
  today: "2027-01-05",
};

it("dice qué pasa cada día", () => {
  const days = toWeekDays(WEEK);

  expect(days.map(describeDay)).toEqual(["Pasó", "Cerrado", "1 plato", "Revisar", "0 platos"]);
});

it("avisa qué días faltan, sin contar los cerrados ni los que pasaron", () => {
  expect(describeMissingDays(toWeekDays(WEEK))).toBe("Falta cargar: viernes.");
  expect(describeMissingDays(toWeekDays({ ...WEEK, today: "2027-01-04", draft: [] }))).toBe(
    "Falta cargar: lunes, miércoles, jueves y viernes.",
  );
  expect(describeMissingDays(toWeekDays({ ...WEEK, closedDays: [], today: "2027-02-01" }))).toBe(
    "Todos los días tienen platos.",
  );
});

it("empieza por el primer día que se puede cambiar", () => {
  expect(getStartingDate(toWeekDays(WEEK))).toBe("2027-01-06");
});

it("empieza por el lunes si la semana ya terminó", () => {
  expect(getStartingDate(toWeekDays({ ...WEEK, today: "2027-02-01" }))).toBe("2027-01-04");
});
