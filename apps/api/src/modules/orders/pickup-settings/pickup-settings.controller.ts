import { pickupSettingsSchema, type PickupSettings } from "@noon-kitchen/contracts";
import { Body, Controller, Get, HttpCode, Put } from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { PickupSettingsService } from "./pickup-settings.service.js";

const NO_CONTENT = 204;

/** Horario de retiro y turnos, para el administrador (RF-15). */
@AllowRoles("admin")
@Controller("pickup-settings")
export class PickupSettingsController {
  constructor(private readonly pickupSettingsService: PickupSettingsService) {}

  @Get()
  async find(): Promise<PickupSettings> {
    return this.pickupSettingsService.find();
  }

  @Put()
  @HttpCode(NO_CONTENT)
  async save(@Body({ schema: pickupSettingsSchema }) settings: PickupSettings): Promise<void> {
    await this.pickupSettingsService.save(settings);
  }
}
