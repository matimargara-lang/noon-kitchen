import { formatPrice, getShopDate, isOpenForOrders } from "@noon-kitchen/contracts";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, countDistinct, eq, inArray, sql } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { DailyDishesService } from "../../catalog/index.js";
import { lockOrder, type LockedOrder } from "../order-changes/lock-own-order.js";
import { OrderRefundsService } from "../order-changes/order-refunds.service.js";
import { mealsOf, OrderMealsService } from "../purchases/order-meals.service.js";
import { orderLines, orders } from "../purchases/purchases.schema.js";
import { describeMissingMeals, describeMissingRefund } from "./describe-failure-emails.js";
import { OrderNoticesService } from "./order-notices.service.js";

/** Pedidos con un plato que el local no puede preparar (RF-34, RF-36 y RF-61). */
@Injectable()
export class MissingMealsService {
  private readonly logger = new Logger(MissingMealsService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly dailyDishesService: DailyDishesService,
    private readonly orderMealsService: OrderMealsService,
    private readonly orderNoticesService: OrderNoticesService,
    private readonly orderRefundsService: OrderRefundsService,
  ) {}

  /** A cuántos pedidos les faltaría ese plato. */
  async count(dailyDishId: string): Promise<number> {
    const [row] = await this.database
      .select({ orderCount: countDistinct(orders.id) })
      .from(orderLines)
      .innerJoin(orders, eq(orders.id, orderLines.orderId))
      .where(isWaitingFor([dailyDishId]));
    return row?.orderCount ?? 0;
  }

  /**
   * Avisa a cada cliente que le falta un plato o, si ya pasó la hora de cierre, se lo devuelve
   * (RN-22). Se puede repetir: a cada uno le llega un solo aviso.
   */
  async attend(now: Date): Promise<void> {
    const unavailableIds = await this.dailyDishesService.findUnavailableFrom(getShopDate(now));
    const waiting = await this.database
      .select({
        orderId: orders.id,
        date: orders.date,
        isNotified: sql<boolean>`bool_and(${orderLines.notifiedAt} is not null)`,
      })
      .from(orderLines)
      .innerJoin(orders, eq(orders.id, orderLines.orderId))
      .where(isWaitingFor(unavailableIds))
      .groupBy(orders.id, orders.date);

    for (const { orderId, date, isNotified } of waiting) {
      const canChoose = isOpenForOrders(date, now);
      if (canChoose && isNotified) continue;
      try {
        await this.database.transaction((transaction) =>
          canChoose
            ? this.notify(transaction, orderId, now)
            : this.refund(transaction, orderId, now),
        );
      } catch (error: unknown) {
        // Uno que falla no frena a los demás: se vuelve a intentar en la próxima vuelta.
        this.logger.error(`No se pudo resolver el plato que falta en el pedido ${orderId}.`, error);
      }
    }
  }

  private async notify(transaction: Transaction, orderId: string, now: Date): Promise<void> {
    const found = await this.lockWithMissing(transaction, orderId);
    if (!found) return;
    const { order, missingMeals } = found;
    await transaction
      .update(orderLines)
      .set({ notifiedAt: now })
      .where(
        inArray(
          orderLines.id,
          missingMeals.map((meal) => meal.id),
        ),
      );
    await this.orderNoticesService.add(transaction, { userId: order.userId, now }, (recipient) =>
      describeMissingMeals({ ...recipient, date: order.date, missingMeals }),
    );
  }

  private async refund(transaction: Transaction, orderId: string, now: Date): Promise<void> {
    const found = await this.lockWithMissing(transaction, orderId);
    if (!found) return;
    const { order, missingMeals, isEverything } = found;
    const amount = await this.orderRefundsService.refundLines(
      transaction,
      order,
      missingMeals.map((meal) => meal.id),
    );
    await this.orderNoticesService.add(transaction, { userId: order.userId, now }, (recipient) =>
      describeMissingRefund({
        ...recipient,
        date: order.date,
        missingMeals,
        refund: formatPrice(amount),
        isCancelled: isEverything,
      }),
    );
  }

  /** Bloquea el pedido y vuelve a mirar: el cliente pudo elegir mientras tanto. */
  private async lockWithMissing(transaction: Transaction, orderId: string) {
    const order: LockedOrder | undefined = await lockOrder(transaction, eq(orders.id, orderId));
    if (!order) return null;
    const contents = await this.orderMealsService.find(transaction, [order]);
    const { meals, missingMeals } = mealsOf(contents, orderId);
    if (missingMeals.length === 0) return null;
    return { order, missingMeals, isEverything: meals.length === 0 };
  }
}

/** Líneas en pie de esos platos, en pedidos que la cocina todavía no terminó. */
function isWaitingFor(dailyDishIds: string[]) {
  return and(
    inArray(orderLines.dailyDishId, dailyDishIds),
    eq(orderLines.status, "active"),
    eq(orders.status, "confirmed"),
  );
}
