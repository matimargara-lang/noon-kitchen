import { stockSettingsSchema, type StockSettings } from "@noon-kitchen/contracts";
import { Body, Controller, Get, HttpCode, Put } from "@nestjs/common";
import { AllowRoles } from "../../../shared/auth/index.js";
import { StockSettingsService } from "./stock-settings.service.js";

const NO_CONTENT = 204;

/** Porcentaje reservado para el mostrador, para el administrador (RF-13). */
@AllowRoles("admin")
@Controller("stock-settings")
export class StockSettingsController {
  constructor(private readonly stockSettingsService: StockSettingsService) {}

  @Get()
  async find(): Promise<StockSettings> {
    return this.stockSettingsService.find();
  }

  @Put()
  @HttpCode(NO_CONTENT)
  async save(@Body({ schema: stockSettingsSchema }) settings: StockSettings): Promise<void> {
    await this.stockSettingsService.save(settings);
  }
}
