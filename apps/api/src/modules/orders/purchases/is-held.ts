import { sql, type SQL } from "drizzle-orm";
import { orders, purchases } from "./purchases.schema.js";

/**
 * Si un pedido ocupa sus viandas y su turno. Uno sin pagar los ocupa hasta que vence, aunque
 * todavía nadie lo haya marcado como vencido (D-16). La consulta debe unir `orders` y `purchases`.
 */
export function isHeld(now: Date): SQL<boolean> {
  return sql<boolean>`(
    ${orders.status} <> 'cancelled'
    and (${orders.status} <> 'pending_payment' or ${purchases.expiresAt} > ${now.toISOString()}::timestamptz)
  )`;
}
