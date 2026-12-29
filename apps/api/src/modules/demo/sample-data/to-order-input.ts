import type { OrderInput } from "@noon-kitchen/contracts";
import type { SampleDay } from "./sample-menus.service.js";
import type { SampleOrder } from "./sample-purchases.js";

/** Pasa un pedido de ejemplo a lo que recibe la compra. El pedido dice con un número cuál de esos `days` le toca. */
export function toOrderInput(
  { day, pickupTime, quantities }: SampleOrder,
  days: SampleDay[],
): OrderInput {
  const sampleDay = days[day];
  if (!sampleDay) throw new Error("Faltan días para los pedidos de ejemplo.");
  const meals = sampleDay.dailyDishIds
    .map((dailyDishId, index) => ({ dailyDishId, quantity: quantities[index] ?? 0 }))
    .filter(({ quantity }) => quantity > 0);
  return { date: sampleDay.date, pickupTime, meals };
}
