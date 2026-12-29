import { getCounterStock } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { getStockForOneSale } from "./one-sale-stock.js";

it.each([0, 1, 30, 50, 67, 99])("con el %i %% para el mostrador, la web vende una", (percent) => {
  const settings = { counterPercent: percent };

  const stock = getStockForOneSale(settings) ?? 0;

  expect(stock - getCounterStock(stock, settings)).toBe(1);
});

it("no hay stock que alcance si todo se guarda para el mostrador", () => {
  expect(getStockForOneSale({ counterPercent: 100 })).toBeNull();
});
