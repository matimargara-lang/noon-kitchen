import { NotFoundException } from "@nestjs/common";
import { and, eq, type SQL } from "drizzle-orm";
import type { Transaction } from "../../../shared/database/index.js";
import { orders, purchases } from "../purchases/purchases.schema.js";

/** Un pedido y quién dice que es suyo. */
export interface OwnOrder {
  userId: string;
  orderId: string;
}

/** Un pedido que nadie más puede cambiar hasta que termine la transacción. */
export type LockedOrder = NonNullable<Awaited<ReturnType<typeof lockOrder>>>;

/**
 * Lee un pedido propio y lo bloquea hasta que termine la transacción: quien lo entregue, lo marque
 * listo o lo cambie a la vez espera, y después ve cómo quedó.
 */
export async function lockOwnOrder(
  transaction: Transaction,
  { userId, orderId }: OwnOrder,
): Promise<LockedOrder> {
  const order = await lockOrder(
    transaction,
    and(eq(orders.id, orderId), eq(purchases.userId, userId)),
  );
  // Si es de otra persona, responde igual que si no existiera.
  if (!order) throw new NotFoundException("Ese pedido no existe.");
  return order;
}

/** Igual que `lockOwnOrder`, para lo que cambia el local y no el cliente. */
export async function lockOrder(transaction: Transaction, condition: SQL | undefined) {
  const [order] = await transaction
    .select({
      id: orders.id,
      userId: purchases.userId,
      purchaseId: orders.purchaseId,
      status: orders.status,
      date: orders.date,
      pickupTime: orders.pickupTime,
    })
    .from(orders)
    .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
    .where(condition)
    .for("update", { of: orders });
  return order;
}
