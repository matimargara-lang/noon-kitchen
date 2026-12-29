import {
  formatLongDate,
  getTotal,
  isOpenForOrders,
  type OrderInput,
  type PendingPurchase,
  type PurchaseInput,
} from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { StockService } from "../../catalog/index.js";
import { PickupSlotsService } from "../pickup-slots/pickup-slots.service.js";
import { PurchasePaymentsService } from "./purchase-payments.service.js";
import { orderLines, orders, purchases } from "./purchases.schema.js";

/** Cuánto se guardan las viandas y los turnos mientras el cliente paga (RN-29). */
const PAYMENT_MINUTES = 10;
const MS_PER_MINUTE = 60_000;

@Injectable()
export class PurchasesService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly stockService: StockService,
    private readonly pickupSlotsService: PickupSlotsService,
    private readonly purchasePaymentsService: PurchasePaymentsService,
  ) {}

  /**
   * Guarda la compra y ocupa sus viandas y sus turnos hasta que se pague o venza.
   * Es una sola transacción: si falta una vianda o un lugar, no se guarda nada (RNF-01).
   */
  async create(userId: string, input: PurchaseInput, now: Date): Promise<PendingPurchase> {
    const closed = input.orders.find((order) => !isOpenForOrders(order.date, now));
    if (closed) {
      throw new ConflictException(`Ya no se toman pedidos para el ${formatLongDate(closed.date)}.`);
    }
    // Siempre en el mismo orden: dos compras que se cruzan esperan, en vez de trabarse entre sí.
    const ordersByDate = input.orders.toSorted((a, b) => a.date.localeCompare(b.date));

    await this.purchasePaymentsService.settleBeforeSelling(userId, now);
    return this.database.transaction(async (transaction) => {
      await this.releasePending(transaction, userId);

      const meals = ordersByDate.flatMap(({ date, meals }) =>
        meals.map((meal) => ({ ...meal, date })),
      );
      const prices = await this.stockService.takeMeals(transaction, { seller: "web", meals }, now);
      for (const { date, pickupTime } of ordersByDate) {
        await this.pickupSlotsService.takePlace(transaction, { date, time: pickupTime }, now);
      }

      const total = getTotal(
        meals.map(({ dailyDishId, quantity }) => ({
          price: priceOf(prices, dailyDishId),
          quantity,
        })),
      );
      const expiresAt = new Date(now.getTime() + PAYMENT_MINUTES * MS_PER_MINUTE);
      const [purchase] = await transaction
        .insert(purchases)
        .values({ userId, total, expiresAt, createdAt: now })
        .returning({ id: purchases.id });
      if (!purchase) throw new Error("La base no devolvió la compra creada.");
      for (const order of ordersByDate) {
        await this.saveOrder(transaction, purchase.id, order, prices);
      }
      return { id: purchase.id, total, expiresAt: expiresAt.toISOString() };
    });
  }

  /** Suelta la compra que el cliente dejó sin pagar, para que no compita con la nueva (RN-39). */
  private async releasePending(transaction: Transaction, userId: string): Promise<void> {
    const released = await transaction
      .update(purchases)
      .set({ status: "expired" })
      .where(and(eq(purchases.userId, userId), eq(purchases.status, "pending_payment")))
      .returning({ id: purchases.id });
    const releasedIds = released.map((purchase) => purchase.id);
    await transaction
      .update(orders)
      .set({ status: "cancelled" })
      .where(inArray(orders.purchaseId, releasedIds));
  }

  private async saveOrder(
    transaction: Transaction,
    purchaseId: string,
    { date, pickupTime, meals }: OrderInput,
    prices: ReadonlyMap<string, string>,
  ): Promise<void> {
    const [order] = await transaction
      .insert(orders)
      .values({ purchaseId, date, pickupTime })
      .returning({ id: orders.id });
    if (!order) throw new Error("La base no devolvió el pedido creado.");
    await transaction.insert(orderLines).values(
      meals.map(({ dailyDishId, quantity }) => ({
        orderId: order.id,
        dailyDishId,
        quantity,
        unitPrice: priceOf(prices, dailyDishId),
      })),
    );
  }
}

function priceOf(prices: ReadonlyMap<string, string>, dailyDishId: string): string {
  const price = prices.get(dailyDishId);
  if (price === undefined) throw new Error("El catálogo no informó el precio de un plato.");
  return price;
}
