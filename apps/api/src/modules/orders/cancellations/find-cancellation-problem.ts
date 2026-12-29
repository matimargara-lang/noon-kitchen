import {
  formatLongDate,
  isOpenForOrders,
  ORDER_CUTOFF_TIME,
  type OrderStatus,
} from "@noon-kitchen/contracts";

/** Por qué un cliente ya no puede cancelar su pedido, o `null` si puede (RN-09 y RN-10). */
export function findCancellationProblem(
  { status, date }: { status: OrderStatus; date: string },
  now: Date,
): string | null {
  // Uno listo también se cancela: lo que vale es la hora, y la cocina pudo adelantarse.
  if (status !== "confirmed" && status !== "ready") return "Este pedido ya no se puede cancelar.";
  if (!isOpenForOrders(date, now)) {
    return `Se podía cancelar hasta el ${formatLongDate(date)} a las ${ORDER_CUTOFF_TIME}.`;
  }
  return null;
}
