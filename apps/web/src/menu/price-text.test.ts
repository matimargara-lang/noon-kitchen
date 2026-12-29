import { expect, it } from "vitest";
import { formatPriceText, parsePriceText } from "./price-text.js";

it.each([
  ["8000", "8000"],
  ["8.000", "8000"],
  ["8.000,50", "8000.50"],
  ["8000,5", "8000.5"],
  ["8000.50", "8000.50"],
  [" $ 1.250.000 ", "1250000"],
])("entiende «%s» como %s", (text, price) => {
  expect(parsePriceText(text)).toBe(price);
});

it("muestra los precios como se escriben acá", () => {
  expect(formatPriceText("8000.00")).toBe("8000");
  expect(formatPriceText("8000.50")).toBe("8000,50");
});
