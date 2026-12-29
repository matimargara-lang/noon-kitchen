import type { CustomerOrder, PurchaseDetail } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, or, type SQL } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { PaymentsService, RefundsService } from "../../payments/index.js";
import { findOrderTotals, totalOf } from "./find-order-totals.js";
import { isHeld } from "./is-held.js";
import { OrderMealsService } from "./order-meals.service.js";
import { PurchasePaymentsService } from "./purchase-payments.service.js";
import { orders, purchases } from "./purchases.schema.js";

/** Lo que cada cliente ve de sus compras. Siempre filtra por quien pregunta (RNF-03). */
@Injectable()
export class CustomerOrdersService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly orderMealsService: OrderMealsService,
    private readonly paymentsService: PaymentsService,
    private readonly purchasePaymentsService: PurchasePaymentsService,
    private readonly refundsService: RefundsService,
  ) {}

  async findPurchase(userId: string, purchaseId: string, now: Date): Promise<PurchaseDetail> {
    // Le pregunta al proveedor: el cliente suele volver de pagar antes de que llegue otro aviso.
    const { id, status, total, expiresAt } = await this.purchasePaymentsService.findOwn(
      userId,
      purchaseId,
      now,
    );
    return {
      id,
      status,
      total,
      expiresAt: expiresAt.toISOString(),
      wasRejected: await this.paymentsService.wasRejected(id),
      refund: await this.refundsService.findForPurchase(id),
      orders: await this.findOrders(eq(orders.purchaseId, id)),
    };
  }

  /**
   * Pedidos pagados, aunque después se hayan cancelado, y los que esperan el pago, por fecha.
   * Los que vencieron sin pagar no aparecen (RF-26).
   */
  async findAll(userId: string, now: Date): Promise<CustomerOrder[]> {
    await this.purchasePaymentsService.settleUnpaidOf(userId, now);
    return this.findOrders(
      and(eq(purchases.userId, userId), or(eq(purchases.status, "paid"), isHeld(now))),
    );
  }

  private async findOrders(condition: SQL | undefined): Promise<CustomerOrder[]> {
    const found = await this.database
      .select({
        id: orders.id,
        purchaseId: orders.purchaseId,
        date: orders.date,
        pickupTime: orders.pickupTime,
        status: orders.status,
        pickupCode: orders.pickupCode,
      })
      .from(orders)
      .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
      .where(condition)
      .orderBy(asc(orders.date), asc(orders.pickupTime));
    const orderIds = found.map((order) => order.id);
    const mealsByOrder = await this.orderMealsService.find(this.database, orderIds);
    const totals = await findOrderTotals(this.database, orderIds);
    const refunds = await this.refundsService.findForOrders(orderIds);
    return found.map((order) => ({
      ...order,
      meals: mealsByOrder.get(order.id) ?? [],
      total: totalOf(totals, order.id),
      refund: refunds.get(order.id) ?? null,
    }));
  }
}
