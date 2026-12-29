import { settleReplacement } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { StockService } from "../../catalog/index.js";
import { RefundsService } from "../../payments/index.js";
import { lockOwnOrder, type OwnOrder } from "../order-changes/lock-own-order.js";
import { OrderRefundsService } from "../order-changes/order-refunds.service.js";
import { mealsOf, OrderMealsService } from "../purchases/order-meals.service.js";
import { PurchasePaymentsService } from "../purchases/purchase-payments.service.js";
import { orderLines, orders, purchases } from "../purchases/purchases.schema.js";

/** Un plato que falta en un pedido propio. */
export interface OwnMissingMeal extends OwnOrder {
  lineId: string;
}

/** Lo que elige el cliente cuando el local no puede preparar un plato, a cualquier hora (RF-35). */
@Injectable()
export class MealChoicesService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly orderMealsService: OrderMealsService,
    private readonly orderRefundsService: OrderRefundsService,
    private readonly purchasePaymentsService: PurchasePaymentsService,
    private readonly refundsService: RefundsService,
    private readonly stockService: StockService,
  ) {}

  /** Devuelve lo que costó ese plato. Repetirlo no lo devuelve dos veces. */
  async refund(meal: OwnMissingMeal): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const order = await lockOwnOrder(transaction, meal);
      const { status } = await findOwnLine(transaction, meal);
      if (status === "refunded" || order.status === "cancelled") return;
      await this.checkIsMissing(transaction, order, meal.lineId);
      await this.orderRefundsService.refundLines(transaction, order, [meal.lineId]);
    });
    await this.refundsService.sendPending();
  }

  /**
   * Cambia el plato por otro del mismo día, la misma cantidad. Si es más caro no se cobra la
   * diferencia, y si es más barato se devuelve (RN-30).
   */
  async replace(meal: OwnMissingMeal, dailyDishId: string, now: Date): Promise<void> {
    // Una vianda vencida no se ocupa sin preguntar antes si se pagó, igual que al comprar (D-42).
    await this.purchasePaymentsService.settleExpired(now);
    await this.database.transaction(async (transaction) => {
      const { date, quantity, unitPrice: paid } = await findOwnLine(transaction, meal);
      // Primero el plato y después el pedido, en el mismo orden que una compra: así no se traban.
      const prices = await this.stockService.takeMeals(
        transaction,
        { seller: "web", meals: [{ dailyDishId, date, quantity }] },
        now,
      );
      const offered = prices.get(dailyDishId);
      if (offered === undefined) throw new Error("El catálogo no informó el precio de un plato.");
      const order = await lockOwnOrder(transaction, meal);
      await this.checkIsMissing(transaction, order, meal.lineId);

      const { unitPrice, refund } = settleReplacement({ paid, offered, quantity });
      await transaction
        .update(orderLines)
        .set({ status: "replaced" })
        .where(eq(orderLines.id, meal.lineId));
      await transaction
        .insert(orderLines)
        .values({ orderId: order.id, dailyDishId, quantity, unitPrice });
      if (refund !== null) {
        await this.refundsService.request(transaction, {
          purchaseId: order.purchaseId,
          orderId: order.id,
          orderLineId: meal.lineId,
          amount: refund,
        });
      }
    });
    await this.refundsService.sendPending();
  }

  private async checkIsMissing(
    transaction: Transaction,
    order: Awaited<ReturnType<typeof lockOwnOrder>>,
    lineId: string,
  ): Promise<void> {
    const contents = await this.orderMealsService.find(transaction, [order]);
    if (mealsOf(contents, order.id).missingMeals.some((missing) => missing.id === lineId)) return;
    throw new ConflictException("Ese plato ya está resuelto. Actualizá la página.");
  }
}

async function findOwnLine(transaction: Transaction, { userId, orderId, lineId }: OwnMissingMeal) {
  const [line] = await transaction
    .select({
      status: orderLines.status,
      date: orders.date,
      quantity: orderLines.quantity,
      unitPrice: orderLines.unitPrice,
    })
    .from(orderLines)
    .innerJoin(orders, eq(orders.id, orderLines.orderId))
    .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
    .where(and(eq(orderLines.id, lineId), eq(orders.id, orderId), eq(purchases.userId, userId)));
  // Si es de otra persona, responde igual que si no existiera.
  if (!line) throw new NotFoundException("Ese plato no está en tu pedido.");
  return line;
}
