import type { IncomingMessage } from "node:http";
import { createParamDecorator, type ExecutionContext } from "@nestjs/common";

/** Pedidos que ya pasaron el control de acceso, con la persona que los hizo. */
const userIds = new WeakMap<IncomingMessage, string>();

/** Anota quién hizo el pedido. Solo lo usa el control de acceso, después de leer la sesión. */
export function rememberUserId(request: IncomingMessage, userId: string): void {
  userIds.set(request, userId);
}

/** Id de quien inició sesión: `find(@CurrentUserId() userId: string)`. */
export const CurrentUserId = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const userId = userIds.get(context.switchToHttp().getRequest<IncomingMessage>());
  if (userId === undefined) throw new Error("Una ruta pública no sabe quién la usa.");
  return userId;
});
