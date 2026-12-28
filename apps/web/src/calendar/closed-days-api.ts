import { closedDaySchema, type ClosedDay } from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";
import { sendJson } from "../api/send-json.js";

export async function fetchClosedDays(signal?: AbortSignal): Promise<ClosedDay[]> {
  return fetchJson("closed-days", z.array(closedDaySchema), signal);
}

export async function closeDay({ date, reason }: ClosedDay): Promise<void> {
  await sendJson({ method: "PUT", path: `closed-days/${date}`, body: { reason } });
}

export async function reopenDay(date: string): Promise<void> {
  await sendJson({ method: "DELETE", path: `closed-days/${date}` });
}
