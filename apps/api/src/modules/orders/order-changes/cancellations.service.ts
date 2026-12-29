import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { RefundsService } from "../../payments/index.js";
import { findOrderTotals, totalOf } from "../purchases/find-order-totals.js";
import { orders } from "../purchases/purchases.schema.js";
import { findChangeProblem } from "./find-change-problem.js";
import { lockOwnOrder, type OwnOrder } from "./lock-own-order.js";

/** Cancelaciones que pide el cliente. */
@Injectable()
export class CancellationsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly refundsService: RefundsService,
  ) {}

  /**
   * Cancela un pedido propio en término y devuelve lo que costó (RF-30 y RF-31). Sus viandas y su
   * turno quedan libres solos: se cuentan a partir de los pedidos que siguen en pie (RF-32).
   * Repetirla no hace nada: así, tocar dos veces o un corte no devuelven la plata dos veces.
   */
  async cancel(ownOrder: OwnOrder, now: Date): Promise<void> {
    await this.database.transaction((transaction) => this.cancelOwn(transaction, ownOrder, now));
    // Afuera de la transacción: si el proveedor falla, el pedido queda cancelado igual.
    await this.refundsService.sendPending();
  }

  private async cancelOwn(transaction: Transaction, ownOrder: OwnOrder, now: Date): Promise<void> {
    const { orderId } = ownOrder;
    const order = await lockOwnOrder(transaction, ownOrder);
    if (order.status === "cancelled") return;
    const problem = findChangeProblem(order, now);
    if (problem !== null) throw new ConflictException(problem);

    const totals = await findOrderTotals(transaction, [orderId]);
    await transaction.update(orders).set({ status: "cancelled" }).where(eq(orders.id, orderId));
    await this.refundsService.requestForOrder(transaction, {
      purchaseId: order.purchaseId,
      orderId,
      amount: totalOf(totals, orderId),
    });
  }
}
