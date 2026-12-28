import type { IncomingMessage } from "node:http";
import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { readEnv } from "../../../shared/config/env.js";

const READ_ONLY_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Rechaza los cambios pedidos desde otra web (CSRF): el navegador manda la cookie solo, así que
 * la sesión no alcanza para saber que el pedido salió de la nuestra.
 */
@Injectable()
export class OriginGuard implements CanActivate {
  private readonly webOrigin = new URL(readEnv().WEB_URL).origin;

  canActivate(context: ExecutionContext): boolean {
    const { method = "", headers } = context.switchToHttp().getRequest<IncomingMessage>();
    // Sin `origin` no lo mandó un navegador: no hay una cookie ajena que aprovechar.
    if (READ_ONLY_METHODS.has(method) || headers.origin === undefined) return true;
    if (headers.origin !== this.webOrigin) {
      throw new ForbiddenException("El pedido viene de otro sitio.");
    }
    return true;
  }
}
