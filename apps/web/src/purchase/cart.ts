import {
  getTotal,
  isOpenForOrders,
  MAX_MEALS_PER_ORDER,
  serviceDateSchema,
  type MenuDay,
  type OfferedDish,
} from "@noon-kitchen/contracts";
import { z } from "zod";

/**
 * Un plato elegido para un día. Solo dice cuál y cuántos: el nombre, el precio y lo disponible
 * salen siempre del menú, porque pueden cambiar mientras tanto.
 */
const cartItemSchema = z.object({
  date: serviceDateSchema,
  dailyDishId: z.uuid(),
  quantity: z.int().min(1).max(MAX_MEALS_PER_ORDER),
});

export const cartSchema = z.array(cartItemSchema);

export type CartItem = z.infer<typeof cartItemSchema>;

/** Deja esa cantidad del plato. Con 0, lo saca. */
export function withQuantity(items: CartItem[], changed: CartItem): CartItem[] {
  const isKnown = items.some((item) => item.dailyDishId === changed.dailyDishId);
  const updated = isKnown
    ? items.map((item) => (item.dailyDishId === changed.dailyDishId ? changed : item))
    : [...items, changed];
  return updated.filter((item) => item.quantity > 0);
}

export function countMeals(items: { quantity: number }[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

/** «1 vianda» o «3 viandas». */
export function describeMeals(count: number): string {
  return count === 1 ? "1 vianda" : `${count} viandas`;
}

interface CartLine {
  dish: OfferedDish;
  quantity: number;
}

/** Lo elegido para un día, con los datos actuales de cada plato. */
export interface CartOrder {
  date: string;
  lines: CartLine[];
}

interface MatchedCart {
  orders: CartOrder[];
  /** Platos que ya no se pueden pedir: se sacaron del menú, o el día cerró. */
  missing: CartItem[];
}

/** Junta lo elegido con el menú actual, ordenado por día. */
export function matchCart(items: CartItem[], days: MenuDay[], now: Date): MatchedCart {
  const openDays = days.filter((day) => isOpenForOrders(day.date, now));
  const orders = openDays
    .map(({ date, dishes }) => ({
      date,
      lines: dishes.flatMap((dish) => {
        const item = items.find(({ dailyDishId }) => dailyDishId === dish.id);
        return item ? [{ dish, quantity: item.quantity }] : [];
      }),
    }))
    .filter((order) => order.lines.length > 0);

  const matchedIds = new Set(orders.flatMap(({ lines }) => lines.map(({ dish }) => dish.id)));
  return { orders, missing: items.filter((item) => !matchedIds.has(item.dailyDishId)) };
}

export function getCartTotal(orders: CartOrder[]): string {
  return getTotal(
    orders.flatMap(({ lines }) =>
      lines.map(({ dish, quantity }) => ({ price: dish.price, quantity })),
    ),
  );
}

/** Si se pidió más de lo que queda de algún plato. */
export function hasShortage(orders: CartOrder[]): boolean {
  return orders.some(({ lines }) => lines.some(({ dish, quantity }) => quantity > dish.available));
}
