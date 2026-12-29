import type { MissingMeal, OrderMeal, OrderStatus } from "@noon-kitchen/contracts";
import { Injectable } from "@nestjs/common";
import { and, eq, inArray } from "drizzle-orm";
import type { DatabaseReader } from "../../../shared/database/index.js";
import { DailyDishesService, type ReservedDish } from "../../catalog/index.js";
import { orderLines } from "./purchases.schema.js";

/** Qué lleva un pedido. */
export interface OrderContents {
  /** Lo que se prepara y se entrega, por nombre. */
  meals: OrderMeal[];
  /** Lo que el local no puede preparar y espera que el cliente elija (RF-35). */
  missingMeals: MissingMeal[];
}

type OrderLine = typeof orderLines.$inferSelect;

/** Qué lleva cada pedido, con los nombres que conoce el catálogo. */
@Injectable()
export class OrderMealsService {
  constructor(private readonly dailyDishesService: DailyDishesService) {}

  async find(
    source: DatabaseReader,
    orders: { id: string; status: OrderStatus }[],
  ): Promise<Map<string, OrderContents>> {
    const orderIds = orders.map((order) => order.id);
    const lines = await source
      .select()
      .from(orderLines)
      .where(and(inArray(orderLines.orderId, orderIds), eq(orderLines.status, "active")));
    const dishes = await this.dailyDishesService.find(
      lines.map((line) => line.dailyDishId),
      source,
    );
    const linesByOrder = Map.groupBy(lines, (line) => line.orderId);

    return new Map(
      orders.map(({ id, status }) => [
        id,
        // Uno listo ya tiene su comida hecha: aunque el plato se haya terminado, no le falta.
        splitLines(linesByOrder.get(id) ?? [], { dishes, canMiss: status === "confirmed" }),
      ]),
    );
  }
}

/** Lo que lleva un pedido de los que se pidieron con `find`. */
export function mealsOf(contents: ReadonlyMap<string, OrderContents>, orderId: string) {
  const found = contents.get(orderId);
  if (!found) throw new Error("Falta leer qué lleva un pedido.");
  return found;
}

function splitLines(
  lines: OrderLine[],
  { dishes, canMiss }: { dishes: ReadonlyMap<string, ReservedDish>; canMiss: boolean },
): OrderContents {
  // Se suman: un plato puede estar dos veces si reemplazó a otro que el pedido ya no lleva.
  const quantities = new Map<string, number>();
  const missingMeals: MissingMeal[] = [];
  for (const { id, dailyDishId, quantity, unitPrice } of lines) {
    const { name, isAvailable } = dishOf(dishes, dailyDishId);
    if (canMiss && !isAvailable) missingMeals.push({ id, name, quantity, price: unitPrice });
    else quantities.set(name, (quantities.get(name) ?? 0) + quantity);
  }
  return {
    meals: [...quantities]
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => a.name.localeCompare(b.name, "es")),
    missingMeals: missingMeals.sort((a, b) => a.name.localeCompare(b.name, "es")),
  };
}

function dishOf(dishes: ReadonlyMap<string, ReservedDish>, dailyDishId: string): ReservedDish {
  const dish = dishes.get(dailyDishId);
  if (!dish) throw new Error("El catálogo no informó un plato reservado.");
  return dish;
}
