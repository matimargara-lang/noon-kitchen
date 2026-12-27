import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { eq } from "drizzle-orm";
import { afterAll, expect, it } from "vitest";
import { readEnv } from "../../../shared/config/env.js";
import { createDatabase } from "../../../shared/database/index.js";
import { credentials, sessions, users, verifications } from "./accounts.schema.js";
import { createAdmin, EmailTakenError } from "./create-admin.js";

const database = createDatabase(readEnv().DATABASE_URL);

afterAll(async () => {
  await database.$client.end();
});

it("crea una cuenta de administrador con la que Better Auth deja entrar", async () => {
  const auth = betterAuth({
    baseURL: "http://localhost:3000",
    secret: "clave-solo-para-este-test-0123456789",
    database: drizzleAdapter(database, {
      provider: "pg",
      schema: { user: users, session: sessions, account: credentials, verification: verifications },
    }),
    advanced: { database: { generateId: "uuid" } },
    emailAndPassword: { enabled: true },
  });

  await createAdmin(database, {
    name: "Martín Sosa",
    email: "martin@ejemplo.com",
    password: "contraseña-de-prueba",
  });

  const { user } = await auth.api.signInEmail({
    body: { email: "martin@ejemplo.com", password: "contraseña-de-prueba" },
  });
  const [saved] = await database.select().from(users).where(eq(users.id, user.id));
  expect(saved?.role).toBe("admin");
});

it("no guarda la contraseña como se escribió", async () => {
  await createAdmin(database, {
    name: "Lucía",
    email: "lucia@ejemplo.com",
    password: "contraseña-de-prueba",
  });

  const [saved] = await database
    .select({ password: credentials.password })
    .from(credentials)
    .innerJoin(users, eq(users.id, credentials.userId))
    .where(eq(users.email, "lucia@ejemplo.com"));
  expect(saved?.password).toBeTruthy();
  expect(saved?.password).not.toContain("contraseña-de-prueba");
});

it("no crea una segunda cuenta con el mismo email", async () => {
  const account = { name: "Ana", email: "ana@ejemplo.com", password: "contraseña-de-prueba" };
  await createAdmin(database, account);

  await expect(createAdmin(database, account)).rejects.toBeInstanceOf(EmailTakenError);
});
