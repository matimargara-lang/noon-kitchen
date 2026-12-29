import { and, eq, inArray, sql } from "drizzle-orm";
import type { DatabaseReader } from "../../../shared/database/index.js";
import { orderLines } from "./purchases.schema.js";

/** Cuánto cuesta cada pedido, con los precios del momento de la compra (RN-33) y sin lo ya devuelto. */
export async function findOrderTotals(
  source: DatabaseReader,
  orderIds: string[],
): Promise<Map<string, string>> {
  const rows = await source
    .select({
      orderId: orderLines.orderId,
      // Suma la base, que guarda decimales exactos. Llega como texto para no perderlos.
      total: sql<string>`sum(${orderLines.quantity} * ${orderLines.unitPrice})::text`,
    })
    .from(orderLines)
    .where(and(inArray(orderLines.orderId, orderIds), eq(orderLines.status, "active")))
    .groupBy(orderLines.orderId);
  return new Map(rows.map((row) => [row.orderId, row.total]));
}

export function totalOf(totals: ReadonlyMap<string, string>, orderId: string): string {
  const total = totals.get(orderId);
  if (total === undefined) throw new Error("El pedido no tiene platos.");
  return total;
}
