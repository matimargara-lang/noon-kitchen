import type { PickupSettings, StockSettings } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { sql } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { StockSettingsService } from "../../catalog/index.js";
import { KitchenService, PickupSettingsService } from "../../orders/index.js";
import { clearTables } from "./clear-tables.js";
import { SampleHistoryService } from "./sample-history.service.js";
import { SampleMenusService, type SampleDay } from "./sample-menus.service.js";
import { SAMPLE_PURCHASES } from "./sample-purchases.js";
import { SamplePurchasesService } from "./sample-purchases.service.js";
import { SampleRefundsService } from "./sample-refunds.service.js";

const PICKUP_SETTINGS: PickupSettings = {
  opensAt: "11:30",
  closesAt: "15:00",
  slotMinutes: 15,
  slotCapacity: 4,
};
const STOCK_SETTINGS: StockSettings = { counterPercent: 30 };
/** Cuántos pedidos del primer día ya terminó la cocina. */
const READY_ORDERS = 2;
/** Un número cualquiera, que ningún otro bloqueo use. */
const RESET_LOCK = 81;

/** Renovación de la demo (RF-81). */
@Injectable()
export class DemoDataService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly kitchenService: KitchenService,
    private readonly pickupSettingsService: PickupSettingsService,
    private readonly stockSettingsService: StockSettingsService,
    private readonly sampleHistoryService: SampleHistoryService,
    private readonly sampleMenusService: SampleMenusService,
    private readonly samplePurchasesService: SamplePurchasesService,
    private readonly sampleRefundsService: SampleRefundsService,
  ) {}

  /**
   * Borra todo lo cargado, cuentas incluidas, y deja la demo como nueva. Los datos entran por los
   * mismos servicios que usa la web, así que cumplen las mismas reglas. Si se corta a la mitad,
   * alcanza con repetirla. Dos a la vez se hacen una después de la otra: Vercel puede llamar dos
   * veces a la misma tarea.
   */
  async reset(now: Date): Promise<void> {
    await this.database.transaction(async (transaction) => {
      // Solo guarda el turno, hasta que termine la transacción. Los datos entran por afuera de ella.
      await transaction.execute(sql`select pg_advisory_xact_lock(${RESET_LOCK})`);
      await this.replaceData(now);
    });
  }

  private async replaceData(now: Date): Promise<void> {
    await clearTables(this.database);
    await this.pickupSettingsService.save(PICKUP_SETTINGS);
    await this.stockSettingsService.save(STOCK_SETTINGS);
    const { lastDay, openDays } = await this.sampleMenusService.create(now);
    await this.sampleHistoryService.create(lastDay, now);
    await this.samplePurchasesService.create(SAMPLE_PURCHASES, openDays, now);
    await this.sampleRefundsService.create(openDays, now);
    await this.finishFirstOrders(openDays, now);
  }

  private async finishFirstOrders([firstDay]: SampleDay[], now: Date): Promise<void> {
    if (!firstDay) throw new Error("Faltan días para reservar en los datos de ejemplo.");
    const { orders } = await this.kitchenService.findDay(firstDay.date, now);
    for (const { id } of orders.slice(0, READY_ORDERS))
      await this.kitchenService.setReady(id, true);
  }
}
