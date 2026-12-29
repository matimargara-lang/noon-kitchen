import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { RefundsService } from "../../payments/index.js";
import { findChangeProblem } from "./find-change-problem.js";
import { lockOwnOrder, type OwnOrder } from "./lock-own-order.js";
import { OrderRefundsService } from "./order-refunds.service.js";

/** Cancelaciones que pide el cliente. */
@Injectable()
export class CancellationsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly orderRefundsService: OrderRefundsService,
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
    const order = await lockOwnOrder(transaction, ownOrder);
    if (order.status === "cancelled") return;
    const problem = findChangeProblem(order, now);
    if (problem !== null) throw new ConflictException(problem);
    await this.orderRefundsService.cancel(transaction, order);
  }
}
