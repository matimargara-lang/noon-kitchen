import { formatLongDate } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import type { Transaction } from "../../../shared/database/index.js";
import { closedDays } from "../closed-days/closed-days.schema.js";
import { dishes } from "../dishes/dishes.schema.js";
import { StockSettingsService } from "../stock-settings/stock-settings.service.js";
import { dailyDishes, weeklyMenus } from "./menus.schema.js";
import { RESERVED_MEALS, type ReservedMeals } from "./reserved-meals.js";
import { getWebAvailability } from "./web-availability.js";

interface WantedMeal {
  dailyDishId: string;
  date: string;
  quantity: number;
}

@Injectable()
export class StockService {
  constructor(
    @Inject(RESERVED_MEALS) private readonly reservedMeals: ReservedMeals,
    private readonly stockSettingsService: StockSettingsService,
  ) {}

  /**
   * Comprueba que la web pueda vender esas viandas y bloquea sus platos hasta que termine la
   * transacción, donde quien llama guarda el pedido (RNF-01). Devuelve el precio de cada plato.
   */
  async takeMeals(
    transaction: Transaction,
    wanted: WantedMeal[],
    now: Date,
  ): Promise<Map<string, string>> {
    const ids = wanted.map((meal) => meal.dailyDishId);
    const offered = await transaction
      .select({
        id: dailyDishes.id,
        date: dailyDishes.date,
        name: dishes.name,
        price: dailyDishes.price,
        stock: dailyDishes.stock,
      })
      .from(dailyDishes)
      .innerJoin(dishes, eq(dishes.id, dailyDishes.dishId))
      .innerJoin(weeklyMenus, eq(weeklyMenus.id, dailyDishes.menuId))
      .leftJoin(closedDays, eq(closedDays.date, dailyDishes.date))
      .where(
        and(
          inArray(dailyDishes.id, ids),
          eq(dishes.isActive, true),
          isNotNull(weeklyMenus.publishedAt),
          isNull(closedDays.date),
        ),
      )
      // Siempre en el mismo orden: dos compras que se cruzan esperan, en vez de trabarse entre sí.
      .orderBy(asc(dailyDishes.id))
      .for("update", { of: dailyDishes });

    // Después de bloquear, no antes: así cuenta los pedidos de quien pasó primero.
    const reserved = await this.reservedMeals.count(transaction, ids, now);
    const settings = await this.stockSettingsService.find(transaction);
    const offeredById = new Map(offered.map((dish) => [dish.id, dish]));
    for (const { dailyDishId, date, quantity } of wanted) {
      const dish = offeredById.get(dailyDishId);
      if (dish?.date !== date) {
        throw new ConflictException(
          `Un plato del ${formatLongDate(date)} ya no se ofrece. Volvé al menú y elegí otro.`,
        );
      }
      const available = getWebAvailability({
        stock: dish.stock,
        reserved: reserved.get(dish.id),
        settings,
      });
      if (quantity > available) {
        throw new ConflictException(
          available === 0
            ? `«${dish.name}» se agotó para el ${formatLongDate(date)}.`
            : `De «${dish.name}» quedan ${available} para el ${formatLongDate(date)}.`,
        );
      }
    }
    return new Map(offered.map((dish) => [dish.id, dish.price]));
  }
}
