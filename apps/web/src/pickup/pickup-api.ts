import { pickupSettingsSchema, type PickupSettings } from "@noon-kitchen/contracts";
import { fetchJson } from "../api/fetch-json.js";
import { sendJson } from "../api/send-json.js";

export async function fetchPickupSettings(signal?: AbortSignal): Promise<PickupSettings> {
  return fetchJson("pickup-settings", pickupSettingsSchema, signal);
}

export async function savePickupSettings(settings: PickupSettings): Promise<void> {
  await sendJson({ method: "PUT", path: "pickup-settings", body: settings });
}
