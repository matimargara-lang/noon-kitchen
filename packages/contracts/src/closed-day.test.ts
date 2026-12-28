import { expect, it } from "vitest";
import { closedDaySchema } from "./closed-day.js";

it("acepta un día de lunes a viernes con su motivo", () => {
  expect(closedDaySchema.safeParse({ date: "2027-01-01", reason: "Año Nuevo" }).success).toBe(true);
});

it.each(["2027-01-02", "2027-01-03"])(
  "rechaza el fin de semana (%s): el local ya no abre",
  (date) => {
    expect(closedDaySchema.safeParse({ date, reason: "Feriado" }).success).toBe(false);
  },
);

it("rechaza un motivo vacío", () => {
  expect(closedDaySchema.safeParse({ date: "2027-01-01", reason: "  " }).success).toBe(false);
});

it.each(["", "mañana", "2027-02-30"])("rechaza «%s», que no es una fecha", (date) => {
  const result = closedDaySchema.safeParse({ date, reason: "Feriado" });

  expect(result.error?.issues[0]?.message).toBe("Elegí una fecha válida.");
});
