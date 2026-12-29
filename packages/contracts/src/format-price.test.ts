import { expect, it } from "vitest";
import { formatPrice } from "./format-price.js";

it.each([
  ["8000.00", "$ 8.000"],
  ["8000.50", "$ 8.000,50"],
])("muestra %s como «%s»", (price, text) => {
  // `Intl` separa el signo con un espacio que no se corta.
  expect(formatPrice(price).replace("\u00a0", " ")).toBe(text);
});
