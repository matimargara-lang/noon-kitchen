import type { ConcurrencyResult, MenuDay } from "@noon-kitchen/contracts";
import { count, eq, inArray } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { DemoDataService } from "../src/modules/demo/sample-data/demo-data.service.js";
import { users } from "../src/modules/identity/accounts/accounts.schema.js";
import { orders, purchases } from "../src/modules/orders/purchases/purchases.schema.js";
import { payments } from "../src/modules/payments/payments.schema.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { startTestApp, type TestApp } from "./test-app.js";

const NOW = new Date("2026-12-28T12:00:00Z");

let app: TestApp;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("demo-concurrencia", { isDemo: true });
});

beforeEach(async () => {
  await app.get(DemoDataService).reset(NOW);
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

function launch(): Promise<Response> {
  return app.request("demo/concurrency", { method: "POST" });
}

async function readResult(response: Response): Promise<ConcurrencyResult> {
  return (await response.json()) as ConcurrencyResult;
}

async function findMenu(): Promise<MenuDay[]> {
  return (await (await app.request("menu")).json()) as MenuDay[];
}

function countConfirmed({ attempts }: ConcurrencyResult): number {
  return attempts.filter((attempt) => attempt.isConfirmed).length;
}

it("de 20 compras a la vez confirma una, y no cobra ninguna otra", async () => {
  const result = await readResult(await launch());

  expect(result.attempts).toHaveLength(20);
  expect(countConfirmed(result)).toBe(1);
  const database = app.get<Database>(DATABASE);
  const buyers = Array.from({ length: 20 }, (_, index) => `Persona ${index + 1}`);
  const made = await database
    .select({ purchase: purchases.status, order: orders.status, payment: payments.status })
    .from(purchases)
    .innerJoin(users, eq(users.id, purchases.userId))
    .innerJoin(orders, eq(orders.purchaseId, purchases.id))
    .leftJoin(payments, eq(payments.purchaseId, purchases.id))
    .where(inArray(users.name, buyers));
  expect(made).toEqual([{ purchase: "paid", order: "confirmed", payment: "approved" }]);
});

it("no aparece en el menú ni le saca viandas", async () => {
  const before = await findMenu();

  expect((await launch()).status).toBe(200);

  expect(await findMenu()).toEqual(before);
});

it("dos pruebas a la vez no se mezclan", async () => {
  const results = await Promise.all([launch().then(readResult), launch().then(readResult)]);

  expect(results.map(countConfirmed)).toEqual([1, 1]);
});

it("vende una sola aunque cambie el porcentaje del mostrador", async () => {
  const admin = app.cookieOf(
    await app.request("demo/session", { method: "POST", body: { role: "admin" } }),
  );
  await app.request("stock-settings", {
    method: "PUT",
    cookie: admin,
    body: { counterPercent: 0 },
  });
  expect(countConfirmed(await readResult(await launch()))).toBe(1);

  await app.request("stock-settings", {
    method: "PUT",
    cookie: admin,
    body: { counterPercent: 100 },
  });
  const blocked = await launch();
  expect(blocked.status).toBe(409);
  expect(await blocked.text()).toContain("guardadas para el mostrador");
});

it("admite 4 pruebas por minuto", async () => {
  const statuses: number[] = [];
  for (let run = 1; run <= 5; run++) statuses.push((await launch()).status);
  expect(statuses).toEqual([200, 200, 200, 200, 429]);

  vi.setSystemTime(NOW.getTime() + 60_001);

  expect((await launch()).status).toBe(200);
  vi.setSystemTime(NOW);
});

it("la renovación también borra las pruebas", async () => {
  await launch();

  await app.get(DemoDataService).reset(NOW);

  const [people] = await app.get<Database>(DATABASE).select({ total: count() }).from(users);
  // Los 13 clientes de los pedidos de ejemplo, los 3 con un reembolso fallido y quien vendió en el mostrador.
  expect(people?.total).toBe(17);
});
