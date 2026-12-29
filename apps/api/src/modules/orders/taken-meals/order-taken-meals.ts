import { Injectable } from "@nestjs/common";
import { eq, inArray, sql } from "drizzle-orm";
import type { DatabaseReader } from "../../../shared/database/index.js";
import type { TakenCount, TakenMeals } from "../../catalog/index.js";
import { counterSaleLines } from "../counter-sales/counter-sales.schema.js";
import { isHeld } from "../purchases/is-held.js";
import { orderLines, orders, purchases } from "../purchases/purchases.schema.js";

/** Le cuenta al catálogo cuántas viandas ocupan los pedidos y las ventas de mostrador. */
@Injectable()
export class OrderTakenMeals implements TakenMeals {
  async count(
    source: DatabaseReader,
    dailyDishIds: string[],
    now: Date,
  ): Promise<Map<string, TakenCount>> {
    const reservedRows = await source
      .select({
        id: orderLines.dailyDishId,
        meals: sql<number>`coalesce(sum(${orderLines.quantity}) filter (where ${orderLines.status} = 'active' and ${isHeld(now)}), 0)::int`,
      })
      .from(orderLines)
      .innerJoin(orders, eq(orders.id, orderLines.orderId))
      .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
      .where(inArray(orderLines.dailyDishId, dailyDishIds))
      .groupBy(orderLines.dailyDishId);
    const soldRows = await source
      .select({
        id: counterSaleLines.dailyDishId,
        meals: sql<number>`sum(${counterSaleLines.quantity})::int`,
      })
      .from(counterSaleLines)
      .where(inArray(counterSaleLines.dailyDishId, dailyDishIds))
      .groupBy(counterSaleLines.dailyDishId);

    const reserved = new Map(reservedRows.map((row) => [row.id, row.meals]));
    const sold = new Map(soldRows.map((row) => [row.id, row.meals]));
    const takenIds = [...new Set([...reserved.keys(), ...sold.keys()])];
    return new Map(
      takenIds.map((id) => [id, { reserved: reserved.get(id) ?? 0, sold: sold.get(id) ?? 0 }]),
    );
  }
}
