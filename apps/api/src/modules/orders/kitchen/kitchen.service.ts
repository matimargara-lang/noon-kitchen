import {
  kitchenOrderSchema,
  type DishToPrepare,
  type KitchenDay,
  type KitchenOrder,
} from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, inArray } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { StockService, type DayDish } from "../../catalog/index.js";
import { mealsOf, OrderMealsService } from "../purchases/order-meals.service.js";
import { orders } from "../purchases/purchases.schema.js";

/** Lo que la cocina prepara cada día. */
@Injectable()
export class KitchenService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly stockService: StockService,
    private readonly orderMealsService: OrderMealsService,
  ) {}

  /** Los pedidos pagados de un día, por turno, y cuánto preparar de cada plato (RF-50 y RF-51). */
  async findDay(date: string, now: Date): Promise<KitchenDay> {
    const paidOrders = await this.findPaidOrders(date);
    const offered = await this.stockService.findDay(date, now);
    return { date, dishes: countDishes(paidOrders, offered), orders: paidOrders };
  }

  /** Marca un pedido como listo, o lo vuelve atrás (RF-52). Uno que ya se entregó no cambia. */
  async setReady(orderId: string, isReady: boolean): Promise<void> {
    if (isReady) await this.checkIsComplete(orderId);
    const [changed] = await this.database
      .update(orders)
      .set({ status: isReady ? "ready" : "confirmed" })
      // La condición va en la misma orden: si justo lo están entregando, espera y no lo pisa.
      .where(and(eq(orders.id, orderId), inArray(orders.status, ["confirmed", "ready"])))
      .returning({ id: orders.id });
    if (!changed) {
      throw new ConflictException("Ese pedido ya no se puede cambiar: se entregó o se canceló.");
    }
  }

  /** A un pedido listo no le falta nada: antes, el cliente tiene que elegir qué hacer con ese plato. */
  private async checkIsComplete(orderId: string): Promise<void> {
    const found = await this.database
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(eq(orders.id, orderId));
    const contents = await this.orderMealsService.find(this.database, found);
    if ([...contents.values()].some(({ missingMeals }) => missingMeals.length > 0)) {
      throw new ConflictException("Falta que el cliente elija qué hacer con un plato.");
    }
  }

  private async findPaidOrders(date: string): Promise<KitchenOrder[]> {
    const found = await this.database
      .select({
        id: orders.id,
        code: orders.pickupCode,
        pickupTime: orders.pickupTime,
        status: orders.status,
      })
      .from(orders)
      .where(
        and(eq(orders.date, date), inArray(orders.status, kitchenOrderSchema.shape.status.options)),
      )
      .orderBy(asc(orders.pickupTime), asc(orders.pickupCode));
    const contents = await this.orderMealsService.find(this.database, found);
    return found.map((order) =>
      kitchenOrderSchema.parse({ ...order, ...mealsOf(contents, order.id) }),
    );
  }
}

/** Suma los pedidos y lo del mostrador. Un plato con pedidos aparece aunque ya no se ofrezca (RN-35). */
function countDishes(paidOrders: KitchenOrder[], offered: DayDish[]): DishToPrepare[] {
  const reservedByName = new Map<string, number>();
  for (const { name, quantity } of paidOrders.flatMap((order) => order.meals)) {
    reservedByName.set(name, (reservedByName.get(name) ?? 0) + quantity);
  }
  const forCounterByName = new Map(offered.map((dish) => [dish.name, dish.forCounter]));
  const names = [...new Set([...forCounterByName.keys(), ...reservedByName.keys()])];
  return names
    .toSorted((a, b) => a.localeCompare(b, "es"))
    .map((name) => ({
      name,
      reserved: reservedByName.get(name) ?? 0,
      forCounter: forCounterByName.get(name) ?? 0,
    }));
}
