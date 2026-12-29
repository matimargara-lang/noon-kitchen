import {
  checkoutSchema,
  customerOrderSchema,
  menuDaySchema,
  pendingPurchaseSchema,
  pickupDaySchema,
  purchaseDetailSchema,
  type CustomerOrder,
  type MenuDay,
  type OfferedDish,
  type PendingPurchase,
  type PickupDay,
  type PurchaseDetail,
  type PurchaseInput,
} from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";
import { sendAndRead, sendJson } from "../api/send-json.js";

/** Lo que hace falta para comprar: el menú actual y los turnos de cada día elegido. */
export interface PurchaseOptions {
  days: MenuDay[];
  pickupDays: ReadonlyMap<string, PickupDay>;
}

export async function fetchPurchaseOptions(
  dates: string[],
  signal?: AbortSignal,
): Promise<PurchaseOptions> {
  const [days, pickupDays] = await Promise.all([
    fetchJson("menu", z.array(menuDaySchema), signal),
    Promise.all(dates.map(async (date) => [date, await fetchPickupDay(date, signal)] as const)),
  ]);
  return { days, pickupDays: new Map(pickupDays) };
}

/** Los platos que se pueden reservar un día. Ninguno, si no se ofrece nada. */
export async function fetchDishesOf(date: string, signal?: AbortSignal): Promise<OfferedDish[]> {
  const days = await fetchJson("menu", z.array(menuDaySchema), signal);
  return days.find((day) => day.date === date)?.dishes ?? [];
}

/** Los turnos de un día, con los lugares que quedan. */
export async function fetchPickupDay(date: string, signal?: AbortSignal): Promise<PickupDay> {
  return fetchJson(`pickup-slots/${date}`, pickupDaySchema, signal);
}

export async function createPurchase(input: PurchaseInput): Promise<PendingPurchase> {
  return sendAndRead({ method: "POST", path: "purchases", body: input }, pendingPurchaseSchema);
}

/** Abre el pago de una compra y devuelve la dirección donde se paga. */
export async function startPayment(purchaseId: string): Promise<string> {
  const { url } = await sendAndRead(
    { method: "POST", path: `purchases/${purchaseId}/payment` },
    checkoutSchema,
  );
  return url;
}

export async function fetchPurchase(
  purchaseId: string,
  signal?: AbortSignal,
): Promise<PurchaseDetail> {
  return fetchJson(`purchases/${encodeURIComponent(purchaseId)}`, purchaseDetailSchema, signal);
}

export async function fetchOrders(signal?: AbortSignal): Promise<CustomerOrder[]> {
  return fetchJson("orders", z.array(customerOrderSchema), signal);
}

/** Pasa un pedido a otro turno del mismo día. */
export async function changePickupTime(orderId: string, pickupTime: string): Promise<void> {
  await sendJson({
    method: "PUT",
    path: `orders/${encodeURIComponent(orderId)}/pickup-time`,
    body: { pickupTime },
  });
}

/** Un plato que falta en un pedido. */
interface MissingMealRef {
  orderId: string;
  mealId: string;
}

/** Pide que se devuelva un plato que falta. Repetirlo no devuelve la plata dos veces. */
export async function refundMeal({ orderId, mealId }: MissingMealRef): Promise<void> {
  await sendJson({ method: "POST", path: `orders/${orderId}/missing-meals/${mealId}/refund` });
}

/** Cambia un plato que falta por otro del mismo día. */
export async function replaceMeal(change: MissingMealRef & { dailyDishId: string }): Promise<void> {
  const { orderId, mealId, dailyDishId } = change;
  await sendJson({
    method: "PUT",
    path: `orders/${orderId}/missing-meals/${mealId}/replacement`,
    body: { dailyDishId },
  });
}

/** Cancela un pedido en término. Repetirlo no devuelve la plata dos veces. */
export async function cancelOrder(orderId: string): Promise<void> {
  await sendJson({ method: "POST", path: `orders/${encodeURIComponent(orderId)}/cancellation` });
}
