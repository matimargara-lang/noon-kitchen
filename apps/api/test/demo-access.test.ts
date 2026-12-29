import { afterAll, beforeAll, expect, it } from "vitest";
import { startTestApp, type TestApp } from "./test-app.js";

let demo: TestApp;
let regular: TestApp;

beforeAll(async () => {
  demo = await startTestApp("demo", { isDemo: true });
  regular = await startTestApp("sin-demo");
});

afterAll(async () => {
  await Promise.all([demo.close(), regular.close()]);
});

/** Entra con ese rol y devuelve la cookie de la sesión. `cookie` es la sesión que ya había. */
async function enter(role: string, cookie?: string): Promise<string> {
  const response = await demo.request("demo/session", { method: "POST", body: { role }, cookie });
  if (!response.ok) throw new Error(`La demo respondió ${response.status}.`);
  return demo.cookieOf(response);
}

async function findUser(cookie: string): Promise<{ id: string; role: string }> {
  const response = await demo.request("auth/get-session", { cookie });
  return ((await response.json()) as { user: { id: string; role: string } }).user;
}

it("entra como administrador sin registrarse", async () => {
  const cookie = await enter("admin");

  expect(await findUser(cookie)).toMatchObject({ name: "Admin de prueba", role: "admin" });
  expect((await demo.request("stock-settings", { cookie })).status).toBe(200);
});

it("como cliente ve sus pedidos, y no lo que es del administrador", async () => {
  const cookie = await enter("customer");

  expect((await demo.request("orders", { cookie })).status).toBe(200);
  expect((await demo.request("stock-settings", { cookie })).status).toBe(403);
});

it("al cambiar de rol y volver, usa la misma cuenta", async () => {
  const customer = await enter("customer");
  const admin = await enter("admin", customer);
  const customerAgain = await enter("customer", admin);

  expect((await findUser(customerAgain)).id).toBe((await findUser(customer)).id);
});

it("da una cuenta distinta a cada visitante", async () => {
  const [first, second] = [await enter("customer"), await enter("customer")];

  expect((await findUser(first)).id).not.toBe((await findUser(second)).id);
});

it("no entra a la cuenta de alguien registrado, aunque tenga la sesión abierta", async () => {
  const cookie = await enter("customer", demo.customerCookie);

  expect((await findUser(cookie)).id).not.toBe((await findUser(demo.customerCookie)).id);
});

it("rechaza un rol que la demo no ofrece", async () => {
  const response = await demo.request("demo/session", { method: "POST", body: { role: "owner" } });

  expect(response.status).toBe(400);
});

it("no existe si el modo demo está apagado", async () => {
  const response = await regular.request("demo/session", {
    method: "POST",
    body: { role: "admin" },
  });

  expect(response.status).toBe(404);
});
