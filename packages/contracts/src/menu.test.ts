import { expect, it } from "vitest";
import { menuInputSchema, priceSchema } from "./menu.js";

it.each(["8000", "8000.5", "8000.50", "0.50"])("acepta el precio %s", (price) => {
  expect(priceSchema.safeParse(price).success).toBe(true);
});

it.each(["0", "0.00", "-5", "8000.505", "8.000,50", "1e3", ""])(
  "rechaza el precio «%s»",
  (price) => {
    expect(priceSchema.safeParse(price).success).toBe(false);
  },
);

it("rechaza el mismo plato dos veces en un día", () => {
  const item = {
    date: "2027-01-04",
    dishId: "11111111-1111-4111-8111-111111111111",
    price: "8000",
    stock: 10,
  };

  expect(menuInputSchema.safeParse({ items: [item, item] }).success).toBe(false);
  expect(
    menuInputSchema.safeParse({ items: [item, { ...item, date: "2027-01-05" }] }).success,
  ).toBe(true);
});
