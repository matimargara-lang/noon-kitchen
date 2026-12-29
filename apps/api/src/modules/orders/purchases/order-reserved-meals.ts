import { Injectable } from "@nestjs/common";
import { eq, inArray, sql } from "drizzle-orm";
import type { DatabaseReader } from "../../../shared/database/index.js";
import type { ReservedMeals } from "../../catalog/index.js";
import { isHeld } from "./is-held.js";
import { orderLines, orders, purchases } from "./purchases.schema.js";

/** Le cuenta al catálogo cuántas viandas ocupan los pedidos. */
@Injectable()
export class OrderReservedMeals implements ReservedMeals {
  async count(
    source: DatabaseReader,
    dailyDishIds: string[],
    now: Date,
  ): Promise<Map<string, number>> {
    const rows = await source
      .select({
        id: orderLines.dailyDishId,
        reserved: sql<number>`coalesce(sum(${orderLines.quantity}) filter (where ${isHeld(now)}), 0)::int`,
      })
      .from(orderLines)
      .innerJoin(orders, eq(orders.id, orderLines.orderId))
      .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
      .where(inArray(orderLines.dailyDishId, dailyDishIds))
      .groupBy(orderLines.dailyDishId);
    return new Map(rows.map((row) => [row.id, row.reserved]));
  }
}
