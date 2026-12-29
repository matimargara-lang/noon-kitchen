import type { OrderMeal } from "@noon-kitchen/contracts";
import { Injectable } from "@nestjs/common";
import { inArray } from "drizzle-orm";
import type { DatabaseReader } from "../../../shared/database/index.js";
import { DishNamesService } from "../../catalog/index.js";
import { orderLines } from "./purchases.schema.js";

/** Qué lleva cada pedido, con los nombres que conoce el catálogo. */
@Injectable()
export class OrderMealsService {
  constructor(private readonly dishNamesService: DishNamesService) {}

  /** Las viandas de cada pedido, por nombre. */
  async find(source: DatabaseReader, orderIds: string[]): Promise<Map<string, OrderMeal[]>> {
    const lines = await source
      .select()
      .from(orderLines)
      .where(inArray(orderLines.orderId, orderIds));
    const names = await this.dishNamesService.find(lines.map((line) => line.dailyDishId));
    const linesByOrder = Map.groupBy(lines, (line) => line.orderId);

    return new Map(
      orderIds.map((orderId) => [
        orderId,
        (linesByOrder.get(orderId) ?? [])
          .map(({ dailyDishId, quantity }) => ({ name: nameOf(names, dailyDishId), quantity }))
          .sort((a, b) => a.name.localeCompare(b.name, "es")),
      ]),
    );
  }
}

function nameOf(names: ReadonlyMap<string, string>, dailyDishId: string): string {
  const name = names.get(dailyDishId);
  if (name === undefined) throw new Error("El catálogo no informó el nombre de un plato.");
  return name;
}
