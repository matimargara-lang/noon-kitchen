import type { OrderRefund } from "@noon-kitchen/contracts";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../shared/database/index.js";
import { PAYMENT_GATEWAY, type PaymentGateway } from "./gateway/payment-gateway.js";
import { payments, refunds } from "./payments.schema.js";

interface OrderRefundRequest {
  purchaseId: string;
  orderId: string;
  /** Si se devuelve un solo plato del pedido, o la diferencia por cambiarlo. */
  orderLineId?: string;
  amount: string;
}

/** Un reembolso que el proveedor rechazó, con el cobro del que sale. */
export interface FailedPaymentRefund {
  id: string;
  amount: string;
  /** `null` si se devuelve el pago entero. */
  orderId: string | null;
  paidAt: Date;
  chargeId: string;
}

type RefundStatus = (typeof refunds.$inferSelect)["status"];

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

  /** Anota que hay que devolver un pedido, o una parte, de una compra pagada (RN-11 y RN-12). */
  async request(
    transaction: Transaction,
    { purchaseId, orderId, orderLineId, amount }: OrderRefundRequest,
  ): Promise<void> {
    const [payment] = await transaction
      .select({ id: payments.id })
      .from(payments)
      .where(and(eq(payments.purchaseId, purchaseId), eq(payments.status, "approved")));
    if (!payment) throw new Error("La compra no tiene un pago acreditado para devolver.");
    await transaction
      .insert(refunds)
      .values({ paymentId: payment.id, orderId, orderLineId, amount });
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
        // Con dos vueltas a la vez, una falla no tapa que la otra ya devolvió la plata.
        .where(
          and(eq(refunds.id, id), status === "done" ? undefined : eq(refunds.status, "pending")),
        );
    }
  }

  /** Los que el proveedor rechazó, desde el pago más viejo (RF-38). */
  async findFailed(): Promise<FailedPaymentRefund[]> {
    const rows = await this.database
      .select({
        id: refunds.id,
        amount: refunds.amount,
        orderId: refunds.orderId,
        paidAt: payments.approvedAt,
        chargeId: payments.externalId,
      })
      .from(refunds)
      .innerJoin(payments, eq(payments.id, refunds.paymentId))
      .where(eq(refunds.status, "failed"))
      .orderBy(asc(payments.approvedAt), asc(refunds.id));
    return rows.map(({ paidAt, chargeId, ...refund }) => {
      if (paidAt === null || chargeId === null) {
        throw new Error("Hay un reembolso de un pago que no se acreditó.");
      }
      return { ...refund, paidAt, chargeId };
    });
  }

  /**
   * Vuelve a pedir un reembolso fallido y devuelve cómo quedó, o `null` si no existe. Queda
   * pendiente mientras tanto: si se corta, lo retoma la tarea programada.
   */
  async retry(id: string): Promise<RefundStatus | null> {
    await this.database
      .update(refunds)
      .set({ status: "pending" })
      .where(and(eq(refunds.id, id), eq(refunds.status, "failed")));
    await this.sendPending();
    const [refund] = await this.database
      .select({ status: refunds.status })
      .from(refunds)
      .where(eq(refunds.id, id));
    return refund?.status ?? null;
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

  /** Lo que se devolvió de cada pedido, sumando sus platos. Los que no tienen reembolso no aparecen. */
  async findForOrders(orderIds: string[]): Promise<Map<string, OrderRefund>> {
    const rows = await this.database
      .select({
        orderId: refunds.orderId,
        amount: sql<string>`sum(${refunds.amount})::text`,
        isDone: sql<boolean>`bool_and(${refunds.status} = 'done')`,
      })
      .from(refunds)
      .where(inArray(refunds.orderId, orderIds))
      .groupBy(refunds.orderId);
    return new Map(
      rows.flatMap(({ orderId, amount, isDone }) =>
        orderId === null ? [] : [[orderId, { amount, status: isDone ? "done" : "pending" }]],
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
function toCustomerStatus(status: RefundStatus): OrderRefund["status"] {
  return status === "done" ? "done" : "pending";
}
