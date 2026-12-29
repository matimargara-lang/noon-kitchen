import {
  counterMenuSchema,
  pickupOrderSchema,
  type CounterMenu,
  type CounterSaleInput,
  type PickupOrder,
} from "@noon-kitchen/contracts";
import { fetchJson } from "../api/fetch-json.js";
import { sendAndRead, sendJson } from "../api/send-json.js";

export async function findPickupOrder(code: string): Promise<PickupOrder> {
  return sendAndRead(
    {
      method: "GET",
      path: `pickups/${code}`,
      messages: {
        404: "No hay ningún pedido con ese código. Pedile al cliente que lo lea de nuevo.",
      },
    },
    pickupOrderSchema,
  );
}

export async function deliverOrder(code: string): Promise<void> {
  await sendJson({ method: "POST", path: `pickups/${code}/delivery` });
}

export async function fetchCounterMenu(signal?: AbortSignal): Promise<CounterMenu> {
  return fetchJson("counter-menu", counterMenuSchema, signal);
}

export async function registerSale(sale: CounterSaleInput): Promise<void> {
  await sendJson({ method: "POST", path: "counter-sales", body: sale });
}
