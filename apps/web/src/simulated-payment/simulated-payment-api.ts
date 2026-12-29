import {
  simulatedChargeSchema,
  type SimulatedCharge,
  type SimulatedDecision,
} from "@noon-kitchen/contracts";
import { fetchJson } from "../api/fetch-json.js";
import { sendJson } from "../api/send-json.js";

export async function fetchCharge(id: string, signal?: AbortSignal): Promise<SimulatedCharge> {
  return fetchJson(`simulated-charges/${encodeURIComponent(id)}`, simulatedChargeSchema, signal);
}

export async function decideCharge(id: string, decision: SimulatedDecision): Promise<void> {
  await sendJson({ method: "PUT", path: `simulated-charges/${id}/decision`, body: decision });
}
