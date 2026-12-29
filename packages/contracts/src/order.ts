import { z } from "zod";

/** En qué está un pedido. `ready`: la cocina lo terminó. `not_picked_up`: nadie lo retiró a tiempo. */
export const ORDER_STATUSES = [
  "pending_payment",
  "confirmed",
  "ready",
  "delivered",
  "not_picked_up",
  "cancelled",
] as const;

export const orderStatusSchema = z.enum(ORDER_STATUSES);

export type OrderStatus = z.infer<typeof orderStatusSchema>;

/** Máximo de viandas en un pedido web (RN-28). */
export const MAX_MEALS_PER_ORDER = 10;

/** Total de viandas de un pedido, sumando todos sus platos. */
export const orderMealCountSchema = z.number().int().min(1).max(MAX_MEALS_PER_ORDER);
