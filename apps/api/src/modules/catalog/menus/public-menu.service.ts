import { getMondayOf, getServiceDays, type MenuDay } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { and, asc, gte, inArray, isNotNull } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { ClosedDaysService } from "../closed-days/closed-days.service.js";
import { DishesService } from "../dishes/dishes.service.js";
import { StockSettingsService } from "../stock-settings/stock-settings.service.js";
import { dailyDishes, weeklyMenus } from "./menus.schema.js";
import { RESERVED_MEALS, type ReservedMeals } from "./reserved-meals.js";
import { getWebAvailability } from "./web-availability.js";

@Injectable()
export class PublicMenuService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(RESERVED_MEALS) private readonly reservedMeals: ReservedMeals,
    private readonly dishesService: DishesService,
    private readonly closedDaysService: ClosedDaysService,
    private readonly stockSettingsService: StockSettingsService,
  ) {}

  /** Días publicados desde `today`, con los platos que se pueden reservar (RF-16). */
  async findFrom(today: string): Promise<MenuDay[]> {
    const menus = await this.database
      .select({ id: weeklyMenus.id, monday: weeklyMenus.monday })
      .from(weeklyMenus)
      .where(and(isNotNull(weeklyMenus.publishedAt), gte(weeklyMenus.monday, getMondayOf(today))))
      .orderBy(asc(weeklyMenus.monday));
    if (menus.length === 0) return [];

    const menuIds = menus.map((menu) => menu.id);
    const [items, dishes, closedDays, settings] = await Promise.all([
      this.database.select().from(dailyDishes).where(inArray(dailyDishes.menuId, menuIds)),
      this.dishesService.list(),
      this.closedDaysService.findAll(),
      this.stockSettingsService.find(),
    ]);
    const reserved = await this.reservedMeals.count(
      this.database,
      items.map((item) => item.id),
      new Date(),
    );
    const itemsByDate = Map.groupBy(items, (item) => item.date);
    const reasonByDate = new Map(closedDays.map((day) => [day.date, day.reason]));
    const activeDishes = dishes.filter((dish) => dish.isActive);

    const days = menus.flatMap((menu) => getServiceDays(menu.monday));
    return days
      .filter((date) => date >= today)
      .map((date) => {
        const closedReason = reasonByDate.get(date) ?? null;
        if (closedReason !== null) return { date, closedReason, dishes: [] };

        const itemByDishId = new Map(
          (itemsByDate.get(date) ?? []).map((item) => [item.dishId, item]),
        );
        // Recorre los platos, que ya vienen ordenados por nombre.
        const offered = activeDishes.flatMap(({ id: dishId, name, description, photoId, tags }) => {
          const item = itemByDishId.get(dishId);
          if (!item) return [];
          const { id, price, stock } = item;
          const available = getWebAvailability({ stock, reserved: reserved.get(id), settings });
          return [{ id, name, description, photoId, tags, price, available }];
        });
        return { date, closedReason, dishes: offered };
      });
  }
}
