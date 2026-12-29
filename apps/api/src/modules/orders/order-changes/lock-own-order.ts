import { NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import type { Transaction } from "../../../shared/database/index.js";
import { orders, purchases } from "../purchases/purchases.schema.js";

/** Un pedido y quién dice que es suyo. */
export interface OwnOrder {
  userId: string;
  orderId: string;
}

/**
 * Lee un pedido propio y lo bloquea hasta que termine la transacción: quien lo entregue, lo marque
 * listo o lo cambie a la vez espera, y después ve cómo quedó.
 */
export async function lockOwnOrder(transaction: Transaction, { userId, orderId }: OwnOrder) {
  const [order] = await transaction
    .select({
      status: orders.status,
      date: orders.date,
      pickupTime: orders.pickupTime,
      purchaseId: orders.purchaseId,
    })
    .from(orders)
    .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
    .where(and(eq(orders.id, orderId), eq(purchases.userId, userId)))
    .for("update", { of: orders });
  // Si es de otra persona, responde igual que si no existiera.
  if (!order) throw new NotFoundException("Ese pedido no existe.");
  return order;
}
