import type { OrderInput } from "@noon-kitchen/contracts";
import { Injectable } from "@nestjs/common";
import { GuestAccounts } from "../../identity/index.js";
import { PurchasePaymentsService, PurchasesService } from "../../orders/index.js";
import { PurchasePayer } from "../purchase-payer.js";
import type { SampleDay } from "./sample-menus.service.js";
import type { SampleOrder, SamplePurchase } from "./sample-purchases.js";

const MS_PER_HOUR = 3_600_000;

/** Hace las compras de ejemplo, cada una con su propio cliente ficticio. */
@Injectable()
export class SamplePurchasesService {
  constructor(
    private readonly guestAccounts: GuestAccounts,
    private readonly purchasePayer: PurchasePayer,
    private readonly purchasePaymentsService: PurchasePaymentsService,
    private readonly purchasesService: PurchasesService,
  ) {}

  /** Cada pedido dice con un número cuál de esos `days` le toca. */
  async create(samples: SamplePurchase[], days: SampleDay[], now: Date): Promise<void> {
    for (const { customer, result, orders } of samples) {
      const userId = await this.guestAccounts.create({ name: customer, role: "customer" });
      // La vencida se hizo hace una hora: su plazo para pagar ya pasó.
      const createdAt = result === "expired" ? new Date(now.getTime() - MS_PER_HOUR) : now;
      const input = { orders: orders.map((order) => toOrderInput(order, days)) };
      const { id: purchaseId } = await this.purchasesService.create(userId, input, createdAt);

      if (result === "paid") await this.purchasePayer.pay({ userId, purchaseId }, now);
      if (result === "expired") await this.purchasePaymentsService.settle(purchaseId, now);
    }
  }
}

function toOrderInput({ day, pickupTime, quantities }: SampleOrder, days: SampleDay[]): OrderInput {
  const sampleDay = days[day];
  if (!sampleDay) throw new Error("Faltan días para los pedidos de ejemplo.");
  const meals = sampleDay.dailyDishIds
    .map((dailyDishId, index) => ({ dailyDishId, quantity: quantities[index] ?? 0 }))
    .filter(({ quantity }) => quantity > 0);
  return { date: sampleDay.date, pickupTime, meals };
}
