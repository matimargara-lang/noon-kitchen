import { Inject, Injectable } from "@nestjs/common";
import { sql } from "drizzle-orm";
import { DATABASE, type Database } from "../shared/database/index.js";

/** Estado de la aplicación, para saber si está funcionando. */
export interface HealthStatus {
  status: "ok" | "database_down";
  name: string;
}

@Injectable()
export class HealthService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async check(): Promise<HealthStatus> {
    const isDatabaseUp = await this.isDatabaseUp();
    return { status: isDatabaseUp ? "ok" : "database_down", name: "Noon Kitchen" };
  }

  private async isDatabaseUp(): Promise<boolean> {
    try {
      await this.database.execute(sql`select 1`);
      return true;
    } catch {
      // Que falle es una respuesta válida: significa que la base no está disponible.
      return false;
    }
  }
}
