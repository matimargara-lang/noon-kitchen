import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { PickupSlotsService } from "../pickup-slots/pickup-slots.service.js";
import { PurchasePaymentsService } from "../purchases/purchase-payments.service.js";
import { orders } from "../purchases/purchases.schema.js";
import { findChangeProblem } from "./find-change-problem.js";
import { lockOwnOrder, type OwnOrder } from "./lock-own-order.js";

/** Cambios de turno que pide el cliente. */
@Injectable()
export class PickupTimeService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly pickupSlotsService: PickupSlotsService,
    private readonly purchasePaymentsService: PurchasePaymentsService,
  ) {}

  /**
   * Pasa un pedido propio a otro turno del mismo día, si tiene lugar (RF-33). El turno viejo queda
   * libre al guardar el nuevo; si no hay lugar, el pedido conserva el que tenía.
   */
  async change(ownOrder: OwnOrder, pickupTime: string, now: Date): Promise<void> {
    // Un lugar vencido no se ocupa sin preguntar antes si se pagó, igual que al comprar (D-42).
    await this.purchasePaymentsService.settleExpired(now);
    await this.database.transaction(async (transaction) => {
      const order = await lockOwnOrder(transaction, ownOrder);
      const problem = findChangeProblem(order, now);
      if (problem !== null) throw new ConflictException(problem);
      // Ya ocupa ese lugar: si el turno está completo, no hay que rechazarlo.
      if (order.pickupTime === pickupTime) return;

      await this.pickupSlotsService.takePlace(
        transaction,
        { date: order.date, time: pickupTime },
        now,
      );
      await transaction
        .update(orders)
        // Si ya se le había recordado el turno viejo, hace falta recordarle el nuevo.
        .set({ pickupTime, remindedAt: null })
        .where(eq(orders.id, ownOrder.orderId));
    });
  }
}
