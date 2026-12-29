import { getShopDate, getShopTime, type PickupOrder } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable, NotFoundException, Optional } from "@nestjs/common";
import { and, eq, inArray, lt, lte, or } from "drizzle-orm";
import { DATABASE, type Database, type DatabaseReader } from "../../../shared/database/index.js";
import { pickupDays } from "../pickup-slots/pickup-days.schema.js";
import { mealsOf, OrderMealsService } from "../purchases/order-meals.service.js";
import { orders } from "../purchases/purchases.schema.js";
import { checkDelivery } from "./check-delivery.js";
import { IGNORES_PICKUP_HOURS } from "./ignores-pickup-hours.js";

/** Retiro de los pedidos en el mostrador. */
@Injectable()
export class PickupsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly orderMealsService: OrderMealsService,
    @Optional() @Inject(IGNORES_PICKUP_HOURS) private readonly ignoresHours = false,
  ) {}

  /** Un pedido por su código, y si se puede entregar ahora (RF-40). */
  async find(code: string, now: Date): Promise<PickupOrder> {
    const order = await this.findByCode(this.database, code);
    return {
      code,
      date: order.date,
      pickupTime: order.pickupTime,
      isReady: order.status === "ready",
      meals: order.meals,
      delivery: checkDelivery(order, { now, ignoresHours: this.ignoresHours }),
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

      const delivery = checkDelivery(order, { now, ignoresHours: this.ignoresHours });
      if (delivery.status === "blocked") throw new ConflictException(delivery.reason);
      await transaction
        .update(orders)
        .set({ status: "delivered", deliveredAt: now })
        .where(eq(orders.id, order.id));
    });
  }

  /**
   * Tarea repetible (D-16): los pedidos que nadie retiró a tiempo quedan como no retirados (RF-42).
   * No se reembolsan y sus viandas no vuelven al stock (RN-15).
   */
  async markNotPickedUp(now: Date): Promise<void> {
    const today = getShopDate(now);
    await this.database
      .update(orders)
      .set({ status: "not_picked_up" })
      .from(pickupDays)
      .where(
        and(
          eq(pickupDays.date, orders.date),
          inArray(orders.status, ["confirmed", "ready"]),
          or(
            lt(orders.date, today),
            and(eq(orders.date, today), lte(pickupDays.closesAt, getShopTime(now))),
          ),
        ),
      );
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
    const { meals, missingMeals } = mealsOf(
      await this.orderMealsService.find(source, [order]),
      order.id,
    );
    return { ...order, meals, isMissingMeals: missingMeals.length > 0 };
  }
}
