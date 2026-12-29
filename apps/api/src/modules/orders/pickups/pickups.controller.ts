import { pickupCodeSchema, type PickupOrder } from "@noon-kitchen/contracts";
import { Controller, Get, HttpCode, Param, Post } from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { PickupsService } from "./pickups.service.js";

const NO_CONTENT = 204;

/** Búsqueda y entrega de pedidos, para el mostrador (RF-40 y RF-41). */
@AllowRoles("counter")
@Controller("pickups/:code")
export class PickupsController {
  constructor(private readonly pickupsService: PickupsService) {}

  @Get()
  async find(@Param("code", { schema: pickupCodeSchema }) code: string): Promise<PickupOrder> {
    return this.pickupsService.find(code, new Date());
  }

  @Post("delivery")
  @HttpCode(NO_CONTENT)
  async deliver(@Param("code", { schema: pickupCodeSchema }) code: string): Promise<void> {
    await this.pickupsService.deliver(code, new Date());
  }
}
