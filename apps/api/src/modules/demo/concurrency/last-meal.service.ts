import { addDays, getShopDate, getSlotTimes, type PurchaseInput } from "@noon-kitchen/contracts";
import { ConflictException, Injectable } from "@nestjs/common";
import { DishesService, MenusService, StockSettingsService } from "../../catalog/index.js";
import { PickupSettingsService } from "../../orders/index.js";
import { getStockForOneSale } from "./one-sale-stock.js";

/**
 * La prueba ocurre en 1900: el menú muestra de hoy en adelante, así que nadie ve ese plato ni puede
 * comprarlo. La hora es siempre la misma, para que una prueba no dé por vencidas las compras de otra.
 */
export const TEST_NOW = new Date("1899-12-31T15:00:00Z");
const FIRST_MONDAY = "1900-01-01";
const DAYS_IN_WEEK = 7;
const DISH_PRICE = "8000";

/** Un plato con una sola vianda para vender, y la compra que se la lleva. */
interface LastMeal {
  dishName: string;
  purchase: PurchaseInput;
}

/** Prepara el plato que se disputan las compras de una prueba. */
@Injectable()
export class LastMealService {
  constructor(
    private readonly dishesService: DishesService,
    private readonly menusService: MenusService,
    private readonly pickupSettingsService: PickupSettingsService,
    private readonly stockSettingsService: StockSettingsService,
  ) {}

  /** `runNumber` elige la semana: cada prueba tiene la suya. */
  async publish(runNumber: number): Promise<LastMeal> {
    const dish = (await this.dishesService.list()).find((it) => it.isActive && it.photoId !== null);
    if (!dish) throw new ConflictException("No hay ningún plato activo para hacer la prueba.");
    const stock = getStockForOneSale(await this.stockSettingsService.find());
    if (stock === null) {
      throw new ConflictException(
        "Todas las viandas están guardadas para el mostrador. Bajá ese porcentaje en «Local» y repetí la prueba.",
      );
    }

    const date = addDays(FIRST_MONDAY, runNumber * DAYS_IN_WEEK);
    const today = getShopDate(TEST_NOW);
    await this.menusService.save(
      date,
      { items: [{ date, dishId: dish.id, price: DISH_PRICE, stock }] },
      today,
    );
    await this.menusService.publish(date, today);

    const { items } = await this.menusService.find(date);
    const [pickupTime] = getSlotTimes(await this.pickupSettingsService.find());
    const [item] = items;
    if (!item || pickupTime === undefined)
      throw new Error("La prueba quedó sin plato o sin turno.");
    const meals = [{ dailyDishId: item.id, quantity: 1 }];
    return { dishName: dish.name, purchase: { orders: [{ date, pickupTime, meals }] } };
  }
}
