import type { IncomingMessage, ServerResponse } from "node:http";
import { All, Controller, Inject, Req, Res } from "@nestjs/common";
import { toNodeHandler } from "better-auth/node";
import { Public } from "../../../shared/auth/index.js";
import { AUTH, type Auth } from "./auth.js";

/** Le pasa a Better Auth todo lo que llega a /api/auth: registrarse, iniciar y cerrar sesión. */
@Public()
@Controller("auth")
export class AuthController {
  constructor(@Inject(AUTH) private readonly auth: Auth) {}

  @All("*path")
  async handle(@Req() request: IncomingMessage, @Res() response: ServerResponse): Promise<void> {
    await toNodeHandler(this.auth)(request, response);
  }
}
