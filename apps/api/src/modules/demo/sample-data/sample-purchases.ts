/** El pedido de un día, en una compra de ejemplo. */
export interface SampleOrder {
  /** 0 es el primero de los días que se le pasan al servicio; 1, el siguiente. */
  day: number;
  pickupTime: string;
  /** Cuántas viandas de cada plato de ese día, en el orden de `SAMPLE_WEEK`. */
  quantities: number[];
}

export interface SamplePurchase {
  customer: string;
  /** Cómo quedó: pagada, esperando el pago o vencida sin pagar. */
  result: "paid" | "pending" | "expired";
  orders: SampleOrder[];
}

/** Compras del último día de atención: las dos primeras se retiran y la otra, no. */
export const PAST_PURCHASES: SamplePurchase[] = [
  {
    customer: "Valeria Núñez",
    result: "paid",
    orders: [{ day: 0, pickupTime: "12:00", quantities: [1, 1, 0] }],
  },
  {
    customer: "Hugo Medina",
    result: "paid",
    orders: [{ day: 0, pickupTime: "13:00", quantities: [0, 2, 1] }],
  },
  {
    customer: "Julián Acosta",
    result: "paid",
    orders: [{ day: 0, pickupTime: "13:30", quantities: [2, 0, 0] }],
  },
];

/**
 * Compras de los días que vienen. El primer día queda con un plato agotado (14 vendidos), otro con una sola
 * vianda (13) y el turno de las 12:30 completo: así la demo muestra también esos casos.
 */
export const SAMPLE_PURCHASES: SamplePurchase[] = [
  {
    customer: "Lucía Pérez",
    result: "paid",
    orders: [
      { day: 0, pickupTime: "12:00", quantities: [2, 1, 0] },
      { day: 1, pickupTime: "12:15", quantities: [1, 0, 0] },
    ],
  },
  {
    customer: "Tomás Gómez",
    result: "paid",
    orders: [{ day: 0, pickupTime: "12:30", quantities: [1, 2, 0] }],
  },
  {
    customer: "Carla Ruiz",
    result: "paid",
    orders: [{ day: 0, pickupTime: "12:30", quantities: [2, 0, 1] }],
  },
  {
    customer: "Diego Luna",
    result: "paid",
    orders: [{ day: 0, pickupTime: "12:30", quantities: [0, 3, 0] }],
  },
  {
    customer: "Sofía Vega",
    result: "paid",
    orders: [{ day: 0, pickupTime: "12:30", quantities: [3, 0, 0] }],
  },
  {
    customer: "Bruno Castro",
    result: "paid",
    orders: [
      { day: 0, pickupTime: "13:00", quantities: [2, 3, 0] },
      { day: 1, pickupTime: "13:00", quantities: [0, 0, 2] },
    ],
  },
  {
    customer: "Elena Ríos",
    result: "paid",
    orders: [
      { day: 0, pickupTime: "13:15", quantities: [4, 0, 1] },
      { day: 2, pickupTime: "13:15", quantities: [1, 1, 0] },
    ],
  },
  {
    customer: "Nadia Sosa",
    result: "paid",
    orders: [{ day: 0, pickupTime: "12:15", quantities: [0, 4, 0] }],
  },
  {
    // Nadie la va a pagar: a los 10 minutos vence sola, como cualquier otra.
    customer: "Marcos Díaz",
    result: "pending",
    orders: [{ day: 1, pickupTime: "13:30", quantities: [1, 0, 1] }],
  },
  {
    customer: "Irene Paz",
    result: "expired",
    orders: [{ day: 1, pickupTime: "14:00", quantities: [2, 0, 0] }],
  },
];
