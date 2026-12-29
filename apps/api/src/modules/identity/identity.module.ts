import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { readEnv } from "../../shared/config/env.js";
import { DATABASE, type Database } from "../../shared/database/index.js";
import { EMAIL_SENDER, NotificationsModule, type EmailSender } from "../notifications/index.js";
import { AccessGuard } from "./access/access.guard.js";
import { BetterAuthSessionReader } from "./access/better-auth-session-reader.js";
import { OriginGuard } from "./access/origin.guard.js";
import { SESSION_READER } from "./access/session-reader.js";
import { GuestAccounts } from "./accounts/guest-accounts.service.js";
import { AuthController } from "./auth/auth.controller.js";
import { AUTH, createAuth } from "./auth/auth.js";
import { ContactsService } from "./contacts/contacts.service.js";
import { PasswordLinks } from "./staff/password-links.js";
import { StaffController } from "./staff/staff.controller.js";
import { StaffService } from "./staff/staff.service.js";

/** Cuentas, sesiones y roles. */
@Module({
  imports: [NotificationsModule],
  controllers: [AuthController, StaffController],
  providers: [
    {
      provide: AUTH,
      useFactory: (database: Database, emailSender: EmailSender) =>
        createAuth(database, readEnv(), emailSender),
      inject: [DATABASE, EMAIL_SENDER],
    },
    ContactsService,
    GuestAccounts,
    PasswordLinks,
    StaffService,
    { provide: SESSION_READER, useClass: BetterAuthSessionReader },
    // APP_GUARD los aplica a todas las rutas de la aplicación, no solo a las de este módulo.
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: AccessGuard },
  ],
  exports: [ContactsService, GuestAccounts, SESSION_READER],
})
export class IdentityModule {}
