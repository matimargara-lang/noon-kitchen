import { z } from "zod";
import { orderStatusSchema } from "./order.js";
import { timeSchema } from "./pickup.js";
import { orderMealSchema } from "./purchase.js";
import { serviceDateSchema } from "./week.js";

/** Un pedido pagado, como lo ve la cocina. El código sirve para rotular la bolsa. */
export const kitchenOrderSchema = z.object({
  id: z.uuid(),
  code: z.string(),
  pickupTime: timeSchema,
  status: orderStatusSchema.exclude(["pending_payment", "cancelled"]),
  /** Lo que hay que preparar. No incluye los platos que faltan. */
  meals: z.array(orderMealSchema),
  /** Lo que no se puede preparar: hasta que el cliente elija, el pedido no se puede terminar. */
  missingMeals: z.array(orderMealSchema),
});

export type KitchenOrder = z.infer<typeof kitchenOrderSchema>;

/** Cuánto preparar de un plato en un día (RF-50). */
const dishToPrepareSchema = z.object({
  name: z.string(),
  /** Viandas de pedidos ya pagados. */
  reserved: z.int().min(0),
  /** Viandas para vender en el mostrador, contando las que ya se vendieron. */
  forCounter: z.int().min(0),
});

export type DishToPrepare = z.infer<typeof dishToPrepareSchema>;

/** El trabajo de la cocina en un día: el total por plato y los pedidos, por turno. */
export const kitchenDaySchema = z.object({
  date: serviceDateSchema,
  dishes: z.array(dishToPrepareSchema),
  orders: z.array(kitchenOrderSchema),
});

export type KitchenDay = z.infer<typeof kitchenDaySchema>;

/** Si un pedido está listo. Se puede deshacer: es fácil tocar el pedido de al lado (RF-52). */
export const readinessSchema = z.object({ isReady: z.boolean() });

export type Readiness = z.infer<typeof readinessSchema>;
