import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { RefundsService } from "../../payments/index.js";
import { findOrderTotals, totalOf } from "../purchases/find-order-totals.js";
import { orders, purchases } from "../purchases/purchases.schema.js";
import { findCancellationProblem } from "./find-cancellation-problem.js";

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
  async cancel(userId: string, orderId: string, now: Date): Promise<void> {
    await this.database.transaction((transaction) =>
      this.cancelOwn(transaction, { userId, orderId }, now),
    );
    // Afuera de la transacción: si el proveedor falla, el pedido queda cancelado igual.
    await this.refundsService.sendPending();
  }

  private async cancelOwn(
    transaction: Transaction,
    { userId, orderId }: { userId: string; orderId: string },
    now: Date,
  ): Promise<void> {
    const [order] = await transaction
      .select({ status: orders.status, date: orders.date, purchaseId: orders.purchaseId })
      .from(orders)
      .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
      .where(and(eq(orders.id, orderId), eq(purchases.userId, userId)))
      // Quien lo entregue o lo marque listo a la vez espera, y después lo ve cancelado.
      .for("update", { of: orders });
    // Si es de otra persona, responde igual que si no existiera.
    if (!order) throw new NotFoundException("Ese pedido no existe.");
    if (order.status === "cancelled") return;

    const problem = findCancellationProblem(order, now);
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
