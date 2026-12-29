import type { SampleOrder } from "./sample-purchases.js";

export interface SampleRefund {
  customer: string;
  /** Por qué hay que devolver: el cliente canceló, o pagó cuando el pedido ya había vencido. */
  cause: "cancellation" | "late_payment";
  order: SampleOrder;
}

/** Son varios porque la demo se comparte: si un visitante reintenta uno, quedan los otros. */
export const SAMPLE_REFUNDS: SampleRefund[] = [
  {
    customer: "Paula Ferrer",
    cause: "cancellation",
    order: { day: 2, pickupTime: "12:00", quantities: [1, 0, 1] },
  },
  {
    customer: "Andrés Molina",
    cause: "late_payment",
    order: { day: 2, pickupTime: "12:45", quantities: [0, 2, 0] },
  },
  {
    customer: "Rocío Ibarra",
    cause: "cancellation",
    order: { day: 3, pickupTime: "13:00", quantities: [1, 0, 0] },
  },
];
