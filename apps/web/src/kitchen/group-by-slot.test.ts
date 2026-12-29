import type { KitchenOrder, OrderMeal } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { groupBySlot } from "./group-by-slot.js";

function createOrder(pickupTime: string, meals: OrderMeal[]): KitchenOrder {
  return { id: "pedido", code: "BCD234", pickupTime, status: "confirmed", meals, missingMeals: [] };
}

it("suma los platos de cada turno, sin mezclarlos con los de otro", () => {
  const slots = groupBySlot([
    createOrder("12:00", [{ name: "Tarta", quantity: 1 }]),
    createOrder("12:30", [
      { name: "Tarta", quantity: 2 },
      { name: "Bowl", quantity: 1 },
    ]),
    createOrder("12:30", [{ name: "Tarta", quantity: 3 }]),
  ]);

  expect(slots.map(({ time, meals }) => ({ time, meals }))).toEqual([
    { time: "12:00", meals: [{ name: "Tarta", quantity: 1 }] },
    {
      time: "12:30",
      meals: [
        { name: "Bowl", quantity: 1 },
        { name: "Tarta", quantity: 5 },
      ],
    },
  ]);
});
