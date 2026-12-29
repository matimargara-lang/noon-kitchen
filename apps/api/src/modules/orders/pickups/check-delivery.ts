import {
  formatLongDate,
  getShopDate,
  getShopTime,
  type CustomerOrder,
  type Delivery,
} from "@noon-kitchen/contracts";

interface DeliverableOrder {
  status: CustomerOrder["status"];
  date: string;
  pickupTime: string;
  /** Hasta qué hora se retira ese día. */
  closesAt: string;
  deliveredAt: Date | null;
}

/** Si un pedido se puede entregar ahora y, si no, por qué (RN-14 y RN-15). */
export function checkDelivery(order: DeliverableOrder, now: Date): Delivery {
  const { status, date, pickupTime, closesAt, deliveredAt } = order;
  const today = getShopDate(now);
  const time = getShopTime(now);

  if (deliveredAt) {
    const day = formatLongDate(getShopDate(deliveredAt));
    return blocked(`Ya se entregó el ${day} a las ${getShopTime(deliveredAt)}.`);
  }
  if (status !== "confirmed") return blocked("Este pedido no está confirmado.");
  if (date > today) return blocked(`Es para el ${formatLongDate(date)}.`);
  if (date < today || time >= closesAt) {
    return blocked(`Se podía retirar hasta el ${formatLongDate(date)} a las ${closesAt}.`);
  }
  return { status: time < pickupTime ? "early" : "allowed" };
}

function blocked(reason: string): Delivery {
  return { status: "blocked", reason };
}
