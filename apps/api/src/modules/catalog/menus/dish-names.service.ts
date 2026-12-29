import { Inject, Injectable } from "@nestjs/common";
import { eq, inArray } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { dishes } from "../dishes/dishes.schema.js";
import { dailyDishes } from "./menus.schema.js";

@Injectable()
export class DishNamesService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  /** Nombre de cada plato del día, para mostrar pedidos sin que `orders` lea las tablas del catálogo. */
  async find(dailyDishIds: string[]): Promise<Map<string, string>> {
    const rows = await this.database
      .select({ id: dailyDishes.id, name: dishes.name })
      .from(dailyDishes)
      .innerJoin(dishes, eq(dishes.id, dailyDishes.dishId))
      .where(inArray(dailyDishes.id, dailyDishIds));
    return new Map(rows.map((row) => [row.id, row.name]));
  }
}
