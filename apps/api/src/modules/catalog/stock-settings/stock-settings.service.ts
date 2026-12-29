import type { StockSettings } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { DATABASE, type Database, type DatabaseReader } from "../../../shared/database/index.js";
import { stockSettings } from "./stock-settings.schema.js";

@Injectable()
export class StockSettingsService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async find(source: DatabaseReader = this.database): Promise<StockSettings> {
    const [settings] = await source
      .select({ counterPercent: stockSettings.counterPercent })
      .from(stockSettings);
    if (!settings) throw new Error("Falta la configuración del stock: ¿corrieron las migraciones?");
    return settings;
  }

  /** Vale enseguida para todos los días. Lo ya reservado no cambia. */
  async save(settings: StockSettings): Promise<void> {
    // Sin `where`: la tabla tiene una sola fila.
    await this.database.update(stockSettings).set(settings);
  }
}
