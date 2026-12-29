import { readFile } from "node:fs/promises";
import {
  addDays,
  getMondayOf,
  getServiceDays,
  getShopDate,
  isOpenForOrders,
  type MenuItemInput,
} from "@noon-kitchen/contracts";
import { Injectable } from "@nestjs/common";
import { ClosedDaysService, DishesService, MenusService } from "../../catalog/index.js";
import {
  SAMPLE_DISHES,
  SAMPLE_STOCK,
  SAMPLE_WEEK,
  type SampleDish,
  type SampleDishKey,
} from "./sample-dishes.js";

/** `src` y `dist` están a la misma altura: la dirección sirve para los dos. */
const PHOTOS_URL = new URL("../../../../demo-photos/", import.meta.url);
const DAYS_IN_WEEK = 7;

/** Un día del menú: su fecha y el id de cada plato ofrecido, en el orden de `SAMPLE_WEEK`. */
export interface SampleDay {
  date: string;
  dailyDishIds: string[];
}

/** Los días cargados que usan los pedidos de ejemplo. */
interface SampleDays {
  /** El último día de atención antes de hoy. */
  lastDay: SampleDay;
  /** Los días en que se puede reservar, del más cercano al más lejano. */
  openDays: SampleDay[];
}

/** Carga los platos y los menús de ejemplo. */
@Injectable()
export class SampleMenusService {
  constructor(
    private readonly closedDaysService: ClosedDaysService,
    private readonly dishesService: DishesService,
    private readonly menusService: MenusService,
  ) {}

  async create(now: Date): Promise<SampleDays> {
    const dishIds = await this.createDishes();
    const today = getShopDate(now);
    const thisMonday = getMondayOf(today);
    const lastMonday = addDays(thisMonday, -DAYS_IN_WEEK);
    const nextMonday = addDays(thisMonday, DAYS_IN_WEEK);

    // La anterior, para que haya un último día con historia aunque hoy sea lunes. Las otras dos, para
    // que queden días para reservar aunque hoy sea viernes a la tarde.
    const days: SampleDay[] = [];
    for (const monday of [lastMonday, thisMonday, nextMonday]) {
      days.push(...(await this.createMenu(monday, dishIds)));
      await this.menusService.publish(monday, monday);
    }
    // Y una en borrador, para que quien entra como administrador tenga qué publicar.
    await this.createMenu(addDays(nextMonday, DAYS_IN_WEEK), dishIds);

    const closedDate = addDays(nextMonday, SAMPLE_WEEK.length - 1);
    await this.closedDaysService.close({ date: closedDate, reason: "Capacitación del equipo" });
    const lastDay = days.findLast(({ date }) => date < today);
    if (!lastDay) throw new Error("Falta el último día de atención en los datos de ejemplo.");
    return {
      lastDay,
      openDays: days.filter(({ date }) => date !== closedDate && isOpenForOrders(date, now)),
    };
  }

  private async createDishes(): Promise<Map<SampleDishKey, string>> {
    const tags = await this.dishesService.listTags();
    const tagIds = new Map(tags.map((tag) => [tag.name, tag.id]));
    const ids = new Map<SampleDishKey, string>();
    for (const key of new Set(SAMPLE_WEEK.flat())) {
      const { id } = await this.createDish(SAMPLE_DISHES[key], tagIds);
      ids.set(key, id);
    }
    return ids;
  }

  private async createDish(
    { name, description, allergens, diets, photo }: SampleDish,
    tagIds: ReadonlyMap<string, string>,
  ): Promise<{ id: string }> {
    const content = await readFile(new URL(photo, PHOTOS_URL));
    const allergenIds = allergens.map((allergen) => getOrThrow(tagIds, allergen));
    return this.dishesService.create({
      name,
      description,
      allergens:
        allergenIds.length === 0 ? { kind: "none" } : { kind: "contains", tagIds: allergenIds },
      dietTagIds: diets.map((diet) => getOrThrow(tagIds, diet)),
      photo: content.toString("base64"),
    });
  }

  private async createMenu(
    monday: string,
    dishIds: ReadonlyMap<SampleDishKey, string>,
  ): Promise<SampleDay[]> {
    const items: MenuItemInput[] = getServiceDays(monday).flatMap((date, index) =>
      (SAMPLE_WEEK[index] ?? []).map((key) => ({
        date,
        dishId: getOrThrow(dishIds, key),
        price: SAMPLE_DISHES[key].price,
        stock: SAMPLE_STOCK,
      })),
    );
    // Como si hoy fuera ese lunes: así también quedan cargados los días de esta semana que ya pasaron.
    await this.menusService.save(monday, { items }, monday);

    const saved = await this.menusService.find(monday);
    const dailyDishIds = new Map(
      saved.items.map((item) => [`${item.date} ${item.dishId}`, item.id]),
    );
    return getServiceDays(monday).map((date) => ({
      date,
      dailyDishIds: items
        .filter((item) => item.date === date)
        .map((item) => getOrThrow(dailyDishIds, `${date} ${item.dishId}`)),
    }));
  }
}

function getOrThrow<Key extends string>(map: ReadonlyMap<Key, string>, key: Key): string {
  const value = map.get(key);
  if (value === undefined) throw new Error(`Falta «${key}» en los datos de ejemplo.`);
  return value;
}
