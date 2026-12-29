import { z } from "zod";
import { priceSchema } from "./menu.js";
import { serviceDateSchema } from "./week.js";

/** Plata que el proveedor de pagos no pudo devolver, como la ve el administrador (RF-38). */
export const failedRefundSchema = z.object({
  id: z.uuid(),
  amount: priceSchema,
  /** El día del pedido cancelado. `null` si se devuelve un pago entero porque llegó tarde (RN-29). */
  orderDate: serviceDateSchema.nullable(),
  /** Cuándo se cobró: el proveedor deja de aceptar la devolución un tiempo después. */
  paidAt: z.iso.datetime(),
  /** El número del cobro en el proveedor, para buscarlo ahí. */
  chargeId: z.string(),
});

export type FailedRefund = z.infer<typeof failedRefundSchema>;
