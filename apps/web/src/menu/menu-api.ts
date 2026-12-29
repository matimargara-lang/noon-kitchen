import {
  addDays,
  weeklyMenuSchema,
  type ClosedDay,
  type MenuInput,
  type WeeklyMenu,
} from "@noon-kitchen/contracts";
import { fetchJson } from "../api/fetch-json.js";
import { fetchClosedDays } from "../calendar/closed-days-api.js";
import { sendJson } from "../api/send-json.js";

const DAYS_IN_WEEK = 7;

export interface WeekData {
  menu: WeeklyMenu;
  /** Menú de la semana anterior, para sugerir los precios. */
  previousMenu: WeeklyMenu;
  closedDays: ClosedDay[];
}

/** Trae todo lo que hace falta para editar una semana. */
export async function fetchWeek(monday: string, signal?: AbortSignal): Promise<WeekData> {
  const [menu, previousMenu, closedDays] = await Promise.all([
    fetchJson(`menus/${monday}`, weeklyMenuSchema, signal),
    fetchJson(`menus/${addDays(monday, -DAYS_IN_WEEK)}`, weeklyMenuSchema, signal),
    fetchClosedDays(signal),
  ]);
  return { menu, previousMenu, closedDays };
}

export async function saveMenu(monday: string, input: MenuInput): Promise<void> {
  await sendJson({ method: "PUT", path: `menus/${monday}`, body: input });
}

export async function publishMenu(monday: string): Promise<void> {
  await sendJson({ method: "POST", path: `menus/${monday}/publish` });
}
