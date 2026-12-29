import { z } from "zod";

/** Cómo se reparte el stock de cada plato entre la web y el mostrador (RN-18 y RF-13). */
export const stockSettingsSchema = z.object({
  /** Entero, para no arrastrar decimales inexactos. */
  counterPercent: z
    .int("Escribí un número entero.")
    .min(0, "No puede ser menor que 0.")
    .max(100, "No puede ser mayor que 100."),
});

export type StockSettings = z.infer<typeof stockSettingsSchema>;

/** Cuántas viandas se guardan para el mostrador, hacia arriba: con 15 y 30 %, son 5. */
export function getCounterStock(stock: number, { counterPercent }: StockSettings): number {
  return Math.ceil((stock * counterPercent) / 100);
}
