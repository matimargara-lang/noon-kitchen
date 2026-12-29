import type { OrderRefund } from "@noon-kitchen/contracts";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../shared/database/index.js";
import { PAYMENT_GATEWAY, type PaymentGateway } from "./gateway/payment-gateway.js";
import { payments, refunds } from "./payments.schema.js";

interface OrderRefundRequest {
  purchaseId: string;
  orderId: string;
  amount: string;
}

/**
 * Plata que se devuelve. Siempre en dos partes: se anota junto con el cambio que la causa y se le
 * pide al proveedor después. Si algo se corta en el medio, la tarea programada la retoma (D-41).
 */
@Injectable()
export class RefundsService {
  private readonly logger = new Logger(RefundsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  /** Anota que hay que devolver un pago entero. */
  async requestForPayment(transaction: Transaction, paymentId: string): Promise<void> {
    const [payment] = await transaction
      .select({ amount: payments.amount })
      .from(payments)
      .where(eq(payments.id, paymentId));
    if (!payment) throw new Error("No existe el pago que hay que devolver.");
    await transaction.insert(refunds).values({ paymentId, amount: payment.amount });
  }

  /** Anota que hay que devolver un solo pedido de una compra pagada (RN-11). */
  async requestForOrder(
    transaction: Transaction,
    { purchaseId, orderId, amount }: OrderRefundRequest,
  ): Promise<void> {
    const [payment] = await transaction
      .select({ id: payments.id })
      .from(payments)
      .where(and(eq(payments.purchaseId, purchaseId), eq(payments.status, "approved")));
    if (!payment) throw new Error("La compra no tiene un pago acreditado para devolver.");
    await transaction.insert(refunds).values({ paymentId: payment.id, orderId, amount });
  }

  /** Le pide al proveedor los reembolsos anotados. Se puede repetir: no devuelve dos veces. */
  async sendPending(): Promise<void> {
    const pending = await this.database
      .select({ id: refunds.id, amount: refunds.amount, externalId: payments.externalId })
      .from(refunds)
      .innerJoin(payments, eq(payments.id, refunds.paymentId))
      .where(eq(refunds.status, "pending"));
    for (const { id, amount, externalId } of pending) {
      const status = await this.send({ id, amount, externalId });
      await this.database
        .update(refunds)
        .set({ status })
        // Si otra vuelta ya lo resolvió, vale lo que anotó esa.
        .where(and(eq(refunds.id, id), eq(refunds.status, "pending")));
    }
  }

  /** Cómo va la devolución del pago entero de una compra. `null`: no hay nada que devolver. */
  async findForPurchase(purchaseId: string): Promise<OrderRefund["status"] | null> {
    const [refund] = await this.database
      .select({ status: refunds.status })
      .from(refunds)
      .innerJoin(payments, eq(payments.id, refunds.paymentId))
      .where(and(eq(payments.purchaseId, purchaseId), isNull(refunds.orderId)));
    return refund ? toCustomerStatus(refund.status) : null;
  }

  /** Lo que se devolvió de cada pedido. Los que no tienen reembolso no aparecen. */
  async findForOrders(orderIds: string[]): Promise<Map<string, OrderRefund>> {
    const rows = await this.database
      .select({ orderId: refunds.orderId, amount: refunds.amount, status: refunds.status })
      .from(refunds)
      .where(inArray(refunds.orderId, orderIds));
    return new Map(
      rows.flatMap(({ orderId, amount, status }) =>
        orderId === null ? [] : [[orderId, { amount, status: toCustomerStatus(status) }]],
      ),
    );
  }

  private async send(refund: {
    id: string;
    amount: string;
    externalId: string | null;
  }): Promise<"done" | "failed"> {
    try {
      if (refund.externalId === null) throw new Error("El pago no tiene id del proveedor.");
      await this.gateway.refund({
        reference: refund.id,
        externalId: refund.externalId,
        amount: refund.amount,
      });
      return "done";
    } catch (error: unknown) {
      this.logger.error(`No se pudo hacer el reembolso ${refund.id}.`, error);
      return "failed";
    }
  }
}

/** Uno fallido lo reintenta el local (RF-38): para el cliente, sigue en camino. */
function toCustomerStatus(status: (typeof refunds.$inferSelect)["status"]): OrderRefund["status"] {
  return status === "done" ? "done" : "pending";
}
