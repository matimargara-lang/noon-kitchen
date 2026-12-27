import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AccessGuard } from "./access/access.guard.js";
import { NoSessionReader, SESSION_READER } from "./access/session-reader.js";

/** Cuentas, sesiones y roles. */
@Module({
  providers: [
    { provide: SESSION_READER, useClass: NoSessionReader },
    // APP_GUARD lo aplica a todas las rutas de la aplicación, no solo a las de este módulo.
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
})
export class IdentityModule {}
