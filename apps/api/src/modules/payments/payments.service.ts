import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, eq, gte } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../shared/database/index.js";
import {
  PAYMENT_GATEWAY,
  type GatewayResult,
  type PaymentGateway,
} from "./gateway/payment-gateway.js";
import { payments, refunds } from "./payments.schema.js";

interface PaymentRequest {
  purchaseId: string;
  amount: string;
  returnUrl: string;
}

/** Cómo salió el pago de una compra, según el proveedor. Todavía no está guardado. */
export type PaymentOutcome = GatewayResult & { paymentId: string };

/** Lo que se le cuenta al cliente sobre los pagos de una compra. */
interface PaymentSummary {
  wasRejected: boolean;
  refund: "pending" | "done" | null;
}

/**
 * Cobros y reembolsos. No sabe qué es un pedido: `orders` le pregunta cómo salió un pago
 * y decide qué hacer (D-41).
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  /** Devuelve la dirección donde se paga. Si ya hay un intento abierto, es la misma. */
  async start({ purchaseId, amount, returnUrl }: PaymentRequest, now: Date): Promise<string> {
    await this.database
      .insert(payments)
      .values({ purchaseId, amount, createdAt: now })
      .onConflictDoNothing();
    const payment = await this.findPending(purchaseId);
    if (!payment) throw new Error("El pago se resolvió mientras se abría.");
    if (payment.checkoutUrl !== null) return payment.checkoutUrl;

    const checkoutUrl = await this.gateway.createCheckout({
      reference: payment.id,
      amount: payment.amount,
      returnUrl,
    });
    await this.database.update(payments).set({ checkoutUrl }).where(eq(payments.id, payment.id));
    return checkoutUrl;
  }

  /** Le pregunta al proveedor por el pago abierto de una compra. `null`: no hay, o sigue sin resolverse. */
  async askOutcome(purchaseId: string): Promise<PaymentOutcome | null> {
    const payment = await this.findPending(purchaseId);
    if (!payment) return null;
    const result = await this.gateway.findResult(payment.id);
    return result && { ...result, paymentId: payment.id };
  }

  /**
   * Guarda cómo salió un pago, en la transacción donde se decide qué hacer con el pedido.
   * Devuelve `false` si ya estaba guardado: así, un resultado repetido se procesa una sola vez.
   */
  async record(transaction: Transaction, outcome: PaymentOutcome): Promise<boolean> {
    const recorded = await transaction
      .update(payments)
      .set({
        status: outcome.status,
        externalId: outcome.externalId,
        approvedAt: outcome.status === "approved" ? outcome.approvedAt : null,
      })
      .where(and(eq(payments.id, outcome.paymentId), eq(payments.status, "pending")))
      .returning({ id: payments.id });
    return recorded.length > 0;
  }

  /** Anota que hay que devolver un pago entero. La plata sale después, con `sendRefunds`. */
  async requestRefund(transaction: Transaction, paymentId: string): Promise<void> {
    const [payment] = await transaction
      .select({ amount: payments.amount })
      .from(payments)
      .where(eq(payments.id, paymentId));
    if (!payment) throw new Error("No existe el pago que hay que devolver.");
    await transaction.insert(refunds).values({ paymentId, amount: payment.amount });
  }

  /** Le pide al proveedor los reembolsos anotados. Se puede repetir: no devuelve dos veces. */
  async sendRefunds(): Promise<void> {
    const pending = await this.database
      .select({ id: refunds.id, amount: refunds.amount, externalId: payments.externalId })
      .from(refunds)
      .innerJoin(payments, eq(payments.id, refunds.paymentId))
      .where(eq(refunds.status, "pending"));
    for (const { id, amount, externalId } of pending) {
      const status = await this.sendRefund({ id, amount, externalId });
      await this.database
        .update(refunds)
        .set({ status })
        // Si otra vuelta ya lo resolvió, vale lo que anotó esa.
        .where(and(eq(refunds.id, id), eq(refunds.status, "pending")));
    }
  }

  /** Compras con un pago abierto desde `since`: pudo acreditarse sin que el cliente volviera a la web. */
  async findUnresolvedPurchaseIds(since: Date): Promise<string[]> {
    const rows = await this.database
      .select({ purchaseId: payments.purchaseId })
      .from(payments)
      .where(and(eq(payments.status, "pending"), gte(payments.createdAt, since)));
    return rows.map((row) => row.purchaseId);
  }

  async summarize(purchaseId: string): Promise<PaymentSummary> {
    const attempts = await this.database
      .select({ status: payments.status, refund: refunds.status })
      .from(payments)
      .leftJoin(refunds, eq(refunds.paymentId, payments.id))
      .where(eq(payments.purchaseId, purchaseId));
    const refund = attempts.find((attempt) => attempt.refund !== null)?.refund ?? null;
    return {
      wasRejected:
        attempts.length > 0 && attempts.every((attempt) => attempt.status === "rejected"),
      // Uno fallido lo reintenta el local (RF-38): para el cliente, sigue en camino.
      refund: refund === "failed" ? "pending" : refund,
    };
  }

  private async findPending(purchaseId: string) {
    const [payment] = await this.database
      .select({ id: payments.id, amount: payments.amount, checkoutUrl: payments.checkoutUrl })
      .from(payments)
      .where(and(eq(payments.purchaseId, purchaseId), eq(payments.status, "pending")));
    return payment;
  }

  private async sendRefund(refund: {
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
