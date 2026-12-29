import { kitchenDaySchema, type KitchenDay } from "@noon-kitchen/contracts";
import { fetchJson } from "../api/fetch-json.js";
import { sendJson } from "../api/send-json.js";

export async function fetchKitchenDay(date: string, signal?: AbortSignal): Promise<KitchenDay> {
  return fetchJson(`kitchen/days/${date}`, kitchenDaySchema, signal);
}

export async function saveReadiness(orderId: string, isReady: boolean): Promise<void> {
  await sendJson({
    method: "PUT",
    path: `kitchen/orders/${orderId}/readiness`,
    body: { isReady },
  });
}
