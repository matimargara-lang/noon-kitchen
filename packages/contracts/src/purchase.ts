import { z } from "zod";
import { MAX_MEALS_PER_ORDER, orderMealCountSchema, orderStatusSchema } from "./order.js";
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

/** Un plato de un pedido y cuántas viandas lleva. */
export const orderMealSchema = z.object({ name: z.string(), quantity: z.int().min(1) });

export type OrderMeal = z.infer<typeof orderMealSchema>;

/** Un plato que el local no puede preparar y espera que el cliente elija qué hacer (RF-35). */
export const missingMealSchema = orderMealSchema.extend({
  id: z.uuid(),
  /** Lo que se pagó por cada vianda: lo que se devuelve si no elige otro plato. */
  price: priceSchema,
});

export type MissingMeal = z.infer<typeof missingMealSchema>;

/** El plato que el cliente elige en lugar del que falta. Va la misma cantidad. */
export const replacementInputSchema = z.object({ dailyDishId: z.uuid() });

export type ReplacementInput = z.infer<typeof replacementInputSchema>;

/** Lo que se devuelve de un pedido, por el mismo medio de pago (RN-09). Puede ser solo una parte (RN-12). */
export const orderRefundSchema = z.object({
  amount: priceSchema,
  status: z.enum(["pending", "done"]),
});

export type OrderRefund = z.infer<typeof orderRefundSchema>;

/** Pedido de un día, como lo ve quien lo compró (RF-26). */
export const customerOrderSchema = z.object({
  id: z.uuid(),
  purchaseId: z.uuid(),
  date: serviceDateSchema,
  pickupTime: timeSchema,
  status: orderStatusSchema,
  /** Lo que se muestra para retirar (RN-13). Recién existe con el pago acreditado. */
  pickupCode: z.string().nullable(),
  /** Lo que se retira. No incluye los platos que faltan. */
  meals: z.array(orderMealSchema),
  missingMeals: z.array(missingMealSchema),
  /** Lo que cuesta ahora, sin lo que ya se devolvió: es lo que se devuelve si se cancela en término. */
  total: priceSchema,
  refund: orderRefundSchema.nullable(),
});

export type CustomerOrder = z.infer<typeof customerOrderSchema>;

/** Una compra y cómo salió su pago (RF-23 y RF-24). */
export const purchaseDetailSchema = pendingPurchaseSchema.extend({
  status: z.enum(["pending_payment", "paid", "expired"]),
  /** Se rechazaron todos los intentos de pago. Mientras no venza, se puede probar de nuevo. */
  wasRejected: z.boolean(),
  /** Un pago que no se pudo usar, por ejemplo por llegar tarde, y se devuelve entero (RN-29). */
  refund: orderRefundSchema.shape.status.nullable(),
  orders: z.array(customerOrderSchema),
});

export type PurchaseDetail = z.infer<typeof purchaseDetailSchema>;

const CENTS_PER_PESO = 100;

/** Suma precios por cantidad. Cuenta en centavos enteros: con decimales, el total podría no ser exacto. */
export function getTotal(lines: { price: string; quantity: number }[]): string {
  const cents = lines.reduce(
    (sum, { price, quantity }) => sum + Math.round(Number(price) * CENTS_PER_PESO) * quantity,
    0,
  );
  return (cents / CENTS_PER_PESO).toFixed(2);
}
