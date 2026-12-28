import {
  addDays,
  dishSchema,
  weeklyMenuSchema,
  type Dish,
  type MenuInput,
  type WeeklyMenu,
} from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";
import { sendJson } from "../api/send-json.js";

const DAYS_IN_WEEK = 7;

export interface WeekData {
  menu: WeeklyMenu;
  /** Menú de la semana anterior, para sugerir los precios. */
  previousMenu: WeeklyMenu;
  dishes: Dish[];
}

/** Trae todo lo que hace falta para editar una semana. */
export async function fetchWeek(monday: string, signal?: AbortSignal): Promise<WeekData> {
  const [menu, previousMenu, dishes] = await Promise.all([
    fetchJson(`menus/${monday}`, weeklyMenuSchema, signal),
    fetchJson(`menus/${addDays(monday, -DAYS_IN_WEEK)}`, weeklyMenuSchema, signal),
    fetchJson("dishes", z.array(dishSchema), signal),
  ]);
  return { menu, previousMenu, dishes };
}

export async function saveMenu(monday: string, input: MenuInput): Promise<void> {
  await sendJson({ method: "PUT", path: `menus/${monday}`, body: input });
}

export async function publishMenu(monday: string): Promise<void> {
  await sendJson({ method: "POST", path: `menus/${monday}/publish` });
}
