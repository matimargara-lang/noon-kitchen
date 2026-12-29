import { Injectable } from "@nestjs/common";
import { GuestAccounts } from "../../identity/index.js";
import {
  CancellationsService,
  CustomerOrdersService,
  PurchasePaymentsService,
  PurchasesService,
} from "../../orders/index.js";
import { SimulatedChargesService } from "../../payments/index.js";
import type { SampleDay } from "./sample-menus.service.js";
import { SAMPLE_REFUNDS, type SampleRefund } from "./sample-refunds.js";
import { toOrderInput } from "./to-order-input.js";

const MS_PER_HOUR = 3_600_000;

/**
 * Reembolsos que fallaron, para que el administrador tenga qué reintentar (RF-38). El proveedor
 * simulado los rechaza una vez y acepta el reintento.
 */
@Injectable()
export class SampleRefundsService {
  constructor(
    private readonly cancellationsService: CancellationsService,
    private readonly customerOrdersService: CustomerOrdersService,
    private readonly guestAccounts: GuestAccounts,
    private readonly purchasePaymentsService: PurchasePaymentsService,
    private readonly purchasesService: PurchasesService,
    private readonly simulatedChargesService: SimulatedChargesService,
  ) {}

  async create(days: SampleDay[], now: Date): Promise<void> {
    for (const sample of SAMPLE_REFUNDS) await this.createOne(sample, days, now);
  }

  private async createOne(
    { customer, cause, order }: SampleRefund,
    days: SampleDay[],
    now: Date,
  ): Promise<void> {
    const userId = await this.guestAccounts.create({ name: customer, role: "customer" });
    // El que paga tarde compró hace una hora: su plazo ya pasó, y se le devuelve todo.
    const boughtAt = cause === "late_payment" ? new Date(now.getTime() - MS_PER_HOUR) : now;
    const input = { orders: [toOrderInput(order, days)] };
    const { id: purchaseId } = await this.purchasesService.create(userId, input, boughtAt);

    const { url } = await this.purchasePaymentsService.start(userId, purchaseId, boughtAt);
    await this.simulatedChargesService.approve(url, now);
    await this.simulatedChargesService.rejectNextRefund(url);
    await this.purchasePaymentsService.settle(purchaseId, now);

    if (cause === "cancellation") {
      const { orders } = await this.customerOrdersService.findPurchase(userId, purchaseId, now);
      for (const { id } of orders)
        await this.cancellationsService.cancel({ userId, orderId: id }, now);
    }
  }
}
