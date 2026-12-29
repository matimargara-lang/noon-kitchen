import type { WeeklyMenu } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { keyOf, readDraft, repeatWeek, suggestPrice } from "./week-draft.js";

const SALAD = "11111111-1111-4111-8111-111111111111";
const PIE = "22222222-2222-4222-8222-222222222222";
const EMPTY_WEEK: WeeklyMenu = { monday: "2026-12-28", publishedAt: null, items: [] };

it("convierte lo escrito en el menú que espera la API", () => {
  const draft = [{ date: "2027-01-04", dishId: SALAD, price: "8.000,50", stock: "20" }];

  expect(readDraft(draft)).toEqual({
    ok: true,
    input: { items: [{ date: "2027-01-04", dishId: SALAD, price: "8000.50", stock: 20 }] },
  });
});

it("señala el plato y el dato que están mal", () => {
  const good = { date: "2027-01-04", dishId: SALAD, price: "8000", stock: "20" };
  const bad = { date: "2027-01-04", dishId: PIE, price: "", stock: "2,5" };

  expect(readDraft([good, bad])).toEqual({
    ok: false,
    errors: new Map([
      [
        keyOf(bad),
        {
          price: "Escribí un precio válido, por ejemplo 8000 u 8000,50.",
          stock: "El stock es un número entero.",
        },
      ],
    ]),
  });
});

it("repite la semana anterior sin los días cerrados ni los platos dados de baja", () => {
  const offer = {
    id: "33333333-3333-4333-8333-333333333333",
    price: "7000.50",
    stock: 10,
    isAvailable: true,
  };
  const previous: WeeklyMenu = {
    ...EMPTY_WEEK,
    items: [
      { ...offer, date: "2026-12-28", dishId: SALAD },
      { ...offer, date: "2026-12-28", dishId: PIE },
      { ...offer, date: "2026-12-29", dishId: SALAD },
    ],
  };

  const repeated = repeatWeek(previous, {
    openDates: new Set(["2027-01-04"]),
    activeDishIds: new Set([SALAD]),
  });

  expect(repeated).toEqual([{ date: "2027-01-04", dishId: SALAD, price: "7000,50", stock: "10" }]);
});

it("sugiere el precio de la misma semana antes que el de la anterior", () => {
  const previous: WeeklyMenu = {
    ...EMPTY_WEEK,
    items: [
      {
        id: "33333333-3333-4333-8333-333333333333",
        date: "2026-12-28",
        dishId: SALAD,
        price: "7000.00",
        stock: 10,
        isAvailable: true,
      },
    ],
  };
  const draft = [{ date: "2027-01-04", dishId: SALAD, price: "8000", stock: "20" }];

  expect(suggestPrice(SALAD, draft, previous)).toBe("8000");
  expect(suggestPrice(SALAD, [], previous)).toBe("7000");
  expect(suggestPrice(PIE, draft, previous)).toBe("");
});
