import { expect, it } from "vitest";
import { getTotal, purchaseInputSchema } from "./purchase.js";

const SALAD_ID = "11111111-1111-4111-8111-111111111111";
const PIE_ID = "22222222-2222-4222-8222-222222222222";
const ORDER = {
  date: "2027-01-04",
  pickupTime: "12:00",
  meals: [{ dailyDishId: SALAD_ID, quantity: 1 }],
};

function isValid(orders: object[]): boolean {
  return purchaseInputSchema.safeParse({ orders }).success;
}

it("acepta un pedido por cada día", () => {
  expect(isValid([ORDER, { ...ORDER, date: "2027-01-05" }])).toBe(true);
});

it("rechaza una compra vacía y dos pedidos para el mismo día", () => {
  expect(isValid([])).toBe(false);
  expect(isValid([ORDER, { ...ORDER, pickupTime: "13:00" }])).toBe(false);
});

it("cuenta las viandas de todos los platos para el máximo de 10", () => {
  const meals = [
    { dailyDishId: SALAD_ID, quantity: 6 },
    { dailyDishId: PIE_ID, quantity: 5 },
  ];

  expect(isValid([{ ...ORDER, meals }])).toBe(false);
});

it("suma centavos sin perder exactitud", () => {
  expect(
    getTotal([
      { price: "0.10", quantity: 3 },
      { price: "8500.50", quantity: 2 },
    ]),
  ).toBe("17001.30");
});
