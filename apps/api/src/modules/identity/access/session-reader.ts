import type { IncomingHttpHeaders } from "node:http";
import type { Role } from "@noon-kitchen/contracts";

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
