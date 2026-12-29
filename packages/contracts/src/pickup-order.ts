import { z } from "zod";
import { pickupCodeSchema } from "./pickup-code.js";
import { timeSchema } from "./pickup.js";
import { orderMealSchema } from "./purchase.js";
import { serviceDateSchema } from "./week.js";

/** Si un pedido se puede entregar ahora y, si no, por qué. */
const deliverySchema = z.discriminatedUnion("status", [
  z.object({ status: z.literal("allowed") }),
  z.object({ status: z.literal("blocked"), reason: z.string() }),
]);

export type Delivery = z.infer<typeof deliverySchema>;

/** Un pedido como lo ve el mostrador al buscar su código (RF-40). No dice de quién es: alcanza con el código. */
export const pickupOrderSchema = z.object({
  code: pickupCodeSchema,
  date: serviceDateSchema,
  pickupTime: timeSchema,
  /** Si la cocina lo marcó como listo. */
  isReady: z.boolean(),
  meals: z.array(orderMealSchema),
  delivery: deliverySchema,
});

export type PickupOrder = z.infer<typeof pickupOrderSchema>;
