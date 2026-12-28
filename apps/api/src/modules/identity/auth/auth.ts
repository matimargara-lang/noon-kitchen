import { newAccountSchema, ROLES } from "@noon-kitchen/contracts";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import type { Env } from "../../../shared/config/env.js";
import type { Database } from "../../../shared/database/index.js";
import { credentials, sessions, users, verifications } from "../accounts/accounts.schema.js";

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
export function createAuth(database: Database, env: Env) {
  return betterAuth({
    baseURL: env.WEB_URL,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(database, {
      provider: "pg",
      schema: { user: users, session: sessions, account: credentials, verification: verifications },
    }),
    advanced: {
      database: { generateId: "uuid" },
      // Better Auth apaga este control en los tests si no se lo indica: así se prueba lo mismo que se publica.
      disableOriginCheck: false,
    },
    emailAndPassword: { enabled: true, revokeSessionsOnPasswordReset: true },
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
