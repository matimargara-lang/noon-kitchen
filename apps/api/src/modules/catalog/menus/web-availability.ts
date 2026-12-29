import { getCounterStock, type StockSettings } from "@noon-kitchen/contracts";

interface DishStock {
  stock: number;
  reserved?: number;
  settings: StockSettings;
}

/**
 * Cuántas viandas puede vender todavía la web (RN-18): con 20 y 30 %, se guardan 6 y quedan 14;
 * si ya se reservaron 4, quedan 10.
 */
export function getWebAvailability({ stock, reserved = 0, settings }: DishStock): number {
  const forWeb = stock - getCounterStock(stock, settings);
  // Si bajó el stock o subió el porcentaje, puede haber más reservas que lo que hoy le toca a la web.
  return Math.max(0, forWeb - reserved);
}
