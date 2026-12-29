import type { PickupSettings, ShopHours } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database, type DatabaseReader } from "../../../shared/database/index.js";
import { pickupSettings } from "./pickup-settings.schema.js";

@Injectable()
export class PickupSettingsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async find(source: DatabaseReader = this.database): Promise<PickupSettings> {
    const [settings] = await source
      .select({
        opensAt: pickupSettings.opensAt,
        closesAt: pickupSettings.closesAt,
        slotMinutes: pickupSettings.slotMinutes,
        slotCapacity: pickupSettings.slotCapacity,
      })
      .from(pickupSettings);
    if (!settings)
      throw new Error("Falta la configuración de los turnos: ¿corrieron las migraciones?");
    return settings;
  }

  /** Entre qué horas se retira. Sin el cupo ni la duración, que son del administrador. */
  async findHours(): Promise<ShopHours> {
    const { opensAt, closesAt } = await this.find();
    return { opensAt, closesAt };
  }

  async save(settings: PickupSettings): Promise<void> {
    // Sin `where`: la tabla tiene una sola fila.
    await this.database.update(pickupSettings).set(settings);
  }
}
