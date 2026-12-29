import { expect, it } from "vitest";
import { getCounterStock, stockSettingsSchema } from "./stock.js";

it.each([
  [20, 30, 6],
  [15, 30, 5],
  [1, 30, 1],
  [20, 0, 0],
  [20, 100, 20],
])("de %i viandas, con %i %% guarda %i", (stock, counterPercent, kept) => {
  expect(getCounterStock(stock, { counterPercent })).toBe(kept);
});

it.each([-1, 101, 12.5, null])("rechaza %s como porcentaje", (counterPercent) => {
  expect(stockSettingsSchema.safeParse({ counterPercent }).success).toBe(false);
});
