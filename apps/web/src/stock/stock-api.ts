import { stockSettingsSchema, type StockSettings } from "@noon-kitchen/contracts";
import { fetchJson } from "../api/fetch-json.js";
import { sendJson } from "../api/send-json.js";

export async function fetchStockSettings(signal?: AbortSignal): Promise<StockSettings> {
  return fetchJson("stock-settings", stockSettingsSchema, signal);
}

export async function saveStockSettings(settings: StockSettings): Promise<void> {
  await sendJson({ method: "PUT", path: "stock-settings", body: settings });
}
