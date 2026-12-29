import { serviceDateSchema, type PickupSlot } from "@noon-kitchen/contracts";
import { Controller, Get, Param } from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { PickupSlotsService } from "./pickup-slots.service.js";

/** Turnos de un día, para elegir uno al comprar (RF-21). */
@AllowRoles("customer")
@Controller("pickup-slots")
export class PickupSlotsController {
  constructor(private readonly pickupSlotsService: PickupSlotsService) {}

  @Get(":date")
  async find(@Param("date", { schema: serviceDateSchema }) date: string): Promise<PickupSlot[]> {
    return this.pickupSlotsService.find(date, new Date());
  }
}
