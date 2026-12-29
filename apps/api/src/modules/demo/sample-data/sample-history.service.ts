import { randomUUID } from "node:crypto";
import type { PaymentMethod } from "@noon-kitchen/contracts";
import { Injectable } from "@nestjs/common";
import { GuestAccounts } from "../../identity/index.js";
import { CounterSalesService, KitchenService, PickupsService } from "../../orders/index.js";
import type { SampleDay } from "./sample-menus.service.js";
import { PAST_PURCHASES } from "./sample-purchases.js";
import { SamplePurchasesService } from "./sample-purchases.service.js";

const DELIVERED_ORDERS = 2;

/** Una venta por cada medio de pago. `dish` es el lugar del plato en el menú de ese día. */
const COUNTER_SALES: { time: string; paymentMethod: PaymentMethod; dish: number }[] = [
  { time: "12:20", paymentMethod: "cash", dish: 0 },
  { time: "12:50", paymentMethod: "card", dish: 1 },
  { time: "13:40", paymentMethod: "transfer", dish: 2 },
];

/**
 * El último día de atención, ya terminado: pedidos entregados, uno que nadie retiró y ventas de
 * mostrador. Los servicios reciben la hora, así que se les pasa la de ese día.
 */
@Injectable()
export class SampleHistoryService {
  constructor(
    private readonly counterSalesService: CounterSalesService,
    private readonly guestAccounts: GuestAccounts,
    private readonly kitchenService: KitchenService,
    private readonly pickupsService: PickupsService,
    private readonly samplePurchasesService: SamplePurchasesService,
  ) {}

  async create(day: SampleDay, now: Date): Promise<void> {
    const morning = atShopTime(day.date, "09:00");
    await this.samplePurchasesService.create(PAST_PURCHASES, [day], morning);

    const { orders } = await this.kitchenService.findDay(day.date, morning);
    for (const { id, code, pickupTime } of orders.slice(0, DELIVERED_ORDERS)) {
      await this.kitchenService.setReady(id, true);
      await this.pickupsService.deliver(code, atShopTime(day.date, pickupTime));
    }
    await this.sellAtCounter(day);
    await this.pickupsService.markNotPickedUp(now);
  }

  private async sellAtCounter({ date, dailyDishIds }: SampleDay): Promise<void> {
    const sellerId = await this.guestAccounts.create({ name: "Mostrador", role: "counter" });
    for (const { time, paymentMethod, dish } of COUNTER_SALES) {
      const dailyDishId = dailyDishIds[dish];
      if (dailyDishId === undefined) throw new Error("Falta un plato para las ventas de ejemplo.");
      const sale = { id: randomUUID(), paymentMethod, meals: [{ dailyDishId, quantity: 1 }] };
      await this.counterSalesService.register(sellerId, sale, atShopTime(date, time));
    }
  }
}

/** Esa hora en el local. Argentina no cambia la hora en verano: siempre son 3 menos. */
function atShopTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00-03:00`);
}
