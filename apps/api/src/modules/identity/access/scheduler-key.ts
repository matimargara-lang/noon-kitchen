import { createHash, timingSafeEqual } from "node:crypto";
import type { IncomingHttpHeaders } from "node:http";

/**
 * Dice si el pedido trae la clave de las tareas: `Authorization: Bearer …`. Sin una clave
 * configurada, no pasa nadie.
 */
export function hasSchedulerKey(headers: IncomingHttpHeaders, key: string | undefined): boolean {
  if (key === undefined || headers.authorization === undefined) return false;
  // Comparar con `===` tarda más cuanto más se acierta, y así la clave se podría ir adivinando.
  return timingSafeEqual(hash(headers.authorization), hash(`Bearer ${key}`));
}

/** Con el mismo largo siempre, que es lo que necesita `timingSafeEqual`. */
function hash(text: string): Buffer {
  return createHash("sha256").update(text).digest();
}
