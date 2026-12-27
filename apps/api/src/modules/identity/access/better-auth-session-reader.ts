import type { IncomingHttpHeaders } from "node:http";
import { roleSchema } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { fromNodeHeaders } from "better-auth/node";
import { AUTH, type Auth } from "../auth/auth.js";
import type { SessionReader, SessionUser } from "./session-reader.js";

/** Adapter de Better Auth: busca la sesión a partir de la cookie del pedido. */
@Injectable()
export class BetterAuthSessionReader implements SessionReader {
  constructor(@Inject(AUTH) private readonly auth: Auth) {}

  async read(headers: IncomingHttpHeaders): Promise<SessionUser | null> {
    const session = await this.auth.api.getSession({
      headers: fromNodeHeaders(headers),
      // Acá no se podría renovar también la cookie, y quedaría vencida antes que la sesión.
      // Las dos se renuevan juntas cuando la web consulta /api/auth/get-session.
      query: { disableRefresh: true },
    });
    if (!session) return null;
    return { id: session.user.id, role: roleSchema.parse(session.user.role) };
  }
}
