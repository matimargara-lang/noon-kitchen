import { affectedOrdersSchema, closedDaySchema, type ClosedDay } from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";
import { sendAndRead, sendJson } from "../api/send-json.js";

export async function fetchClosedDays(signal?: AbortSignal): Promise<ClosedDay[]> {
  return fetchJson("closed-days", z.array(closedDaySchema), signal);
}

/** Cuántos pedidos pagados se cancelarían al cerrar ese día. */
export async function countOrdersOn(date: string): Promise<number> {
  const path = `closed-days/${date}/affected-orders`;
  return (await sendAndRead({ method: "GET", path }, affectedOrdersSchema)).orderCount;
}

/** Cierra un día. Si tenía pedidos pagados, se cancelan y se devuelven. */
export async function closeDay({ date, reason }: ClosedDay): Promise<void> {
  await sendJson({ method: "PUT", path: `closed-days/${date}`, body: { reason } });
}

export async function reopenDay(date: string): Promise<void> {
  await sendJson({ method: "DELETE", path: `closed-days/${date}` });
}
