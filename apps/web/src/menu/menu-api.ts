import {
  addDays,
  affectedOrdersSchema,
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

/** Cuántos pedidos sin terminar llevan un plato de un día. */
export async function countOrdersWith(dailyDishId: string, signal?: AbortSignal): Promise<number> {
  const path = `unavailable-dishes/${dailyDishId}/affected-orders`;
  return (await fetchJson(path, affectedOrdersSchema, signal)).orderCount;
}

/** Avisa que un plato no se va a poder preparar ese día. No se puede deshacer. */
export async function markUnavailable(dailyDishId: string): Promise<void> {
  await sendJson({ method: "PUT", path: `unavailable-dishes/${dailyDishId}` });
}

export async function publishMenu(monday: string): Promise<void> {
  await sendJson({ method: "POST", path: `menus/${monday}/publish` });
}
