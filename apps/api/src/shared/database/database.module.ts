import { Global, Inject, Module, type OnApplicationShutdown } from "@nestjs/common";
import { readEnv } from "../config/env.js";
import { createDatabase, DATABASE, type Database } from "./database.js";

/** Abre la conexión una sola vez y la comparte con todos los módulos. */
@Global()
@Module({
  providers: [{ provide: DATABASE, useFactory: () => createDatabase(readEnv().DATABASE_URL) }],
  exports: [DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async onApplicationShutdown(): Promise<void> {
    await this.database.$client.end();
  }
}
