import type { StockSettings } from "@noon-kitchen/contracts";

const ALL_PERCENT = 100;

/**
 * Con cuánto stock le queda a la web una sola vianda para vender: con el 30 % para el mostrador,
 * son 2. `null` si todo se guarda para el mostrador: ahí la web no vende nada.
 */
export function getStockForOneSale({ counterPercent }: StockSettings): number | null {
  if (counterPercent === ALL_PERCENT) return null;
  return Math.ceil(ALL_PERCENT / (ALL_PERCENT - counterPercent));
}
