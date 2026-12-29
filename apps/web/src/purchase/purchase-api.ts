import {
  menuDaySchema,
  pendingPurchaseSchema,
  pickupDaySchema,
  type MenuDay,
  type PendingPurchase,
  type PickupDay,
  type PurchaseInput,
} from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";
import { sendAndRead } from "../api/send-json.js";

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
    Promise.all(
      dates.map(
        async (date) =>
          [date, await fetchJson(`pickup-slots/${date}`, pickupDaySchema, signal)] as const,
      ),
    ),
  ]);
  return { days, pickupDays: new Map(pickupDays) };
}

export async function createPurchase(input: PurchaseInput): Promise<PendingPurchase> {
  return sendAndRead({ method: "POST", path: "purchases", body: input }, pendingPurchaseSchema);
}
