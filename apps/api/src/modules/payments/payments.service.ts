import { Inject, Injectable } from "@nestjs/common";
import { and, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { DATABASE, type Database, type Transaction } from "../../shared/database/index.js";
import {
  PAYMENT_GATEWAY,
  type GatewayResult,
  type PaymentGateway,
  type PaymentNotice,
} from "./gateway/payment-gateway.js";
import { payments } from "./payments.schema.js";

interface PaymentRequest {
  purchaseId: string;
  amount: string;
  returnUrl: string;
  expiresAt: Date;
}

/** Cómo salió el pago de una compra, según el proveedor. Todavía no está guardado. */
export type PaymentOutcome = GatewayResult & { paymentId: string };

/**
 * Cobros. No sabe qué es un pedido: `orders` le pregunta cómo salió un pago
 * y decide qué hacer (D-41).
 */
@Injectable()
export class PaymentsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
  ) {}

  /** Devuelve la dirección donde se paga. Si ya hay un intento abierto, es la misma. */
  async start(request: PaymentRequest, now: Date): Promise<string> {
    const { purchaseId, amount, returnUrl, expiresAt } = request;
    await this.database
      .insert(payments)
      .values({ purchaseId, amount, createdAt: now, provider: this.gateway.provider })
      .onConflictDoNothing();
    const payment = await this.findPending(purchaseId);
    if (!payment) throw new Error("El pago se resolvió mientras se abría.");
    if (payment.checkoutUrl !== null) return payment.checkoutUrl;

    const checkoutUrl = await this.gateway.createCheckout({
      reference: payment.id,
      amount: payment.amount,
      returnUrl,
      expiresAt,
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
   * De qué compra habla un aviso del proveedor, o `null` si no es de una nuestra. Falla con
   * `InvalidNoticeError` si no se puede comprobar quién lo mandó.
   */
  async findNoticedPurchase(notice: PaymentNotice): Promise<string | null> {
    // En esa cuenta puede haber cobros hechos por fuera de la aplicación, con otra referencia.
    const { data: paymentId } = z.uuid().safeParse(await this.gateway.readNotice(notice));
    if (paymentId === undefined) return null;
    const [payment] = await this.database
      .select({ purchaseId: payments.purchaseId })
      .from(payments)
      .where(eq(payments.id, paymentId));
    return payment?.purchaseId ?? null;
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

  /** Compras con un pago abierto desde `since`: pudo acreditarse sin que el cliente volviera a la web. */
  async findUnresolvedPurchaseIds(since: Date): Promise<string[]> {
    const rows = await this.database
      .select({ purchaseId: payments.purchaseId })
      .from(payments)
      .where(and(eq(payments.status, "pending"), gte(payments.createdAt, since)));
    return rows.map((row) => row.purchaseId);
  }

  /** Si se rechazaron todos los intentos de pagar una compra. */
  async wasRejected(purchaseId: string): Promise<boolean> {
    const attempts = await this.database
      .select({ status: payments.status })
      .from(payments)
      .where(eq(payments.purchaseId, purchaseId));
    return attempts.length > 0 && attempts.every((attempt) => attempt.status === "rejected");
  }

  private async findPending(purchaseId: string) {
    const [payment] = await this.database
      .select({ id: payments.id, amount: payments.amount, checkoutUrl: payments.checkoutUrl })
      .from(payments)
      .where(and(eq(payments.purchaseId, purchaseId), eq(payments.status, "pending")));
    return payment;
  }
}
