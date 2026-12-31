import type { IncomingHttpHeaders } from "node:http";
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UnauthorizedException,
} from "@nestjs/common";
import { Public } from "../../../shared/auth/index.js";
import { InvalidNoticeError, PaymentsService } from "../../payments/index.js";
import { PurchasePaymentsService } from "./purchase-payments.service.js";

/**
 * Avisos del proveedor de pagos (webhook). Es pública porque llama él, sin una sesión: lo que vale
 * es su firma. El aviso no trae el resultado, solo hace que se lo preguntemos (D-41): por eso puede
 * llegar tarde, repetido o no llegar.
 */
@Public()
@Controller("payment-notices")
export class PaymentNoticesController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly purchasePaymentsService: PurchasePaymentsService,
  ) {}

  /** Si algo falla responde con un error, y el proveedor vuelve a avisar más tarde. */
  @Post()
  @HttpCode(HttpStatus.OK)
  async receive(
    @Headers() headers: IncomingHttpHeaders,
    @Query() query: Record<string, unknown>,
    @Body() body: unknown,
  ): Promise<void> {
    const purchaseId = await this.findPurchase({ headers, query, body });
    if (purchaseId !== null) await this.purchasePaymentsService.settle(purchaseId, new Date());
  }

  private async findPurchase(
    notice: Parameters<PaymentsService["findNoticedPurchase"]>[0],
  ): Promise<string | null> {
    try {
      return await this.paymentsService.findNoticedPurchase(notice);
    } catch (error: unknown) {
      if (error instanceof InvalidNoticeError) throw new UnauthorizedException(error.message);
      throw error;
    }
  }
}
