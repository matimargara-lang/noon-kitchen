import type { KitchenOrder, OrderMeal } from "@noon-kitchen/contracts";

export interface KitchenSlot {
  time: string;
  orders: KitchenOrder[];
  /** Cuánto hace falta de cada plato para ese turno (RF-51). */
  meals: OrderMeal[];
}

/** Junta los pedidos de cada turno, que ya llegan ordenados por hora, y suma sus platos. */
export function groupBySlot(orders: KitchenOrder[]): KitchenSlot[] {
  const ordersByTime = Map.groupBy(orders, (order) => order.pickupTime);
  return [...ordersByTime].map(([time, slotOrders]) => ({
    time,
    orders: slotOrders,
    meals: sumMeals(slotOrders.flatMap((order) => order.meals)),
  }));
}

function sumMeals(meals: OrderMeal[]): OrderMeal[] {
  const quantities = new Map<string, number>();
  for (const { name, quantity } of meals) {
    quantities.set(name, (quantities.get(name) ?? 0) + quantity);
  }
  return [...quantities]
    .map(([name, quantity]) => ({ name, quantity }))
    .toSorted((a, b) => a.name.localeCompare(b.name, "es"));
}
