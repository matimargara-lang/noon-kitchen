import { pickupTimeInputSchema, type PickupTimeInput } from "@noon-kitchen/contracts";
import { Body, Controller, HttpCode, HttpStatus, Param, Post, Put } from "@nestjs/common";
import { z } from "zod";
import { AllowRoles, CurrentUserId } from "../../../shared/auth/index.js";
import { CancellationsService } from "./cancellations.service.js";
import { PickupTimeService } from "./pickup-time.service.js";

/** Lo que un cliente puede cambiar de un pedido propio (RF-30 y RF-33). */
@AllowRoles("customer")
@Controller("orders/:id")
export class OrderChangesController {
  constructor(
    private readonly cancellationsService: CancellationsService,
    private readonly pickupTimeService: PickupTimeService,
  ) {}

  @Post("cancellation")
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancel(
    @CurrentUserId() userId: string,
    @Param("id", { schema: z.uuid() }) orderId: string,
  ): Promise<void> {
    await this.cancellationsService.cancel({ userId, orderId }, new Date());
  }

  @Put("pickup-time")
  @HttpCode(HttpStatus.NO_CONTENT)
  async changePickupTime(
    @CurrentUserId() userId: string,
    @Param("id", { schema: z.uuid() }) orderId: string,
    @Body({ schema: pickupTimeInputSchema }) { pickupTime }: PickupTimeInput,
  ): Promise<void> {
    await this.pickupTimeService.change({ userId, orderId }, pickupTime, new Date());
  }
}
