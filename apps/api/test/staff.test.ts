import type { StaffMember } from "@noon-kitchen/contracts";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import { users, verifications } from "../src/modules/identity/accounts/accounts.schema.js";
import { PasswordLinks } from "../src/modules/identity/staff/password-links.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { startTestApp, type TestApp } from "./test-app.js";

const PASSWORD = "la-elige-cada-persona";

let app: TestApp;

beforeAll(async () => {
  app = await startTestApp("equipo");
});

afterAll(async () => {
  await app.close();
});

function invite(email: string, role = "counter"): Promise<Response> {
  return app.request("staff", {
    method: "POST",
    body: { name: "Sofía", email, role },
    cookie: app.adminCookie,
  });
}

async function findMember(email: string): Promise<StaffMember> {
  const response = await app.request("staff", { cookie: app.adminCookie });
  const member = ((await response.json()) as StaffMember[]).find((item) => item.email === email);
  if (!member) throw new Error(`${email} no está en el equipo.`);
  return member;
}

/** El token del último enlace que recibió esa persona. */
function lastTokenOf(email: string): string {
  const text = app.sentEmails.findLast((item) => item.to === email)?.text ?? "";
  const token = /#token=(\S+)/.exec(text)?.[1];
  if (!token) throw new Error(`${email} no recibió ningún enlace.`);
  return token;
}

function choosePassword(token: string): Promise<Response> {
  return app.request("auth/reset-password", {
    method: "POST",
    body: { token, newPassword: PASSWORD },
  });
}

function signIn(email: string): Promise<Response> {
  return app.request("auth/sign-in/email", { method: "POST", body: { email, password: PASSWORD } });
}

it("invita a alguien, que elige su contraseña y entra con su rol", async () => {
  const email = "sofia@ejemplo.com";
  expect((await invite(email)).status).toBe(204);
  expect(await findMember(email)).toMatchObject({ role: "counter", status: "invited" });

  expect((await choosePassword(lastTokenOf(email))).status).toBe(200);

  expect((await signIn(email)).status).toBe(200);
  expect((await findMember(email)).status).toBe("active");
});

it("el enlace sirve una sola vez", async () => {
  const email = "una.vez@ejemplo.com";
  await invite(email);
  const token = lastTokenOf(email);

  const statuses = (await Promise.all([choosePassword(token), choosePassword(token)])).map(
    (response) => response.status,
  );

  expect(statuses.sort()).toEqual([200, 400]);
  expect((await choosePassword(token)).status).toBe(400);
});

it("el enlace vence", async () => {
  const email = "tarde@ejemplo.com";
  await invite(email);
  const { id } = await findMember(email);
  const link = await app.get(PasswordLinks).create(id, new Date(Date.now() - 1));

  expect((await choosePassword(new URL(link).hash.replace("#token=", ""))).status).toBe(400);
});

it("la invitación dura 48 horas y no se guarda como se envió", async () => {
  const email = "guardado@ejemplo.com";
  await invite(email);
  const { id } = await findMember(email);
  const database = app.get<Database>(DATABASE);

  const [saved] = await database.select().from(verifications).where(eq(verifications.value, id));

  expect(saved?.identifier).not.toContain(lastTokenOf(email));
  const hoursLeft = ((saved?.expiresAt.getTime() ?? 0) - Date.now()) / 3_600_000;
  expect(hoursLeft).toBeGreaterThan(47);
  expect(hoursLeft).toBeLessThanOrEqual(48);
});

it("mandar otra invitación anula la anterior", async () => {
  const email = "otra@ejemplo.com";
  await invite(email);
  const firstToken = lastTokenOf(email);
  const { id } = await findMember(email);

  await app.request(`staff/${id}/invitation`, { method: "POST", cookie: app.adminCookie });

  expect((await choosePassword(firstToken)).status).toBe(400);
  expect((await choosePassword(lastTokenOf(email))).status).toBe(200);
});

it("quitar el acceso cierra la sesión abierta y no deja volver a entrar", async () => {
  const email = "se.fue@ejemplo.com";
  await invite(email);
  await choosePassword(lastTokenOf(email));
  const cookie = app.cookieOf(await signIn(email));
  // 403: tiene sesión, pero no es administrador.
  expect((await app.request("staff", { cookie })).status).toBe(403);
  const { id } = await findMember(email);

  await app.request(`staff/${id}`, { method: "DELETE", cookie: app.adminCookie });

  expect((await app.request("staff", { cookie })).status).toBe(401);
  expect((await signIn(email)).status).toBe(401);
  expect((await findMember(email)).status).toBe("removed");
});

it("quien se fue sin usar su invitación ya no la puede usar", async () => {
  const email = "nunca.entro@ejemplo.com";
  await invite(email);
  const { id } = await findMember(email);

  await app.request(`staff/${id}`, { method: "DELETE", cookie: app.adminCookie });

  expect((await choosePassword(lastTokenOf(email))).status).toBe(400);
});

it("no cambia la cuenta de alguien que ya existe", async () => {
  const email = "ana.equipo@ejemplo.com";

  expect((await invite(email)).status).toBe(409);

  const database = app.get<Database>(DATABASE);
  const [customer] = await database.select().from(users).where(eq(users.email, email));
  expect(customer?.role).toBe("customer");
});

it("no permite invitar a un administrador", async () => {
  expect((await invite("jefe@ejemplo.com", "admin")).status).toBe(400);
});

it("no quita el acceso a quien no es del equipo", async () => {
  const database = app.get<Database>(DATABASE);
  const [admin] = await database
    .select()
    .from(users)
    .where(eq(users.email, "admin.equipo@ejemplo.com"));

  const response = await app.request(`staff/${admin?.id}`, {
    method: "DELETE",
    cookie: app.adminCookie,
  });

  expect(response.status).toBe(404);
});

it("solo deja invitar al administrador", async () => {
  const response = await app.request("staff", {
    method: "POST",
    body: { name: "Intruso", email: "intruso@ejemplo.com", role: "kitchen" },
    cookie: app.customerCookie,
  });

  expect(response.status).toBe(403);
});
