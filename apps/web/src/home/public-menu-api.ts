import { menuDaySchema, type MenuDay } from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";

export async function fetchPublicMenu(signal?: AbortSignal): Promise<MenuDay[]> {
  return fetchJson("menu", z.array(menuDaySchema), signal);
}
