import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { readEnv } from "../../shared/config/env.js";
import { DATABASE, type Database } from "../../shared/database/index.js";
import { AccessGuard } from "./access/access.guard.js";
import { BetterAuthSessionReader } from "./access/better-auth-session-reader.js";
import { OriginGuard } from "./access/origin.guard.js";
import { SESSION_READER } from "./access/session-reader.js";
import { AuthController } from "./auth/auth.controller.js";
import { AUTH, createAuth } from "./auth/auth.js";

/** Cuentas, sesiones y roles. */
@Module({
  controllers: [AuthController],
  providers: [
    {
      provide: AUTH,
      useFactory: (database: Database) => createAuth(database, readEnv()),
      inject: [DATABASE],
    },
    { provide: SESSION_READER, useClass: BetterAuthSessionReader },
    // APP_GUARD los aplica a todas las rutas de la aplicación, no solo a las de este módulo.
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class IdentityModule {}
