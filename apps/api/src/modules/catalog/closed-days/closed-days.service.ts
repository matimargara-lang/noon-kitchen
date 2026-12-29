import type { ClosedDay } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { asc, eq } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { closedDays } from "./closed-days.schema.js";

@Injectable()
export class ClosedDaysService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async findAll(): Promise<ClosedDay[]> {
    return this.database.select().from(closedDays).orderBy(asc(closedDays.date));
  }

  /** Cierra un día. Si ya estaba cerrado, actualiza el motivo. */
  async close({ date, reason }: ClosedDay): Promise<void> {
    await this.database
      .insert(closedDays)
      .values({ date, reason })
      .onConflictDoUpdate({ target: closedDays.date, set: { reason } });
  }

  /** Vuelve a abrir un día. Si no estaba cerrado, no cambia nada. */
  async reopen(date: string): Promise<void> {
    await this.database.delete(closedDays).where(eq(closedDays.date, date));
  }
}
