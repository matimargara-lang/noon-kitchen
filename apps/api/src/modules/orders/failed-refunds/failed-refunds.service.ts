import type { FailedRefund } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { inArray } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { RefundsService } from "../../payments/index.js";
import { orders } from "../purchases/purchases.schema.js";

/**
 * Lo que el administrador ve de los reembolsos fallidos. Está en `orders` porque suma el día del
 * pedido, y `payments` no sabe qué es un pedido.
 */
@Injectable()
export class FailedRefundsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly refundsService: RefundsService,
  ) {}

  /** Primero los de pagos más viejos: son los que antes se quedan sin plazo para devolverse. */
  async findAll(): Promise<FailedRefund[]> {
    const failed = await this.refundsService.findFailed();
    const orderIds = failed.flatMap(({ orderId }) => (orderId === null ? [] : [orderId]));
    const rows = await this.database
      .select({ id: orders.id, date: orders.date })
      .from(orders)
      .where(inArray(orders.id, orderIds));
    const dates = new Map(rows.map((order) => [order.id, order.date]));
    return failed.map(({ id, amount, orderId, paidAt, chargeId }) => ({
      id,
      amount,
      orderDate: orderId === null ? null : (dates.get(orderId) ?? null),
      paidAt: paidAt.toISOString(),
      chargeId,
    }));
  }

  /** Vuelve a pedir un reembolso. Si ya se había hecho, no devuelve la plata otra vez. */
  async retry(id: string): Promise<void> {
    const status = await this.refundsService.retry(id);
    if (status === null) throw new NotFoundException("Ese reembolso no existe.");
    if (status !== "done") {
      throw new ConflictException(
        "El proveedor de pagos lo rechazó de nuevo. Revisá que haya saldo en la cuenta y reintentá.",
      );
    }
  }
}
