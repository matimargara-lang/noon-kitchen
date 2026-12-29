import { Controller, HttpCode, Post } from "@nestjs/common";
import { SchedulerOnly } from "../../../shared/auth/index.js";
import { PurchasePaymentsService } from "./purchase-payments.service.js";

const NO_CONTENT = 204;

/** La tarea que en localhost dispara `start-tasks.ts` (D-16). */
@SchedulerOnly()
@Controller("tasks/settle-purchases")
export class SettlePurchasesController {
  constructor(private readonly purchasePaymentsService: PurchasePaymentsService) {}

  @Post()
  @HttpCode(NO_CONTENT)
  async run(): Promise<void> {
    await this.purchasePaymentsService.settlePending(new Date());
  }
}
