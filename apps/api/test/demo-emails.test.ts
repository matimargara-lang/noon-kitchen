import type { DemoEmail } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, expect, it } from "vitest";
import { ContactsService } from "../src/modules/identity/index.js";
import { EMAIL_SENDER, type EmailSender } from "../src/modules/notifications/index.js";
import { startTestApp, type TestApp } from "./test-app.js";

let app: TestApp;

beforeAll(async () => {
  app = await startTestApp("bandeja", { isDemo: true });
});

afterAll(async () => {
  await app.close();
});

async function enter(role: string, cookie?: string): Promise<string> {
  return app.cookieOf(
    await app.request("demo/session", { method: "POST", body: { role }, cookie }),
  );
}

async function sendTo(cookie: string, subject: string): Promise<void> {
  const session = await app.request("auth/get-session", { cookie });
  const { user } = (await session.json()) as { user: { id: string } };
  const contact = (await app.get(ContactsService).find([user.id])).get(user.id);
  if (!contact) throw new Error("Falta la cuenta del visitante.");
  await app.get<EmailSender>(EMAIL_SENDER).send({ to: contact.email, subject, text: "Hola." });
}

async function readSubjects(cookie: string): Promise<string[]> {
  const response = await app.request("demo/emails", { cookie });
  return ((await response.json()) as DemoEmail[]).map((email) => email.subject);
}

it("muestra los emails de todas las cuentas del visitante, primero el último", async () => {
  const customer = await enter("customer");
  await sendTo(customer, "Primero");
  const admin = await enter("admin", customer);
  await sendTo(admin, "Segundo");

  expect(await readSubjects(admin)).toEqual(["Segundo", "Primero"]);
});

it("un visitante no ve los de otro", async () => {
  const visitor = await enter("customer");
  await sendTo(visitor, "Privado");

  expect(await readSubjects(await enter("customer"))).toEqual([]);
});

it("quien se registró ve los suyos", async () => {
  await sendTo(app.customerCookie, "Para Ana");

  expect(await readSubjects(app.customerCookie)).toEqual(["Para Ana"]);
});

it("sin sesión no hay bandeja", async () => {
  expect((await app.request("demo/emails")).status).toBe(401);
});
