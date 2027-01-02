import type { Checkout } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { and, eq, lte, or, type SQL } from "drizzle-orm";
import { readEnv } from "../../../shared/config/env.js";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { PaymentsService, RefundsService, type PaymentOutcome } from "../../payments/index.js";
import { createPickupCode } from "./pickup-code.js";
import { orders, purchases } from "./purchases.schema.js";

/** Cuánto se sigue preguntando por un pago abierto: pudo acreditarse después de vencer la compra. */
const LATE_PAYMENT_HOURS = 24;
const MS_PER_HOUR = 3_600_000;

type Purchase = typeof purchases.$inferSelect;

/** El pago de una compra: confirma sus pedidos, o la vence y devuelve lo que se haya cobrado. */
@Injectable()
export class PurchasePaymentsService {
  private readonly logger = new Logger(PurchasePaymentsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly paymentsService: PaymentsService,
    private readonly refundsService: RefundsService,
  ) {}

  /** Devuelve dónde se paga una compra propia que no venció (RF-23). */
  async start(userId: string, purchaseId: string, now: Date): Promise<Checkout> {
    const purchase = await this.findOwn(userId, purchaseId, now);
    if (purchase.status === "paid") throw new ConflictException("Esta compra ya está pagada.");
    if (purchase.status === "expired") {
      throw new ConflictException("Se venció el plazo para pagar. Armá el pedido de nuevo.");
    }

    const url = await this.paymentsService.start(
      {
        purchaseId,
        amount: purchase.total,
        returnUrl: new URL(`/compra/${purchaseId}`, readEnv().WEB_URL).href,
        expiresAt: purchase.expiresAt,
      },
      now,
    );
    return { url };
  }

  /** Una compra propia, puesta al día. Si es de otra persona, responde igual que si no existiera. */
  async findOwn(userId: string, purchaseId: string, now: Date): Promise<Purchase> {
    const isOwn = and(eq(purchases.id, purchaseId), eq(purchases.userId, userId));
    const [found] = await this.database.select({ id: purchases.id }).from(purchases).where(isOwn);
    if (!found) throw new NotFoundException("Esa compra no existe.");

    await this.settle(purchaseId, now);
    const [purchase] = await this.database.select().from(purchases).where(isOwn);
    if (!purchase) throw new Error("La compra desapareció mientras se leía.");
    return purchase;
  }

  /**
   * Pone al día una compra con lo que diga el proveedor: la confirma, la vence o devuelve la plata.
   * Se puede repetir, y a la vez desde varios lugares, sin efectos dobles.
   */
  async settle(purchaseId: string, now: Date): Promise<void> {
    // Afuera de la transacción: una red lenta dejaría filas bloqueadas para todos.
    const outcome = await this.paymentsService.askOutcome(purchaseId);

    const hasRefund = await this.database.transaction(async (transaction) => {
      const [purchase] = await transaction
        .select()
        .from(purchases)
        .where(eq(purchases.id, purchaseId))
        .for("update");
      if (!purchase) return false;

      const decision = await this.applyOutcome(transaction, purchase, outcome);
      if (decision !== "confirmed" && purchase.expiresAt <= now) {
        await this.expire(transaction, purchaseId);
      }
      return decision === "refunded";
    });
    if (hasRefund) await this.refundsService.sendPending();
  }

  /**
   * Pone al día las compras sin pagar que vencieron, y las de `userId` aunque no hayan vencido.
   * Va antes de vender: nadie se lleva una vianda de otro sin preguntar primero si la pagó (RF-27).
   */
  async settleBeforeSelling(userId: string, now: Date): Promise<void> {
    await this.settleUnpaid(or(lte(purchases.expiresAt, now), eq(purchases.userId, userId)), now);
  }

  /** Pone al día las compras sin pagar que vencieron. */
  async settleExpired(now: Date): Promise<void> {
    await this.settleUnpaid(lte(purchases.expiresAt, now), now);
  }

  /** Pone al día las compras sin pagar de un cliente. */
  async settleUnpaidOf(userId: string, now: Date): Promise<void> {
    await this.settleUnpaid(eq(purchases.userId, userId), now);
  }

  /** Tarea repetible (D-16): resuelve lo que quedó pendiente aunque nadie abra la web. */
  async settlePending(now: Date): Promise<void> {
    const expired = await this.database
      .select({ id: purchases.id })
      .from(purchases)
      .where(and(eq(purchases.status, "pending_payment"), lte(purchases.expiresAt, now)));
    const since = new Date(now.getTime() - LATE_PAYMENT_HOURS * MS_PER_HOUR);
    const unresolvedIds = await this.paymentsService.findUnresolvedPurchaseIds(since);

    for (const id of new Set([...expired.map((purchase) => purchase.id), ...unresolvedIds])) {
      try {
        await this.settle(id, now);
      } catch (error: unknown) {
        // Una que falla no frena a las demás: se vuelve a intentar en la próxima vuelta.
        this.logger.error(`No se pudo poner al día la compra ${id}.`, error);
      }
    }
    await this.refundsService.sendPending();
  }

  private async settleUnpaid(condition: SQL | undefined, now: Date): Promise<void> {
    const unpaid = await this.database
      .select({ id: purchases.id })
      .from(purchases)
      .where(and(eq(purchases.status, "pending_payment"), condition));
    for (const { id } of unpaid) await this.settle(id, now);
  }

  private async applyOutcome(
    transaction: Transaction,
    purchase: Purchase,
    outcome: PaymentOutcome | null,
  ): Promise<"confirmed" | "refunded" | "unpaid"> {
    if (!outcome || !(await this.paymentsService.record(transaction, outcome))) return "unpaid";
    if (outcome.status === "rejected") return "unpaid";

    // Cuenta cuándo se acreditó, no cuándo nos enteramos (RN-29).
    const isOnTime = outcome.approvedAt <= purchase.expiresAt;
    if (purchase.status === "pending_payment" && isOnTime) {
      await this.confirm(transaction, purchase.id);
      return "confirmed";
    }
    await this.refundsService.requestForPayment(transaction, outcome.paymentId);
    return "refunded";
  }

  private async confirm(transaction: Transaction, purchaseId: string): Promise<void> {
    await transaction.update(purchases).set({ status: "paid" }).where(eq(purchases.id, purchaseId));
    const paidOrders = await transaction
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.purchaseId, purchaseId));
    for (const { id } of paidOrders) {
      // Si el código ya existe, la base lo rechaza, no se guarda nada y se reintenta con otro.
      await transaction
        .update(orders)
        .set({ status: "confirmed", pickupCode: createPickupCode() })
        .where(eq(orders.id, id));
    }
  }

  private async expire(transaction: Transaction, purchaseId: string): Promise<void> {
    const expired = await transaction
      .update(purchases)
      .set({ status: "expired" })
      .where(and(eq(purchases.id, purchaseId), eq(purchases.status, "pending_payment")))
      .returning({ id: purchases.id });
    if (expired.length === 0) return;
    await transaction
      .update(orders)
      .set({ status: "cancelled" })
      .where(eq(orders.purchaseId, purchaseId));
  }
}
