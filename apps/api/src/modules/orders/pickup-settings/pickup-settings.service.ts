import type { PickupSettings } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { pickupSettings } from "./pickup-settings.schema.js";

@Injectable()
export class PickupSettingsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async find(): Promise<PickupSettings> {
    const [settings] = await this.database.select().from(pickupSettings);
    if (!settings)
      throw new Error("Falta la configuración de los turnos: ¿corrieron las migraciones?");
    const { opensAt, closesAt, slotMinutes, slotCapacity } = settings;
    return {
      opensAt: withoutSeconds(opensAt),
      closesAt: withoutSeconds(closesAt),
      slotMinutes,
      slotCapacity,
    };
  }

  async save(settings: PickupSettings): Promise<void> {
    // Sin `where`: la tabla tiene una sola fila.
    await this.database.update(pickupSettings).set(settings);
  }
}

/** PostgreSQL devuelve las horas con segundos: `11:30:00`. */
function withoutSeconds(time: string): string {
  return time.slice(0, "11:30".length);
}
