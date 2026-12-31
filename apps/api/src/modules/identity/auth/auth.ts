import { newAccountSchema, ROLES } from "@noon-kitchen/contracts";
import { Logger } from "@nestjs/common";
import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import type { Env } from "../../../shared/config/env.js";
import type { Database } from "../../../shared/database/index.js";
import type { EmailSender } from "../../notifications/index.js";
import { credentials, sessions, users, verifications } from "../accounts/accounts.schema.js";
import { buildPasswordLink, revokePasswordLinks } from "./password-link.js";
import { rateLimits } from "./rate-limits.schema.js";
import { sendPasswordReset } from "./send-password-reset.js";

const PASSWORD_RESET_SECONDS = 60 * 60;

const logger = new Logger("Auth");

/** Token para pedirle a NestJS la instancia de Better Auth. */
export const AUTH = Symbol("AUTH");

/** Better Auth configurado para el proyecto. */
export type Auth = ReturnType<typeof createAuth>;

/** Valida el registro con las mismas reglas que la web y descarta los campos que no corresponden. */
const validateSignUp = createAuthMiddleware(async (context) => {
  if (context.path !== "/sign-up/email") return;

  const account = newAccountSchema.safeParse(context.body);
  if (!account.success) {
    const message = account.error.issues.map((issue) => issue.message).join(" ");
    throw new APIError("BAD_REQUEST", { message });
  }
  return { context: { body: account.data } };
});

/** Prepara el registro y las sesiones. La sesión viaja en una cookie `HttpOnly`. */
export function createAuth(database: Database, env: Env, emailSender: EmailSender) {
  return betterAuth({
    baseURL: env.WEB_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(database, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: credentials,
        verification: verifications,
        rateLimit: rateLimits,
      },
    }),
    // Better Auth trae los límites: por ejemplo, 3 inicios de sesión cada 10 segundos por dirección.
    rateLimit: {
      enabled: true,
      // En memoria, cada copia de la aplicación en Vercel llevaría su propia cuenta (D-51).
      storage: "database",
      // La web la pide en cada pantalla y no se puede adivinar nada con ella: contarla solo cargaría la base.
      customRules: { "/get-session": false },
    },
    advanced: {
      database: { generateId: "uuid" },
      // Better Auth apaga este control en los tests si no se lo indica: así se prueba lo mismo que se publica.
      disableOriginCheck: false,
    },
    emailAndPassword: {
      enabled: true,
      resetPasswordTokenExpiresIn: PASSWORD_RESET_SECONDS,
      // Una respuesta que tarda más delataría que la cuenta existe: el email sale sin esperarlo.
      sendResetPassword: ({ user, token }) => {
        const link = buildPasswordLink(env.WEB_URL, token);
        const sending = sendPasswordReset(database, emailSender, { userId: user.id, link }).catch(
          (error: unknown) => logger.error("No se pudo enviar el enlace de contraseña.", error),
        );
        // Vercel duerme la función al responder: esto le pide que antes termine. Afuera de Vercel no hace nada.
        waitUntil(sending);
        return Promise.resolve();
      },
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: ({ user }) => revokePasswordLinks(database, user.id),
    },
    // Los enlaces por email se guardan como hash: quien lea la base no los puede usar.
    verification: { storeIdentifier: "hashed" },
    user: {
      additionalFields: {
        // input: false → nadie puede elegir su rol desde un pedido.
        role: { type: [...ROLES], required: false, defaultValue: "customer", input: false },
      },
    },
    hooks: { before: validateSignUp },
  });
}
