import type { ShopHours } from "@noon-kitchen/contracts";
import { Controller, Get } from "@nestjs/common";
import { Public } from "../../../shared/auth/index.js";
import { PickupSettingsService } from "./pickup-settings.service.js";

/** Horario de retiro, para cualquiera que entre a la web (RF-15). */
@Public()
@Controller("shop-hours")
export class ShopHoursController {
  constructor(private readonly pickupSettingsService: PickupSettingsService) {}

  @Get()
  async find(): Promise<ShopHours> {
    return this.pickupSettingsService.findHours();
  }
}
