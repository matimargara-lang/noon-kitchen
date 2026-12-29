import type { IncomingMessage } from "node:http";
import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ACCESS_KEY, rememberUserId, type Access } from "../../../shared/auth/index.js";
import { readEnv } from "../../../shared/config/env.js";
import { hasSchedulerKey } from "./scheduler-key.js";
import { SESSION_READER, type SessionReader } from "./session-reader.js";

/** Decide si un pedido puede pasar. Una ruta que no dice quién puede usarla queda cerrada (RF-03). */
@Injectable()
export class AccessGuard implements CanActivate {
  private readonly schedulerKey = readEnv().CRON_SECRET;

  constructor(
    private readonly reflector: Reflector,
    @Inject(SESSION_READER) private readonly sessionReader: SessionReader,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const access = this.reflector.getAllAndOverride<Access | undefined>(ACCESS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (access === "public") return true;

    const request = context.switchToHttp().getRequest<IncomingMessage>();
    if (access === "scheduler") {
      if (hasSchedulerKey(request.headers, this.schedulerKey)) return true;
      throw new UnauthorizedException("Falta la clave de las tareas.");
    }

    const user = await this.sessionReader.read(request.headers);
    if (!user) throw new UnauthorizedException("Iniciá sesión para continuar.");
    if (!access?.includes(user.role)) {
      throw new ForbiddenException("No tenés permiso para hacer esto.");
    }
    rememberUserId(request, user.id);
    return true;
  }
}
