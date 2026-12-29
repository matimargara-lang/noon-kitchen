import type { CustomerOrder, PurchaseDetail } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, inArray, type SQL } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { DishNamesService } from "../../catalog/index.js";
import { PaymentsService } from "../../payments/index.js";
import { isHeld } from "./is-held.js";
import { PurchasePaymentsService } from "./purchase-payments.service.js";
import { orderLines, orders, purchases } from "./purchases.schema.js";

/** Lo que cada cliente ve de sus compras. Siempre filtra por quien pregunta (RNF-03). */
@Injectable()
export class CustomerOrdersService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly dishNamesService: DishNamesService,
    private readonly paymentsService: PaymentsService,
    private readonly purchasePaymentsService: PurchasePaymentsService,
  ) {}

  async findPurchase(userId: string, purchaseId: string, now: Date): Promise<PurchaseDetail> {
    // Le pregunta al proveedor: el cliente suele volver de pagar antes de que llegue otro aviso.
    const { id, status, total, expiresAt } = await this.purchasePaymentsService.findOwn(
      userId,
      purchaseId,
      now,
    );
    return {
      id,
      status,
      total,
      expiresAt: expiresAt.toISOString(),
      ...(await this.paymentsService.summarize(id)),
      orders: await this.findOrders(eq(orders.purchaseId, id)),
    };
  }

  /** Pedidos confirmados y los que esperan el pago, por fecha. Los que vencieron no aparecen (RF-26). */
  async findAll(userId: string, now: Date): Promise<CustomerOrder[]> {
    await this.purchasePaymentsService.settleUnpaidOf(userId, now);
    return this.findOrders(and(eq(purchases.userId, userId), isHeld(now)));
  }

  private async findOrders(condition: SQL | undefined): Promise<CustomerOrder[]> {
    const found = await this.database
      .select({
        id: orders.id,
        purchaseId: orders.purchaseId,
        date: orders.date,
        pickupTime: orders.pickupTime,
        status: orders.status,
        pickupCode: orders.pickupCode,
      })
      .from(orders)
      .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
      .where(condition)
      .orderBy(asc(orders.date), asc(orders.pickupTime));
    const lines = await this.database
      .select()
      .from(orderLines)
      .where(
        inArray(
          orderLines.orderId,
          found.map((order) => order.id),
        ),
      );
    const names = await this.dishNamesService.find(lines.map((line) => line.dailyDishId));
    const linesByOrder = Map.groupBy(lines, (line) => line.orderId);

    return found.map((order) => ({
      ...order,
      meals: (linesByOrder.get(order.id) ?? [])
        .map(({ dailyDishId, quantity }) => ({ name: nameOf(names, dailyDishId), quantity }))
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    }));
  }
}

function nameOf(names: ReadonlyMap<string, string>, dailyDishId: string): string {
  const name = names.get(dailyDishId);
  if (name === undefined) throw new Error("El catálogo no informó el nombre de un plato.");
  return name;
}
