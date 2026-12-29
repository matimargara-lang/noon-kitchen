import { getShopDate, SHOP_TIME_ZONE } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { readEnv } from "../../../shared/config/env.js";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { ContactsService } from "../../identity/index.js";
import { EmailOutbox } from "../../notifications/index.js";
import { pickupDays } from "../pickup-slots/pickup-days.schema.js";
import { mealsOf, OrderMealsService } from "../purchases/order-meals.service.js";
import { orders, purchases } from "../purchases/purchases.schema.js";
import { describeReminder } from "./describe-reminder.js";

/** Cuánto antes de su turno se le avisa a cada cliente. */
const REMINDER_MINUTES = 60;

/** El momento exacto del turno: la fecha y la hora se guardan por separado, y son las del local. */
const PICKUP_AT = sql`((${orders.date} + ${orders.pickupTime}) at time zone ${SHOP_TIME_ZONE})`;

/** Recordatorios de retiro por email (RF-60). */
@Injectable()
export class RemindersService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly contactsService: ContactsService,
    private readonly emailOutbox: EmailOutbox,
    private readonly orderMealsService: OrderMealsService,
  ) {}

  /** Tarea repetible (D-16): avisa a quienes retiran en la próxima hora, una sola vez a cada uno. */
  async sendDue(now: Date): Promise<void> {
    await this.database.transaction((transaction) => this.scheduleDue(transaction, now));
    // También salen los avisos que hayan quedado de antes, sean de lo que sean.
    await this.emailOutbox.sendPending(now);
  }

  private async scheduleDue(transaction: Transaction, now: Date): Promise<void> {
    const due = await this.lockDue(transaction, now);
    if (due.length === 0) return;
    const contacts = await this.contactsService.find(
      due.map((order) => order.userId),
      transaction,
    );
    const contents = await this.orderMealsService.find(transaction, due);
    const ordersUrl = new URL("/mis-pedidos", readEnv().WEB_URL).href;

    const emails = due.flatMap(({ id, userId, pickupTime, closesAt, code, pickupAt }) => {
      const contact = contacts.get(userId);
      if (!contact || code === null) return [];
      const { meals } = mealsOf(contents, id);
      const reminder = { name: contact.name, pickupTime, closesAt, code, meals, ordersUrl };
      return [{ to: contact.email, ...describeReminder(reminder), expiresAt: pickupAt }];
    });
    await this.emailOutbox.add(transaction, emails);
    await transaction
      .update(orders)
      .set({ remindedAt: now })
      .where(
        inArray(
          orders.id,
          due.map((order) => order.id),
        ),
      );
  }

  /** Pedidos de hoy a los que les falta una hora o menos, salvo los que se compraron con menos tiempo. */
  private async lockDue(transaction: Transaction, now: Date) {
    const currentTime = sql`${now.toISOString()}::timestamptz`;
    const remindAt = sql`${PICKUP_AT} - make_interval(mins => ${REMINDER_MINUTES})`;
    return transaction
      .select({
        id: orders.id,
        status: orders.status,
        userId: purchases.userId,
        pickupTime: orders.pickupTime,
        code: orders.pickupCode,
        closesAt: pickupDays.closesAt,
        pickupAt: PICKUP_AT.mapWith((value: string) => new Date(value)),
      })
      .from(orders)
      .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
      .innerJoin(pickupDays, eq(pickupDays.date, orders.date))
      .where(
        and(
          eq(orders.date, getShopDate(now)),
          inArray(orders.status, ["confirmed", "ready"]),
          isNull(orders.remindedAt),
          sql`${PICKUP_AT} > ${currentTime}`,
          sql`${remindAt} between ${purchases.createdAt} and ${currentTime}`,
        ),
      )
      .for("update", { of: orders, skipLocked: true });
  }
}
