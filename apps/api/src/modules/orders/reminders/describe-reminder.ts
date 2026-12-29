import type { OrderMeal } from "@noon-kitchen/contracts";

interface Reminder {
  name: string;
  pickupTime: string;
  /** Hasta qué hora se puede retirar ese día. */
  closesAt: string;
  code: string;
  meals: OrderMeal[];
  ordersUrl: string;
}

/** El recordatorio de un pedido que se retira hoy (RF-60). */
export function describeReminder({
  name,
  pickupTime,
  closesAt,
  code,
  meals,
  ordersUrl,
}: Reminder): {
  subject: string;
  text: string;
} {
  return {
    subject: `Hoy retirás tu pedido a las ${pickupTime}`,
    text: [
      `Hola, ${name}. Te esperamos hoy a las ${pickupTime}.`,
      `Tu código de retiro es ${code}. Mostralo en el sector de retiros, sin hacer la fila.`,
      `Llevás:\n${meals.map((meal) => `${meal.quantity} × ${meal.name}`).join("\n")}`,
      `Si se te hace tarde, podés pasar hasta las ${closesAt}.`,
      `Tus pedidos:\n${ordersUrl}`,
    ].join("\n\n"),
  };
}
