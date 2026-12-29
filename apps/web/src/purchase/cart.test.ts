import type { MenuDay } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { getCartTotal, hasShortage, matchCart, withQuantity, type CartItem } from "./cart.js";

const SUNDAY = new Date("2027-01-03T15:00:00Z");
const SALAD: CartItem = { date: "2027-01-04", dailyDishId: "ensalada", quantity: 2 };
const PIE: CartItem = { date: "2027-01-05", dailyDishId: "tarta", quantity: 1 };

const DAYS: MenuDay[] = [
  createDay("2027-01-04", "ensalada", "8000.00"),
  createDay("2027-01-05", "tarta", "7000.50"),
];

function createDay(date: string, id: string, price: string): MenuDay {
  const dish = { id, name: id, description: "", photoId: null, price, available: 5, tags: [] };
  return { date, closedReason: null, dishes: [dish] };
}

it("suma un plato, cambia su cantidad y lo saca al llegar a cero", () => {
  expect(withQuantity([SALAD], PIE)).toEqual([SALAD, PIE]);
  expect(withQuantity([SALAD, PIE], { ...SALAD, quantity: 3 })).toEqual([
    { ...SALAD, quantity: 3 },
    PIE,
  ]);
  expect(withQuantity([SALAD, PIE], { ...SALAD, quantity: 0 })).toEqual([PIE]);
});

it("arma un pedido por día y los suma con el precio actual del menú", () => {
  const { orders, missing } = matchCart([PIE, SALAD], DAYS, SUNDAY);

  expect(orders.map((order) => order.date)).toEqual(["2027-01-04", "2027-01-05"]);
  expect(getCartTotal(orders)).toBe("23000.50");
  expect(missing).toEqual([]);
});

it("aparta un plato que se sacó del menú", () => {
  const removed = { ...PIE, dailyDishId: "guiso" };

  expect(matchCart([SALAD, removed], DAYS, SUNDAY).missing).toEqual([removed]);
});

it("aparta los platos de hoy cuando cierran las reservas", () => {
  const mondayAtEleven = new Date("2027-01-04T14:00:00Z");

  expect(matchCart([SALAD, PIE], DAYS, mondayAtEleven).missing).toEqual([SALAD]);
});

it("avisa si se pidió más de lo que queda", () => {
  const { orders } = matchCart([{ ...SALAD, quantity: 6 }], DAYS, SUNDAY);

  expect(hasShortage(orders)).toBe(true);
});
