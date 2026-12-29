import type { Dish, KitchenDay } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { DemoDataService } from "../src/modules/demo/sample-data/demo-data.service.js";
import { startTestApp, type TestApp } from "./test-app.js";

const MONDAY = "2026-12-28";
/** Lunes a las 9 en el local. */
const NOW = new Date("2026-12-28T12:00:00Z");

let app: TestApp;
let kitchenCookie: string;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("cocina", { isDemo: true, keepsPickupHours: true });
});

// Con los datos de ejemplo, el lunes tiene 8 pedidos pagados y los dos primeros están listos.
beforeEach(async () => {
  vi.setSystemTime(NOW);
  await app.get(DemoDataService).reset(NOW);
  kitchenCookie = await enter("kitchen");
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

async function enter(role: string): Promise<string> {
  return app.cookieOf(await app.request("demo/session", { method: "POST", body: { role } }));
}

async function findDay(date: string): Promise<KitchenDay> {
  const response = await app.request(`kitchen/days/${date}`, { cookie: kitchenCookie });
  return (await response.json()) as KitchenDay;
}

async function findOrderAt(pickupTime: string): Promise<KitchenDay["orders"][number]> {
  const order = (await findDay(MONDAY)).orders.find((it) => it.pickupTime === pickupTime);
  if (!order) throw new Error("Falta el pedido de ejemplo.");
  return order;
}

function setReady(id: string, isReady: boolean, cookie = kitchenCookie): Promise<Response> {
  return app.request(`kitchen/orders/${id}/readiness`, {
    method: "PUT",
    cookie,
    body: { isReady },
  });
}

function deliver(code: string, cookie: string): Promise<Response> {
  return app.request(`pickups/${code}/delivery`, { method: "POST", cookie });
}

it("suma cuánto preparar de cada plato, para los pedidos y para el mostrador", async () => {
  const { dishes } = await findDay(MONDAY);

  expect(dishes).toEqual([
    { name: "Bowl de vegetales y edamame", reserved: 13, forCounter: 6 },
    { name: "Pollo al horno con papas", reserved: 14, forCounter: 6 },
    { name: "Tarta de verdura", reserved: 2, forCounter: 6 },
  ]);
});

it("muestra los pedidos pagados por turno, y no los que esperan el pago", async () => {
  const monday = await findDay(MONDAY);
  const tuesday = await findDay("2026-12-29");

  expect(monday.orders.map((order) => order.pickupTime)).toEqual([
    "12:00",
    "12:15",
    "12:30",
    "12:30",
    "12:30",
    "12:30",
    "13:00",
    "13:15",
  ]);
  // Ese día hay además uno sin pagar a las 13:30 y uno vencido a las 14:00.
  expect(tuesday.orders.map((order) => order.pickupTime)).toEqual(["12:15", "13:00"]);
});

it("un pedido listo se puede retirar antes de su turno, y uno sin terminar no", async () => {
  const counterCookie = await enter("counter");
  const { id, code } = await findOrderAt("13:00");
  vi.setSystemTime(new Date("2026-12-28T14:45:00Z"));

  expect((await deliver(code, counterCookie)).status).toBe(409);
  expect((await setReady(id, true)).status).toBe(204);

  expect((await deliver(code, counterCookie)).status).toBe(204);
});

it("deja deshacer un listo marcado por error", async () => {
  const { id } = await findOrderAt("13:00");

  await setReady(id, true);
  expect((await findOrderAt("13:00")).status).toBe("ready");
  await setReady(id, false);

  expect((await findOrderAt("13:00")).status).toBe("confirmed");
});

it("no cambia un pedido que ya se entregó", async () => {
  const counterCookie = await enter("counter");
  const { id, code } = await findOrderAt("12:00");
  vi.setSystemTime(new Date("2026-12-28T15:05:00Z"));
  await deliver(code, counterCookie);

  expect((await setReady(id, false)).status).toBe(409);

  expect((await findOrderAt("12:00")).status).toBe("delivered");
});

it("un plato dado de baja se sigue preparando si tiene pedidos", async () => {
  const adminCookie = await enter("admin");
  const dishes = (await (await app.request("dishes", { cookie: adminCookie })).json()) as Dish[];
  const chicken = dishes.find((dish) => dish.name === "Pollo al horno con papas");
  await app.request(`dishes/${chicken?.id}/active`, {
    method: "PUT",
    cookie: adminCookie,
    body: { isActive: false },
  });

  const day = await findDay(MONDAY);

  expect(day.dishes).toContainEqual({
    name: "Pollo al horno con papas",
    reserved: 14,
    forCounter: 0,
  });
});

it("solo la cocina ve la producción y marca pedidos", async () => {
  const { id } = await findOrderAt("13:00");
  const counterCookie = await enter("counter");

  expect((await app.request(`kitchen/days/${MONDAY}`, { cookie: counterCookie })).status).toBe(403);
  expect((await setReady(id, true, counterCookie)).status).toBe(403);
  expect((await setReady(id, true, "")).status).toBe(401);
});
