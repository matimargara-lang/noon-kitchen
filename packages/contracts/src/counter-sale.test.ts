import { expect, it } from "vitest";
import { counterSaleInputSchema } from "./counter-sale.js";

const SALAD = { dailyDishId: "11111111-1111-4111-8111-111111111111", quantity: 1 };
const SALE = {
  id: "33333333-3333-4333-8333-333333333333",
  paymentMethod: "cash",
  meals: [SALAD],
};

it("acepta una venta con más viandas que un pedido web", () => {
  const sale = { ...SALE, meals: [{ ...SALAD, quantity: 12 }] };

  expect(counterSaleInputSchema.safeParse(sale).success).toBe(true);
});

it.each([
  ["sin viandas", { ...SALE, meals: [] }],
  ["con un plato repetido", { ...SALE, meals: [SALAD, SALAD] }],
  ["sin medio de pago", { ...SALE, paymentMethod: undefined }],
])("rechaza una venta %s", (_, sale) => {
  expect(counterSaleInputSchema.safeParse(sale).success).toBe(false);
});
