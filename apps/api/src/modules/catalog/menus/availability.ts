import { getCounterStock, type StockSettings } from "@noon-kitchen/contracts";

/** El stock de un plato en un día y lo que ya se ocupó. */
export interface DishStock {
  stock: number;
  /** Viandas de pedidos web. */
  reserved: number;
  /** Viandas vendidas en el mostrador. */
  sold: number;
}

/**
 * Cuántas viandas puede vender todavía la web (RN-18): con 20 y 30 %, se guardan 6 y quedan 14;
 * si ya se reservaron 4, quedan 10. Lo guardado que ya se vendió no se descuenta dos veces.
 */
export function getWebAvailability(
  { stock, reserved, sold }: DishStock,
  settings: StockSettings,
): number {
  const kept = Math.max(0, getCounterStock(stock, settings) - sold);
  // Si bajó el stock o subió el porcentaje, puede haber más reservas que lo que hoy le toca a la web.
  return Math.max(0, stock - reserved - sold - kept);
}

/** Cuántas puede vender el mostrador: todas las que nadie reservó, no solo las guardadas (RN-05). */
export function getCounterAvailability({ stock, reserved, sold }: DishStock): number {
  return Math.max(0, stock - reserved - sold);
}

/** Cuántas hay que preparar para el mostrador: las guardadas, o las que ya vendió si fueron más. */
export function getMealsForCounter(dish: DishStock, settings: StockSettings): number {
  const wanted = Math.max(getCounterStock(dish.stock, settings), dish.sold);
  return Math.min(wanted, getCounterAvailability(dish) + dish.sold);
}
