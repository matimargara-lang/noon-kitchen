import { formatPrice, getShopDate, type ClosedDay } from "@noon-kitchen/contracts";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { ClosedDaysService } from "../../catalog/index.js";
import { lockOrder } from "../order-changes/lock-own-order.js";
import { OrderRefundsService } from "../order-changes/order-refunds.service.js";
import { orders } from "../purchases/purchases.schema.js";
import { describeClosedDay } from "./describe-failure-emails.js";
import { OrderNoticesService } from "./order-notices.service.js";

/** Pedidos pagados para días en que el local no abre (RF-37). */
@Injectable()
export class ClosedDayOrdersService {
  private readonly logger = new Logger(ClosedDayOrdersService.name);

  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly closedDaysService: ClosedDaysService,
    private readonly orderNoticesService: OrderNoticesService,
    private readonly orderRefundsService: OrderRefundsService,
  ) {}

  /** Cuántos pedidos se cancelarían si ese día no se abre. */
  async count(date: string): Promise<number> {
    return this.database.$count(orders, isStanding(date));
  }

  /**
   * Cancela, anota el reembolso y el aviso de cada pedido de un día cerrado. Se puede repetir: los
   * que ya se cancelaron no vuelven a aparecer.
   */
  async cancelAll(now: Date): Promise<void> {
    const today = getShopDate(now);
    const closedDays = await this.closedDaysService.findAll();
    for (const closedDay of closedDays.filter(({ date }) => date >= today)) {
      const standing = await this.database
        .select({ id: orders.id })
        .from(orders)
        .where(isStanding(closedDay.date));
      for (const { id } of standing) {
        try {
          await this.cancelOne(id, closedDay, now);
        } catch (error: unknown) {
          // Uno que falla no frena a los demás: se vuelve a intentar en la próxima vuelta.
          this.logger.error(`No se pudo cancelar el pedido ${id} de un día cerrado.`, error);
        }
      }
    }
  }

  private async cancelOne(orderId: string, { date, reason }: ClosedDay, now: Date): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const order = await lockOrder(transaction, and(eq(orders.id, orderId), isStanding(date)));
      // Se entregó o se canceló mientras tanto.
      if (!order) return;
      const refund = formatPrice(await this.orderRefundsService.cancel(transaction, order));
      await this.orderNoticesService.add(transaction, { userId: order.userId, now }, (recipient) =>
        describeClosedDay({ ...recipient, date, reason, refund }),
      );
    });
  }
}

/** Pagado y sin entregar. */
function isStanding(date: string) {
  return and(eq(orders.date, date), inArray(orders.status, ["confirmed", "ready"]));
}
