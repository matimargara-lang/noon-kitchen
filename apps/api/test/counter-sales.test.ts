import { randomUUID } from "node:crypto";
import type { CounterMenu, CounterSale, MenuDay } from "@noon-kitchen/contracts";
import { count, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { PublicMenuService } from "../src/modules/catalog/menus/public-menu.service.js";
import { DemoDataService } from "../src/modules/demo/sample-data/demo-data.service.js";
import { GuestAccounts } from "../src/modules/identity/index.js";
import { counterSales } from "../src/modules/orders/counter-sales/counter-sales.schema.js";
import { PurchasesService } from "../src/modules/orders/purchases/purchases.service.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { startTestApp, type TestApp } from "./test-app.js";

const MONDAY = "2026-12-28";
/** Lunes a las 9 en el local. */
const NOW = new Date("2026-12-28T12:00:00Z");
const CHICKEN = "Pollo al horno con papas";
const QUICHE = "Tarta de verdura";

let app: TestApp;
let counterCookie: string;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("ventas", { isDemo: true });
});

// Con los datos de ejemplo hay 20 de cada plato, 6 guardadas para el mostrador. Del pollo se
// reservaron 14 y de la tarta, 2.
beforeEach(async () => {
  vi.setSystemTime(NOW);
  await app.get(DemoDataService).reset(NOW);
  counterCookie = await enter("counter");
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

async function enter(role: string): Promise<string> {
  return app.cookieOf(await app.request("demo/session", { method: "POST", body: { role } }));
}

async function findCounterMenu(): Promise<CounterMenu> {
  const response = await app.request("counter-menu", { cookie: counterCookie });
  return (await response.json()) as CounterMenu;
}

async function findCounterDish(name: string): Promise<CounterMenu["dishes"][number]> {
  const dish = (await findCounterMenu()).dishes.find((it) => it.name === name);
  if (!dish) throw new Error("Falta el plato de ejemplo.");
  return dish;
}

async function findWebAvailable(name: string): Promise<number | undefined> {
  const [monday]: MenuDay[] = await app.get(PublicMenuService).findFrom(MONDAY);
  return monday?.dishes.find((dish) => dish.name === name)?.available;
}

async function sell(name: string, quantity: number, id: string = randomUUID()): Promise<Response> {
  const { dailyDishId } = await findCounterDish(name);
  return app.request("counter-sales", {
    method: "POST",
    cookie: counterCookie,
    body: { id, paymentMethod: "cash", meals: [{ dailyDishId, quantity }] },
  });
}

it("muestra los platos de hoy con las viandas que nadie reservó", async () => {
  const { date, dishes } = await findCounterMenu();

  expect(date).toBe(MONDAY);
  expect(dishes.map(({ name, available }) => [name, available])).toEqual([
    ["Bowl de vegetales y edamame", 7],
    [CHICKEN, 6],
    [QUICHE, 18],
  ]);
});

it("registra una venta con el total y descuenta del stock", async () => {
  const response = await sell(QUICHE, 3);

  expect(response.status).toBe(201);
  expect((await response.json()) as CounterSale).toEqual({ total: "23400.00" });
  expect((await findCounterDish(QUICHE)).available).toBe(15);
});

it("a la web no le saca viandas hasta vender más de las guardadas", async () => {
  await sell(QUICHE, 6);
  expect(await findWebAvailable(QUICHE)).toBe(12);

  await sell(QUICHE, 2);
  expect(await findWebAvailable(QUICHE)).toBe(10);
});

it("no vende las que ya están reservadas", async () => {
  await sell(CHICKEN, 6);

  const response = await sell(CHICKEN, 1);

  expect(response.status).toBe(409);
  expect(await response.text()).toContain(
    "De «Pollo al horno con papas» se pueden vender 0: las demás están reservadas.",
  );
});

it("si la misma venta llega varias veces a la vez, se registra una", async () => {
  const id = randomUUID();

  const responses = await Promise.all(Array.from({ length: 5 }, () => sell(QUICHE, 1, id)));

  expect(await Promise.all(responses.map((response) => response.json()))).toEqual(
    Array.from({ length: 5 }, () => ({ total: "7800.00" })),
  );
  expect((await findCounterDish(QUICHE)).available).toBe(17);
  const [saved] = await app
    .get<Database>(DATABASE)
    .select({ sales: count() })
    .from(counterSales)
    .where(eq(counterSales.id, id));
  expect(saved?.sales).toBe(1);
});

it("si se repite una venta con otros platos, avisa y no registra otra", async () => {
  const id = randomUUID();
  await sell(QUICHE, 1, id);

  const response = await sell(QUICHE, 2, id);

  expect(response.status).toBe(409);
  expect((await findCounterDish(QUICHE)).available).toBe(17);
});

it("la web y el mostrador no venden la misma última vianda", async () => {
  await sell(QUICHE, 17);
  const { dailyDishId } = await findCounterDish(QUICHE);
  const buyers = await Promise.all(
    Array.from({ length: 10 }, () =>
      app.get(GuestAccounts).create({ name: "Cliente", role: "customer" }),
    ),
  );
  const order = {
    date: MONDAY,
    pickupTime: "14:00",
    meals: [{ dailyDishId, quantity: 1 }],
  };

  const [web, counter] = await Promise.all([
    Promise.allSettled(
      buyers.map((buyer) => app.get(PurchasesService).create(buyer, { orders: [order] }, NOW)),
    ),
    Promise.all(Array.from({ length: 10 }, () => sell(QUICHE, 1))),
  ]);

  const soldOnWeb = web.filter((result) => result.status === "fulfilled");
  const soldAtCounter = counter.filter((response) => response.ok);
  expect(soldOnWeb.length + soldAtCounter.length).toBe(1);
});

it("el stock no puede bajar de lo reservado más lo vendido", async () => {
  await sell(QUICHE, 3);
  const adminCookie = await enter("admin");
  const menu = (await (await app.request(`menus/${MONDAY}`, { cookie: adminCookie })).json()) as {
    items: { id: string; date: string; dishId: string; price: string; stock: number }[];
  };
  const { dailyDishId } = await findCounterDish(QUICHE);
  const saveWith = (stock: number) =>
    app.request(`menus/${MONDAY}`, {
      method: "PUT",
      cookie: adminCookie,
      body: {
        items: menu.items.map(({ id, date, dishId, price, stock: current }) => ({
          date,
          dishId,
          price,
          stock: id === dailyDishId ? stock : current,
        })),
      },
    });

  expect((await saveWith(4)).status).toBe(409);
  expect((await saveWith(5)).ok).toBe(true);
});

it("un domingo no hay nada para vender", async () => {
  vi.setSystemTime(new Date("2027-01-03T15:00:00Z"));

  expect(await findCounterMenu()).toEqual({ date: "2027-01-03", dishes: [] });
});

it("solo el mostrador vende", async () => {
  const [kitchen, customer] = [await enter("kitchen"), await enter("customer")];

  expect((await app.request("counter-menu", { cookie: kitchen })).status).toBe(403);
  expect(
    (await app.request("counter-sales", { method: "POST", cookie: customer, body: {} })).status,
  ).toBe(403);
});
