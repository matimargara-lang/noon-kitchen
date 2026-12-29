import { z } from "zod";
import { MAX_MEALS_PER_ORDER, orderMealCountSchema } from "./order.js";
import { timeSchema } from "./pickup.js";
import { priceSchema } from "./menu.js";
import { serviceDateSchema } from "./week.js";

/** Viandas de un cliente para un día y un turno. */
export const orderInputSchema = z.object({
  date: serviceDateSchema,
  pickupTime: timeSchema,
  meals: z
    .array(
      z.object({
        /** El plato de ese día, no el plato: es lo que tiene precio y stock. */
        dailyDishId: z.uuid(),
        quantity: z.int().min(1).max(MAX_MEALS_PER_ORDER),
      }),
    )
    .refine(
      (meals) =>
        orderMealCountSchema.safeParse(meals.reduce((sum, { quantity }) => sum + quantity, 0))
          .success,
      `Cada pedido lleva de 1 a ${MAX_MEALS_PER_ORDER} viandas.`,
    )
    .refine(
      (meals) => new Set(meals.map((meal) => meal.dailyDishId)).size === meals.length,
      "Hay un plato repetido en el mismo día.",
    ),
});

export type OrderInput = z.infer<typeof orderInputSchema>;

/** Una compra: un pedido por cada día (RN-08). */
export const purchaseInputSchema = z.object({
  orders: z
    .array(orderInputSchema)
    .min(1, "Elegí al menos una vianda.")
    .refine(
      (orders) => new Set(orders.map((order) => order.date)).size === orders.length,
      "Hay dos pedidos para el mismo día.",
    ),
});

export type PurchaseInput = z.infer<typeof purchaseInputSchema>;

/** Compra recién hecha: sus viandas y sus turnos quedan guardados hasta `expiresAt` (RN-29). */
export const pendingPurchaseSchema = z.object({
  id: z.uuid(),
  total: priceSchema,
  expiresAt: z.iso.datetime(),
});

export type PendingPurchase = z.infer<typeof pendingPurchaseSchema>;

const CENTS_PER_PESO = 100;

/** Suma precios por cantidad. Cuenta en centavos enteros: con decimales, el total podría no ser exacto. */
export function getTotal(lines: { price: string; quantity: number }[]): string {
  const cents = lines.reduce(
    (sum, { price, quantity }) => sum + Math.round(Number(price) * CENTS_PER_PESO) * quantity,
    0,
  );
  return (cents / CENTS_PER_PESO).toFixed(2);
}
