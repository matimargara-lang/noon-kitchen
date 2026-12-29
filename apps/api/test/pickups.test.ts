import type { PickupOrder } from "@noon-kitchen/contracts";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { PublicMenuService } from "../src/modules/catalog/menus/public-menu.service.js";
import { DemoDataService } from "../src/modules/demo/sample-data/demo-data.service.js";
import { users } from "../src/modules/identity/accounts/accounts.schema.js";
import { CustomerOrdersService } from "../src/modules/orders/purchases/customer-orders.service.js";
import { orders, purchases } from "../src/modules/orders/purchases/purchases.schema.js";
import { PickupsService } from "../src/modules/orders/pickups/pickups.service.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { startTestApp, type TestApp } from "./test-app.js";

const MONDAY = "2026-12-28";
const TUESDAY = "2026-12-29";

let app: TestApp;
let counterCookie: string;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: at("09:00") });
  app = await startTestApp("retiros", { isDemo: true, keepsPickupHours: true });
});

// Los pedidos de ejemplo: Lucía retira el lunes a las 12:00 y el martes a las 12:15.
beforeEach(async () => {
  vi.setSystemTime(at("09:00"));
  await app.get(DemoDataService).reset(at("09:00"));
  counterCookie = await enter("counter");
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

/** Ese lunes, a esa hora del local. */
function at(time: string): Date {
  return new Date(`${MONDAY}T${time}:00-03:00`);
}

async function enter(role: string): Promise<string> {
  return app.cookieOf(await app.request("demo/session", { method: "POST", body: { role } }));
}

async function findLuciaOrder(date: string): Promise<{ code: string; userId: string }> {
  const [order] = await app
    .get<Database>(DATABASE)
    .select({ code: orders.pickupCode, userId: users.id })
    .from(orders)
    .innerJoin(purchases, eq(purchases.id, orders.purchaseId))
    .innerJoin(users, eq(users.id, purchases.userId))
    .where(and(eq(users.name, "Lucía Pérez"), eq(orders.date, date)));
  if (!order?.code) throw new Error("Falta el pedido de ejemplo.");
  return { code: order.code, userId: order.userId };
}

function findOrders(userId: string, time: string) {
  return app.get(CustomerOrdersService).findAll(userId, at(time));
}

function search(code: string, cookie = counterCookie): Promise<Response> {
  return app.request(`pickups/${encodeURIComponent(code)}`, { cookie });
}

function deliver(code: string, cookie = counterCookie): Promise<Response> {
  return app.request(`pickups/${code}/delivery`, { method: "POST", cookie });
}

it("encuentra un pedido por su código, aunque se escriba en minúscula y con un espacio", async () => {
  const { code } = await findLuciaOrder(MONDAY);
  vi.setSystemTime(at("12:05"));

  const response = await search(`${code.slice(0, 3)} ${code.slice(3)}`.toLowerCase());

  const order = (await response.json()) as PickupOrder;
  expect(order).toMatchObject({
    code,
    date: MONDAY,
    pickupTime: "12:00",
    isReady: true,
    delivery: { status: "allowed" },
  });
  expect(order.meals.map((meal) => meal.quantity).toSorted()).toEqual([1, 2]);
});

it("entrega un pedido una sola vez, y el cliente lo ve como entregado", async () => {
  const { code, userId } = await findLuciaOrder(MONDAY);
  vi.setSystemTime(at("14:40"));

  expect((await deliver(code)).status).toBe(204);

  const again = await deliver(code);
  expect(again.status).toBe(409);
  expect(await again.text()).toContain("Ya se entregó el lunes, 28 de diciembre a las 14:40.");
  const seen = await app.get(CustomerOrdersService).findAll(userId, at("14:41"));
  expect(seen).toMatchObject([
    { date: MONDAY, status: "delivered" },
    { date: TUESDAY, status: "confirmed" },
  ]);
});

it("si el mismo código se usa 10 veces a la vez, entrega una", async () => {
  const { code } = await findLuciaOrder(MONDAY);
  vi.setSystemTime(at("12:05"));

  const responses = await Promise.all(Array.from({ length: 10 }, () => deliver(code)));

  const statuses = responses.map((response) => response.status).toSorted();
  expect(statuses).toEqual([204, 409, 409, 409, 409, 409, 409, 409, 409, 409]);
});

it("no entrega desde las 15:00 ni un pedido de otro día", async () => {
  const [monday, tuesday] = [await findLuciaOrder(MONDAY), await findLuciaOrder(TUESDAY)];
  vi.setSystemTime(at("15:00"));

  expect((await deliver(monday.code)).status).toBe(409);
  expect((await deliver(tuesday.code)).status).toBe(409);
});

it("a las 15:00 los que nadie retiró quedan como no retirados, sin devolver sus viandas", async () => {
  const { code, userId } = await findLuciaOrder(MONDAY);
  const before = await app.get(PublicMenuService).findFrom(MONDAY);

  await app.get(PickupsService).markNotPickedUp(at("14:59"));
  expect((await findOrders(userId, "14:59"))[0]?.status).toBe("ready");

  await app.get(PickupsService).markNotPickedUp(at("15:00"));
  expect(await findOrders(userId, "15:00")).toMatchObject([
    { date: MONDAY, status: "not_picked_up" },
    { date: TUESDAY, status: "confirmed" },
  ]);
  expect(await app.get(PublicMenuService).findFrom(MONDAY)).toEqual(before);
  vi.setSystemTime(at("15:01"));
  expect((await deliver(code)).status).toBe(409);
});

it("si la tarea corre dos veces, un pedido entregado sigue entregado", async () => {
  const { code, userId } = await findLuciaOrder(MONDAY);
  vi.setSystemTime(at("14:40"));
  await deliver(code);

  await app.get(PickupsService).markNotPickedUp(at("15:00"));
  await app.get(PickupsService).markNotPickedUp(at("15:01"));

  expect((await findOrders(userId, "15:01"))[0]?.status).toBe("delivered");
});

it("una vianda entregada no vuelve a venderse", async () => {
  const { code } = await findLuciaOrder(MONDAY);
  vi.setSystemTime(at("12:05"));
  const before = await app.get(PublicMenuService).findFrom(MONDAY);

  await deliver(code);

  expect(await app.get(PublicMenuService).findFrom(MONDAY)).toEqual(before);
});

it("distingue un código que no existe de uno mal escrito", async () => {
  expect((await search("ZZZZZZ")).status).toBe(404);
  expect((await search("hola")).status).toBe(400);
});

it("solo el mostrador busca y entrega", async () => {
  const { code } = await findLuciaOrder(MONDAY);
  const [customer, admin] = [await enter("customer"), await enter("admin")];

  expect((await search(code, customer)).status).toBe(403);
  expect((await deliver(code, customer)).status).toBe(403);
  expect((await deliver(code, admin)).status).toBe(403);
  expect((await search(code, "")).status).toBe(401);
});
