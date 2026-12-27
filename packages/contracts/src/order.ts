import { z } from "zod";

/** Máximo de viandas en un pedido web (RN-28). */
export const MAX_MEALS_PER_ORDER = 10;

/** Total de viandas de un pedido, sumando todos sus platos. */
export const orderMealCountSchema = z.number().int().min(1).max(MAX_MEALS_PER_ORDER);
