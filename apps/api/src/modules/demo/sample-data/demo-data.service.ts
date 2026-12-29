import type { PickupSettings, StockSettings } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { StockSettingsService } from "../../catalog/index.js";
import { PickupSettingsService } from "../../orders/index.js";
import { clearTables } from "./clear-tables.js";
import { SampleMenusService } from "./sample-menus.service.js";
import { SamplePurchasesService } from "./sample-purchases.service.js";

const PICKUP_SETTINGS: PickupSettings = {
  opensAt: "11:30",
  closesAt: "15:00",
  slotMinutes: 15,
  slotCapacity: 4,
};
const STOCK_SETTINGS: StockSettings = { counterPercent: 30 };

/** Renovación de la demo (RF-81). */
@Injectable()
export class DemoDataService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly pickupSettingsService: PickupSettingsService,
    private readonly stockSettingsService: StockSettingsService,
    private readonly sampleMenusService: SampleMenusService,
    private readonly samplePurchasesService: SamplePurchasesService,
  ) {}

  /**
   * Borra todo lo cargado, cuentas incluidas, y deja la demo como nueva. Los datos entran por los
   * mismos servicios que usa la web, así que cumplen las mismas reglas. Si se corta a la mitad,
   * alcanza con repetirla.
   */
  async reset(now: Date): Promise<void> {
    await clearTables(this.database);
    await this.pickupSettingsService.save(PICKUP_SETTINGS);
    await this.stockSettingsService.save(STOCK_SETTINGS);
    const openDays = await this.sampleMenusService.create(now);
    await this.samplePurchasesService.create(openDays, now);
  }
}
