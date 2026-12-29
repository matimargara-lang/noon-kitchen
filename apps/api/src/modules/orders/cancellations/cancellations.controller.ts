import { Controller, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { z } from "zod";
import { AllowRoles, CurrentUserId } from "../../../shared/auth/index.js";
import { CancellationsService } from "./cancellations.service.js";

/** Cancelar un pedido propio (RF-30). */
@AllowRoles("customer")
@Controller("orders/:id/cancellation")
export class CancellationsController {
  constructor(private readonly cancellationsService: CancellationsService) {}

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  async cancel(
    @CurrentUserId() userId: string,
    @Param("id", { schema: z.uuid() }) id: string,
  ): Promise<void> {
    await this.cancellationsService.cancel(userId, id, new Date());
  }
}
