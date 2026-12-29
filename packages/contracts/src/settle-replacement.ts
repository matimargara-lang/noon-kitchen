import { getTotal } from "./purchase.js";

interface Replacement {
  /** Lo que el cliente pagó por cada vianda del plato que falta. */
  paid: string;
  /** Lo que cuesta hoy el plato que eligió. */
  offered: string;
  quantity: number;
}

interface ReplacementPrice {
  /** Lo que el cliente termina pagando por cada vianda: es lo que se devuelve si después cancela. */
  unitPrice: string;
  /** Lo que se le devuelve ahora, o `null` si no hay diferencia a su favor. */
  refund: string | null;
}

/** Cuánto cuesta cambiar de plato cuando falló el local: nunca más de lo que ya se pagó (RN-30). */
export function settleReplacement({ paid, offered, quantity }: Replacement): ReplacementPrice {
  if (Number(offered) >= Number(paid)) return { unitPrice: paid, refund: null };
  // La cantidad en negativo resta: así la cuenta se hace en centavos enteros, sin perder decimales.
  const refund = getTotal([
    { price: paid, quantity },
    { price: offered, quantity: -quantity },
  ]);
  return { unitPrice: offered, refund };
}
