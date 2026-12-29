import type { PickupOrder } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { DATABASE, type Database, type DatabaseReader } from "../../../shared/database/index.js";
import { pickupDays } from "../pickup-slots/pickup-days.schema.js";
import { OrderMealsService } from "../purchases/order-meals.service.js";
import { orders } from "../purchases/purchases.schema.js";
import { checkDelivery } from "./check-delivery.js";

/** Retiro de los pedidos en el mostrador. */
@Injectable()
export class PickupsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly orderMealsService: OrderMealsService,
  ) {}

  /** Un pedido por su código, y si se puede entregar ahora (RF-40). */
  async find(code: string, now: Date): Promise<PickupOrder> {
    const order = await this.findByCode(this.database, code);
    const meals = await this.orderMealsService.find(this.database, [order.id]);
    return {
      code,
      date: order.date,
      pickupTime: order.pickupTime,
      meals: meals.get(order.id) ?? [],
      delivery: checkDelivery(order, now),
    };
  }

  /** Marca un pedido como entregado (RF-41). Vuelve a controlar: pudo cambiar desde que se buscó. */
  async deliver(code: string, now: Date): Promise<void> {
    await this.database.transaction(async (transaction) => {
      // Bloquear antes de leer: si el código se usa dos veces a la vez, el segundo ve lo que hizo el primero.
      await transaction
        .select({ id: orders.id })
        .from(orders)
        .where(eq(orders.pickupCode, code))
        .for("update");
      const order = await this.findByCode(transaction, code);

      const delivery = checkDelivery(order, now);
      if (delivery.status === "blocked") throw new ConflictException(delivery.reason);
      await transaction
        .update(orders)
        .set({ status: "delivered", deliveredAt: now })
        .where(eq(orders.id, order.id));
    });
  }

  private async findByCode(source: DatabaseReader, code: string) {
    const [order] = await source
      .select({
        id: orders.id,
        status: orders.status,
        date: orders.date,
        pickupTime: orders.pickupTime,
        closesAt: pickupDays.closesAt,
        deliveredAt: orders.deliveredAt,
      })
      .from(orders)
      .innerJoin(pickupDays, eq(pickupDays.date, orders.date))
      .where(eq(orders.pickupCode, code));
    if (!order) throw new NotFoundException("No hay ningún pedido con ese código.");
    return order;
  }
}
