import {
  readinessSchema,
  serviceDateSchema,
  type KitchenDay,
  type Readiness,
} from "@noon-kitchen/contracts";
import { Body, Controller, Get, HttpCode, Param, Put } from "@nestjs/common";
import { z } from "zod";
import { AllowRoles } from "../../../shared/auth/index.js";
import { KitchenService } from "./kitchen.service.js";

const NO_CONTENT = 204;

/** Producción del día y pedidos listos (RF-50 a RF-52). */
@AllowRoles("kitchen")
@Controller("kitchen")
export class KitchenController {
  constructor(private readonly kitchenService: KitchenService) {}

  @Get("days/:date")
  async findDay(@Param("date", { schema: serviceDateSchema }) date: string): Promise<KitchenDay> {
    return this.kitchenService.findDay(date, new Date());
  }

  @Put("orders/:id/readiness")
  @HttpCode(NO_CONTENT)
  async setReady(
    @Param("id", { schema: z.uuid() }) id: string,
    @Body({ schema: readinessSchema }) { isReady }: Readiness,
  ): Promise<void> {
    await this.kitchenService.setReady(id, isReady);
  }
}
