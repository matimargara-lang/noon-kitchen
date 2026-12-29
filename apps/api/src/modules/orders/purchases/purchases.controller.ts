import {
  purchaseInputSchema,
  type PendingPurchase,
  type PurchaseInput,
} from "@noon-kitchen/contracts";
import { Body, Controller, Post } from "@nestjs/common";
import { AllowRoles, CurrentUserId } from "../../../shared/auth/index.js";
import { PurchasesService } from "./purchases.service.js";

/** Compras de quien inició sesión (RF-20). */
@AllowRoles("customer")
@Controller("purchases")
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Post()
  async create(
    @CurrentUserId() userId: string,
    @Body({ schema: purchaseInputSchema }) input: PurchaseInput,
  ): Promise<PendingPurchase> {
    return this.purchasesService.create(userId, input, new Date());
  }
}
