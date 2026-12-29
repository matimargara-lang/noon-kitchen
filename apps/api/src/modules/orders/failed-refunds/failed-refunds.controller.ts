import type { FailedRefund } from "@noon-kitchen/contracts";
import { Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { z } from "zod";
import { AllowRoles } from "../../../shared/auth/index.js";
import { FailedRefundsService } from "./failed-refunds.service.js";

/** Reembolsos que el proveedor rechazó (RF-38). */
@AllowRoles("admin")
@Controller("failed-refunds")
export class FailedRefundsController {
  constructor(private readonly failedRefundsService: FailedRefundsService) {}

  @Get()
  async findAll(): Promise<FailedRefund[]> {
    return this.failedRefundsService.findAll();
  }

  @Post(":id/retry")
  @HttpCode(HttpStatus.NO_CONTENT)
  async retry(@Param("id", { schema: z.uuid() }) id: string): Promise<void> {
    await this.failedRefundsService.retry(id);
  }
}
