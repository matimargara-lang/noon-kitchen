import {
  purchaseInputSchema,
  type Checkout,
  type CustomerOrder,
  type PendingPurchase,
  type PurchaseDetail,
  type PurchaseInput,
} from "@noon-kitchen/contracts";
import { Body, Controller, Get, Param, Post } from "@nestjs/common";
import { z } from "zod";
import { AllowRoles, CurrentUserId } from "../../../shared/auth/index.js";
import { CustomerOrdersService } from "./customer-orders.service.js";
import { PurchasePaymentsService } from "./purchase-payments.service.js";
import { PurchasesService } from "./purchases.service.js";

/** Compras de quien inició sesión (RF-20 y RF-23 a RF-26). */
@AllowRoles("customer")
@Controller()
export class PurchasesController {
  constructor(
    private readonly purchasesService: PurchasesService,
    private readonly purchasePaymentsService: PurchasePaymentsService,
    private readonly customerOrdersService: CustomerOrdersService,
  ) {}

  @Post("purchases")
  async create(
    @CurrentUserId() userId: string,
    @Body({ schema: purchaseInputSchema }) input: PurchaseInput,
  ): Promise<PendingPurchase> {
    return this.purchasesService.create(userId, input, new Date());
  }

  @Get("purchases/:id")
  async find(
    @CurrentUserId() userId: string,
    @Param("id", { schema: z.uuid() }) id: string,
  ): Promise<PurchaseDetail> {
    return this.customerOrdersService.findPurchase(userId, id, new Date());
  }

  /** Abre el pago y dice a dónde ir para hacerlo. */
  @Post("purchases/:id/payment")
  async startPayment(
    @CurrentUserId() userId: string,
    @Param("id", { schema: z.uuid() }) id: string,
  ): Promise<Checkout> {
    return this.purchasePaymentsService.start(userId, id, new Date());
  }

  @Get("orders")
  async findOrders(@CurrentUserId() userId: string): Promise<CustomerOrder[]> {
    return this.customerOrdersService.findAll(userId, new Date());
  }
}
