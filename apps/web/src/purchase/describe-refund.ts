import type { OrderRefund } from "@noon-kitchen/contracts";
import { formatPrice } from "../ui/format-price.js";

/** Cuánto se devuelve de un pedido y si ya salió. */
export function describeRefund({ amount, status }: OrderRefund): string {
  return status === "done"
    ? `Te devolvimos ${formatPrice(amount)}.`
    : `Te estamos devolviendo ${formatPrice(amount)}.`;
}
