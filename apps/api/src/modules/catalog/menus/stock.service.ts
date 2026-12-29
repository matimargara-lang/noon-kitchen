import { formatLongDate, type StockSettings } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, inArray, isNotNull, isNull, type SQL } from "drizzle-orm";
import {
  DATABASE,
  type Database,
  type DatabaseReader,
  type Transaction,
} from "../../../shared/database/index.js";
import { closedDays } from "../closed-days/closed-days.schema.js";
import { dishes } from "../dishes/dishes.schema.js";
import { StockSettingsService } from "../stock-settings/stock-settings.service.js";
import {
  getCounterAvailability,
  getMealsForCounter,
  getWebAvailability,
  type DishStock,
} from "./availability.js";
import { dailyDishes, weeklyMenus } from "./menus.schema.js";
import { TAKEN_MEALS, type TakenCount, type TakenMeals } from "./taken-meals.js";

/** Quién vende. Comparten el stock, pero no pueden vender lo mismo (RN-05 y RN-18). */
type Seller = "web" | "counter";

interface WantedMeals {
  seller: Seller;
  meals: { dailyDishId: string; date: string; quantity: number }[];
}

/** Un plato de un día, visto desde el mostrador. */
export interface DayDish {
  dailyDishId: string;
  name: string;
  price: string;
  /** Viandas que el mostrador puede vender todavía. */
  available: number;
  /** Viandas que hay que preparar para el mostrador, contando las vendidas. */
  forCounter: number;
}

const NOTHING_TAKEN: TakenCount = { reserved: 0, sold: 0 };

@Injectable()
export class StockService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(TAKEN_MEALS) private readonly takenMeals: TakenMeals,
    private readonly stockSettingsService: StockSettingsService,
  ) {}

  /** Los platos que se ofrecen un día, por nombre. Ninguno si el local no abre o falta el menú. */
  async findDay(date: string, now: Date): Promise<DayDish[]> {
    const offered = await selectOffered(this.database, eq(dailyDishes.date, date)).orderBy(
      asc(dishes.name),
    );
    const ids = offered.map((dish) => dish.id);
    const taken = await this.takenMeals.count(this.database, ids, now);
    const settings = await this.stockSettingsService.find();
    return offered.map(({ id, name, price, stock }) => {
      const dishStock = { stock, ...(taken.get(id) ?? NOTHING_TAKEN) };
      return {
        dailyDishId: id,
        name,
        price,
        available: getCounterAvailability(dishStock),
        forCounter: getMealsForCounter(dishStock, settings),
      };
    });
  }

  /**
   * Comprueba que se puedan vender esas viandas y bloquea sus platos hasta que termine la
   * transacción, donde quien llama guarda el pedido o la venta (RNF-01). La web y el mostrador
   * pasan por acá: por eso no pueden vender la misma. Devuelve el precio de cada plato.
   */
  async takeMeals(
    transaction: Transaction,
    { seller, meals }: WantedMeals,
    now: Date,
  ): Promise<Map<string, string>> {
    const ids = meals.map((meal) => meal.dailyDishId);
    const offered = await selectOffered(transaction, inArray(dailyDishes.id, ids))
      // Siempre en el mismo orden: dos compras que se cruzan esperan, en vez de trabarse entre sí.
      .orderBy(asc(dailyDishes.id))
      .for("update", { of: dailyDishes });

    // Después de bloquear, no antes: así cuenta los pedidos de quien pasó primero.
    const taken = await this.takenMeals.count(transaction, ids, now);
    const settings = await this.stockSettingsService.find(transaction);
    const offeredById = new Map(offered.map((dish) => [dish.id, dish]));
    for (const { dailyDishId, date, quantity } of meals) {
      const dish = offeredById.get(dailyDishId);
      if (dish?.date !== date) {
        throw new ConflictException(
          `Un plato del ${formatLongDate(date)} ya no se ofrece. Elegí otro.`,
        );
      }
      const dishStock = { stock: dish.stock, ...(taken.get(dish.id) ?? NOTHING_TAKEN) };
      checkAvailable({ seller, dish, dishStock, quantity, settings });
    }
    return new Map(offered.map((dish) => [dish.id, dish.price]));
  }
}

/** Platos de menús publicados que se siguen ofreciendo, en días en que el local abre. */
function selectOffered(source: DatabaseReader, condition: SQL) {
  return source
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
        condition,
        eq(dishes.isActive, true),
        eq(dailyDishes.isAvailable, true),
        isNotNull(weeklyMenus.publishedAt),
        isNull(closedDays.date),
      ),
    );
}

interface WantedDish {
  seller: Seller;
  dish: { name: string; date: string };
  dishStock: DishStock;
  quantity: number;
  settings: StockSettings;
}

/** Cada uno tiene su límite: la web no llega a lo guardado, y el mostrador no llega a lo reservado. */
function checkAvailable({ seller, dish, dishStock, quantity, settings }: WantedDish): void {
  if (seller === "counter") {
    if (quantity <= getCounterAvailability(dishStock)) return;
    throw new ConflictException(describeCounterShortage(dish.name, dishStock));
  }
  const available = getWebAvailability(dishStock, settings);
  if (quantity <= available) return;
  throw new ConflictException(describeWebShortage(dish, available));
}

function describeWebShortage({ name, date }: { name: string; date: string }, available: number) {
  return available === 0
    ? `«${name}» se agotó para el ${formatLongDate(date)}.`
    : `De «${name}» quedan ${available} para el ${formatLongDate(date)}.`;
}

/** Al mostrador sí se le dice que están reservadas: la comida está a la vista (RF-44). */
function describeCounterShortage(name: string, dishStock: DishStock): string {
  const available = getCounterAvailability(dishStock);
  if (dishStock.reserved === 0) {
    return available === 0 ? `«${name}» se agotó.` : `De «${name}» quedan ${available}.`;
  }
  return `De «${name}» se pueden vender ${available}: las demás están reservadas.`;
}
