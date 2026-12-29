import { failedRefundSchema, type FailedRefund } from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";
import { sendJson } from "../api/send-json.js";

export async function fetchFailedRefunds(signal?: AbortSignal): Promise<FailedRefund[]> {
  return fetchJson("failed-refunds", z.array(failedRefundSchema), signal);
}

/** Vuelve a pedir un reembolso. Repetirlo no devuelve la plata dos veces. */
export async function retryRefund(id: string): Promise<void> {
  await sendJson({ method: "POST", path: `failed-refunds/${encodeURIComponent(id)}/retry` });
}
