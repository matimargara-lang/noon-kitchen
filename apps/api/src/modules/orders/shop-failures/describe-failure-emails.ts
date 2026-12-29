import { formatLongDate, ORDER_CUTOFF_TIME, type OrderMeal } from "@noon-kitchen/contracts";

interface Notice {
  subject: string;
  text: string;
}

interface OrderNotice {
  name: string;
  date: string;
  /** Dónde ve el cliente sus pedidos. */
  ordersUrl: string;
}

interface MissingNotice extends OrderNotice {
  missingMeals: OrderMeal[];
}

/** Falta un plato y el cliente todavía puede elegir qué hacer (RF-61). */
export function describeMissingMeals({
  name,
  date,
  ordersUrl,
  missingMeals,
}: MissingNotice): Notice {
  return {
    subject: `Falta un plato de tu pedido del ${formatLongDate(date)}`,
    text: [
      `Hola, ${name}. No vamos a poder preparar esto para el ${formatLongDate(date)}:`,
      listMeals(missingMeals),
      "Podés elegir otro plato de ese día, sin pagar nada más, o que te devolvamos la plata:",
      ordersUrl,
      `Si no elegís antes de las ${ORDER_CUTOFF_TIME} de ese día, te devolvemos la plata.`,
    ].join("\n\n"),
  };
}

interface RefundNotice extends MissingNotice {
  /** Cuánto se devuelve, ya escrito como precio. */
  refund: string;
  /** Si no quedó nada para retirar. */
  isCancelled: boolean;
}

/** Falta un plato y ya no hay tiempo de elegir: se devuelve solo (RF-36). */
export function describeMissingRefund(notice: RefundNotice): Notice {
  const { name, date, ordersUrl, missingMeals, refund, isCancelled } = notice;
  return {
    subject: `Te devolvemos ${refund} de tu pedido del ${formatLongDate(date)}`,
    text: [
      `Hola, ${name}. No pudimos preparar esto para el ${formatLongDate(date)}:`,
      listMeals(missingMeals),
      `Te devolvemos ${refund} por el mismo medio de pago. No tenés que hacer nada.`,
      isCancelled
        ? "Era todo lo que llevaba tu pedido, así que ya no hay nada para retirar."
        : "El resto del pedido te espera a la hora de siempre, con el mismo código.",
      `Tus pedidos:\n${ordersUrl}`,
    ].join("\n\n"),
  };
}

interface ClosedDayNotice extends OrderNotice {
  reason: string;
  refund: string;
}

/** El local no abre ese día: el pedido se cancela y se devuelve entero (RF-62). */
export function describeClosedDay({
  name,
  date,
  reason,
  refund,
  ordersUrl,
}: ClosedDayNotice): Notice {
  return {
    subject: `Cancelamos tu pedido del ${formatLongDate(date)}`,
    text: [
      `Hola, ${name}. El ${formatLongDate(date)} no vamos a abrir. Motivo: ${reason}.`,
      `Cancelamos tu pedido y te devolvemos ${refund} por el mismo medio de pago. No tenés que hacer nada.`,
      `Tus pedidos:\n${ordersUrl}`,
    ].join("\n\n"),
  };
}

function listMeals(meals: OrderMeal[]): string {
  return meals.map(({ name, quantity }) => `${quantity} × ${name}`).join("\n");
}
