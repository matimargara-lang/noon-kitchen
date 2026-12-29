import { formatLongDate, getSlotTimes, type PickupDay } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { and, count, eq } from "drizzle-orm";
import {
  DATABASE,
  type Database,
  type DatabaseReader,
  type Transaction,
} from "../../../shared/database/index.js";
import { PickupSettingsService } from "../pickup-settings/pickup-settings.service.js";
import { isHeld } from "../purchases/is-held.js";
import { orders, purchases } from "../purchases/purchases.schema.js";
import { pickupDays } from "./pickup-days.schema.js";

interface Place {
  date: string;
  time: string;
}

@Injectable()
export class PickupSlotsService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly pickupSettingsService: PickupSettingsService,
  ) {}

  /** Turnos de un día, con los lugares que quedan en cada uno (RF-21). */
  async find(date: string, now: Date): Promise<PickupDay> {
    const { slotCapacity, ...hours } = await this.pickupSettingsService.find();
    const taken = await this.countOrders(this.database, date, now);
    const [day] = await this.database.select().from(pickupDays).where(eq(pickupDays.date, date));

    const schedule = day && taken.size > 0 ? day : hours;
    const slots = getSlotTimes(schedule).map((time) => ({
      time,
      // Puede haber más pedidos que lugares si el cupo bajó después (RN-38).
      placesLeft: Math.max(0, slotCapacity - (taken.get(time) ?? 0)),
    }));
    return { closesAt: schedule.closesAt, slots };
  }

  /**
   * Comprueba que el turno tenga lugar y bloquea el día hasta que termine la transacción:
   * quien quiera otro lugar de ese día espera, y después ve este pedido (RNF-01).
   */
  async takePlace(transaction: Transaction, { date, time }: Place, now: Date): Promise<void> {
    const { slotCapacity, ...hours } = await this.pickupSettingsService.find(transaction);
    const [day] = await transaction
      .insert(pickupDays)
      .values({ date, ...hours })
      // No cambia nada, pero bloquea la fila si ya existía.
      .onConflictDoUpdate({ target: pickupDays.date, set: { date } })
      .returning();
    if (!day) throw new Error("La base no devolvió el día de retiro.");

    const taken = await this.countOrders(transaction, date, now);
    const isFirstOrder = taken.size === 0;
    if (isFirstOrder) {
      // Pudo quedar de un pedido que no se pagó: sin pedidos vale la configuración actual.
      await transaction.update(pickupDays).set(hours).where(eq(pickupDays.date, date));
    }

    if (!getSlotTimes(isFirstOrder ? hours : day).includes(time)) {
      throw new ConflictException(
        `El ${formatLongDate(date)} no hay un turno a las ${time}. Elegí otro.`,
      );
    }
    if ((taken.get(time) ?? 0) >= slotCapacity) {
      throw new ConflictException(
        `El turno de las ${time} del ${formatLongDate(date)} se completó. Elegí otro.`,
      );
    }
  }

  /** Cuántos pedidos ocupan cada turno de ese día. Los turnos vacíos no aparecen. */
  private async countOrders(
    source: DatabaseReader,
    date: string,
    now: Date,
  ): Promise<Map<string, number>> {
    const rows = await source
      .select({ time: orders.pickupTime, orderCount: count() })
      .from(orders)
      .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
      .where(and(eq(orders.date, date), isHeld(now)))
      .groupBy(orders.pickupTime);
    return new Map(rows.map((row) => [row.time, row.orderCount]));
  }
}
