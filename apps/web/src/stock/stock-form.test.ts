import { expect, it } from "vitest";
import { describeStockSplit, readStockForm } from "./stock-form.js";

it.each([
  [30, "De 20 viandas de un plato: 6 para el mostrador y 14 para la web."],
  [0, "La web puede vender todas las viandas."],
  [100, "La web no puede vender nada: todo queda para el mostrador."],
])("explica qué significa guardar %i %%", (counterPercent, text) => {
  expect(describeStockSplit({ counterPercent })).toBe(text);
});

it("no toma un campo vacío como 0 %", () => {
  const form = new FormData();
  form.append("counterPercent", "");

  expect(readStockForm(form)).toEqual({ counterPercent: null });
});
