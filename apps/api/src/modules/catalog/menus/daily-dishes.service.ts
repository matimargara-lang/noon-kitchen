import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, eq, gte, inArray } from "drizzle-orm";
import { DATABASE, type Database, type DatabaseReader } from "../../../shared/database/index.js";
import { dishes } from "../dishes/dishes.schema.js";
import { dailyDishes, weeklyMenus } from "./menus.schema.js";

/** Lo que un pedido necesita saber de un plato que ya reservó. */
export interface ReservedDish {
  name: string;
  /** `false` si el local avisó que no lo puede preparar (RF-34). */
  isAvailable: boolean;
}

/** Platos de cada día, para que `orders` muestre los pedidos sin leer las tablas del catálogo. */
@Injectable()
export class DailyDishesService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async find(
    dailyDishIds: string[],
    source: DatabaseReader = this.database,
  ): Promise<Map<string, ReservedDish>> {
    const rows = await source
      .select({ id: dailyDishes.id, name: dishes.name, isAvailable: dailyDishes.isAvailable })
      .from(dailyDishes)
      .innerJoin(dishes, eq(dishes.id, dailyDishes.dishId))
      .where(inArray(dailyDishes.id, dailyDishIds));
    return new Map(rows.map(({ id, ...dish }) => [id, dish]));
  }

  /** Los que no se pueden preparar, desde esa fecha. */
  async findUnavailableFrom(date: string): Promise<string[]> {
    const rows = await this.database
      .select({ id: dailyDishes.id })
      .from(dailyDishes)
      .where(and(eq(dailyDishes.isAvailable, false), gte(dailyDishes.date, date)));
    return rows.map(({ id }) => id);
  }

  /**
   * Deja de ofrecer un plato que no se va a poder preparar. Desde ese momento nadie más lo compra,
   * ni en la web ni en el mostrador. Qué pasa con los pedidos que ya lo tienen lo decide `orders`.
   */
  async markUnavailable(dailyDishId: string, today: string): Promise<void> {
    const [dish] = await this.database
      .select({ date: dailyDishes.date, publishedAt: weeklyMenus.publishedAt })
      .from(dailyDishes)
      .innerJoin(weeklyMenus, eq(weeklyMenus.id, dailyDishes.menuId))
      .where(eq(dailyDishes.id, dailyDishId));
    if (!dish) throw new NotFoundException("Ese plato no está en el menú.");
    if (!dish.publishedAt) {
      throw new ConflictException("Ese menú es un borrador: sacá el plato y guardalo.");
    }
    if (dish.date < today) throw new ConflictException("Ese día ya pasó.");
    await this.database
      .update(dailyDishes)
      .set({ isAvailable: false })
      .where(eq(dailyDishes.id, dailyDishId));
  }
}
