import { Injectable } from "@nestjs/common";
import { PurchasePaymentsService } from "../orders/index.js";
import { SimulatedChargesService } from "../payments/index.js";

interface UnpaidPurchase {
  userId: string;
  purchaseId: string;
}

/** Paga una compra por el mismo camino que un cliente que toca «Aprobar el pago». */
@Injectable()
export class PurchasePayer {
  constructor(
    private readonly purchasePaymentsService: PurchasePaymentsService,
    private readonly simulatedChargesService: SimulatedChargesService,
  ) {}

  async pay({ userId, purchaseId }: UnpaidPurchase, now: Date): Promise<void> {
    const { url } = await this.purchasePaymentsService.start(userId, purchaseId, now);
    await this.simulatedChargesService.approve(url, now);
    await this.purchasePaymentsService.settle(purchaseId, now);
  }
}
