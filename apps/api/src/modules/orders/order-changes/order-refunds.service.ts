import { getTotal } from "@noon-kitchen/contracts";
import { Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import type { Transaction } from "../../../shared/database/index.js";
import { RefundsService } from "../../payments/index.js";
import { orderLines, orders } from "../purchases/purchases.schema.js";
import type { LockedOrder } from "./lock-own-order.js";

type RefundableOrder = Pick<LockedOrder, "id" | "purchaseId">;

/**
 * Saca de un pedido lo que no se va a entregar y anota cuánto se devuelve. Quien llama ya bloqueó
 * el pedido y, después de guardar, le pide la plata al proveedor (D-61).
 */
@Injectable()
export class OrderRefundsService {
  constructor(private readonly refundsService: RefundsService) {}

  /** Cancela el pedido entero y devuelve lo que todavía no se había devuelto. */
  async cancel(transaction: Transaction, order: RefundableOrder): Promise<string> {
    const amount = getTotal(await findActiveLines(transaction, order.id));
    await transaction.update(orders).set({ status: "cancelled" }).where(eq(orders.id, order.id));
    await this.refundsService.request(transaction, {
      purchaseId: order.purchaseId,
      orderId: order.id,
      amount,
    });
    return amount;
  }

  /** Devuelve solo esos platos. Si el pedido se queda sin ninguno, se cancela. */
  async refundLines(
    transaction: Transaction,
    order: RefundableOrder,
    lineIds: string[],
  ): Promise<string> {
    const active = await findActiveLines(transaction, order.id);
    const refunded = active.filter((line) => lineIds.includes(line.id));
    if (refunded.length === active.length) return this.cancel(transaction, order);

    for (const line of refunded) {
      await transaction
        .update(orderLines)
        .set({ status: "refunded" })
        .where(eq(orderLines.id, line.id));
      await this.refundsService.request(transaction, {
        purchaseId: order.purchaseId,
        orderId: order.id,
        orderLineId: line.id,
        amount: getTotal([line]),
      });
    }
    return getTotal(refunded);
  }
}

async function findActiveLines(transaction: Transaction, orderId: string) {
  return transaction
    .select({ id: orderLines.id, price: orderLines.unitPrice, quantity: orderLines.quantity })
    .from(orderLines)
    .where(and(eq(orderLines.orderId, orderId), eq(orderLines.status, "active")));
}
