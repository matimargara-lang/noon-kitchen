import type { IncomingHttpHeaders } from "node:http";
import type { Role } from "@noon-kitchen/contracts";
import { Injectable } from "@nestjs/common";

/** La persona que inició sesión. */
export interface SessionUser {
  id: string;
  role: Role;
}

/** Averigua quién hace un pedido. Devuelve `null` si nadie inició sesión. */
export interface SessionReader {
  read(headers: IncomingHttpHeaders): Promise<SessionUser | null>;
}

/** Token para pedirle a NestJS el lector de sesiones. */
export const SESSION_READER = Symbol("SESSION_READER");

/** Provisorio: todavía no hay cuentas, así que nadie tiene sesión. En la fase 2 lo reemplaza Better Auth. */
@Injectable()
export class NoSessionReader implements SessionReader {
  async read(): Promise<SessionUser | null> {
    return null;
  }
}
