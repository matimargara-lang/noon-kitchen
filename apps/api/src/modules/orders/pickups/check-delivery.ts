import {
  formatLongDate,
  getShopDate,
  getShopTime,
  type Delivery,
  type OrderStatus,
} from "@noon-kitchen/contracts";

interface DeliverableOrder {
  status: OrderStatus;
  date: string;
  pickupTime: string;
  /** Hasta qué hora se retira ese día. */
  closesAt: string;
  deliveredAt: Date | null;
  /** Si le falta un plato y el cliente todavía no eligió qué hacer. */
  isMissingMeals: boolean;
}

interface DeliveryMoment {
  now: Date;
  /** Si no importan el día ni la hora de cierre, como en la demo. */
  ignoresHours: boolean;
}

/** Si un pedido se puede entregar ahora y, si no, por qué (RN-14 y RN-15). */
export function checkDelivery(
  order: DeliverableOrder,
  { now, ignoresHours }: DeliveryMoment,
): Delivery {
  const { status, date, pickupTime, closesAt, deliveredAt, isMissingMeals } = order;
  const today = getShopDate(now);
  const time = getShopTime(now);

  if (deliveredAt) {
    const day = formatLongDate(getShopDate(deliveredAt));
    return blocked(`Ya se entregó el ${day} a las ${getShopTime(deliveredAt)}.`);
  }
  if (status === "cancelled") return blocked("Este pedido se canceló.");
  if (status === "pending_payment") {
    return blocked("Este pedido no está confirmado.");
  }

  const isOver = date < today || (date === today && time >= closesAt);
  if (!ignoresHours) {
    if (date > today) return blocked(`Es para el ${formatLongDate(date)}.`);
    // Se mira la hora y no solo el estado: la tarea que lo marca puede atrasarse.
    if (isOver || status === "not_picked_up") {
      return blocked(`Se podía retirar hasta el ${formatLongDate(date)} a las ${closesAt}.`);
    }
  }

  if (isMissingMeals) {
    return blocked(
      "Falta un plato y el cliente no eligió qué hacer. Puede elegirlo ahora en «Mis pedidos».",
    );
  }

  const isEarly = date > today || (date === today && time < pickupTime);
  if (isEarly && status !== "ready") {
    return blocked("Llegó antes de su turno y la cocina todavía no lo terminó.");
  }
  return { status: "allowed" };
}

function blocked(reason: string): Delivery {
  return { status: "blocked", reason };
}
