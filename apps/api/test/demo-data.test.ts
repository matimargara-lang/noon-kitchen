import {
  getShopDate,
  isOpenForOrders,
  type Dish,
  type FailedRefund,
  type MenuDay,
  type PickupDay,
} from "@noon-kitchen/contracts";
import { count } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { PublicMenuService } from "../src/modules/catalog/menus/public-menu.service.js";
import { DemoDataService } from "../src/modules/demo/sample-data/demo-data.service.js";
import { orders } from "../src/modules/orders/purchases/purchases.schema.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { createPhoto, startTestApp, type TestApp } from "./test-app.js";

/** Lunes a las 9 en el local: todavía se puede reservar para hoy. */
const MONDAY_MORNING = new Date("2026-12-28T12:00:00Z");
const DISH_NAMES = [
  "Bowl de vegetales y edamame",
  "Ensalada César con pollo",
  "Merluza rebozada con puré",
  "Pollo al horno con papas",
  "Tarta de verdura",
  "Wok de fideos con maní",
];

let app: TestApp;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: MONDAY_MORNING });
  app = await startTestApp("demo-datos", { isDemo: true });
});

beforeEach(async () => {
  await resetAt(MONDAY_MORNING);
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

async function resetAt(now: Date): Promise<void> {
  vi.setSystemTime(now);
  await app.get(DemoDataService).reset(now);
}

async function enter(role: string): Promise<string> {
  return app.cookieOf(await app.request("demo/session", { method: "POST", body: { role } }));
}

async function read<Content>(path: string, cookie?: string): Promise<Content> {
  return (await (await app.request(path, { cookie })).json()) as Content;
}

function findMenu(now: Date): Promise<MenuDay[]> {
  return app.get(PublicMenuService).findFrom(getShopDate(now));
}

it("borra las cuentas y los platos de los visitantes, y vuelve a la configuración inicial", async () => {
  const visitor = await enter("admin");
  const created = await app.request("dishes", {
    method: "POST",
    cookie: visitor,
    body: {
      name: "Plato de un visitante",
      description: "Casero.",
      allergens: { kind: "none" },
      dietTagIds: [],
      photo: createPhoto(0),
    },
  });
  const changed = await app.request("stock-settings", {
    method: "PUT",
    cookie: visitor,
    body: { counterPercent: 90 },
  });
  expect([created.status, changed.ok]).toEqual([201, true]);

  await resetAt(MONDAY_MORNING);

  expect(await read("auth/get-session", visitor)).toBeNull();
  const admin = await enter("admin");
  const dishes = await read<Dish[]>("dishes", admin);
  expect(dishes.map((dish) => dish.name).toSorted()).toEqual(DISH_NAMES.toSorted());
  expect(await read("stock-settings", admin)).toEqual({ counterPercent: 30 });
});

it("si la llaman dos veces a la vez, los datos quedan cargados una sola", async () => {
  const demoDataService = app.get(DemoDataService);

  await Promise.all([demoDataService.reset(MONDAY_MORNING), demoDataService.reset(MONDAY_MORNING)]);

  const dishes = await read<Dish[]>("dishes", await enter("admin"));
  expect(dishes.map((dish) => dish.name).toSorted()).toEqual(DISH_NAMES.toSorted());
});

it.each([
  ["un lunes a la mañana", MONDAY_MORNING],
  ["un viernes después del cierre", new Date("2027-01-01T18:00:00Z")],
  ["un domingo", new Date("2027-01-03T15:00:00Z")],
])("deja días para reservar %s", async (_, now) => {
  await resetAt(now);

  const menu = await findMenu(now);

  const openDays = menu.filter(
    (day) => day.closedReason === null && isOpenForOrders(day.date, now),
  );
  expect(openDays.length).toBeGreaterThanOrEqual(4);
});

it("deja pedidos en todos los estados", async () => {
  const rows = await app
    .get<Database>(DATABASE)
    .select({ status: orders.status, orderCount: count() })
    .from(orders)
    .groupBy(orders.status)
    .orderBy(orders.status);

  expect(rows).toEqual([
    { status: "cancelled", orderCount: 4 },
    { status: "confirmed", orderCount: 9 },
    { status: "delivered", orderCount: 2 },
    { status: "not_picked_up", orderCount: 1 },
    { status: "pending_payment", orderCount: 1 },
    { status: "ready", orderCount: 2 },
  ]);
});

it("el primer día tiene un plato agotado, una última vianda y un turno completo", async () => {
  const [monday] = await findMenu(MONDAY_MORNING);
  const { slots } = await read<PickupDay>("pickup-slots/2026-12-28", await enter("customer"));

  expect(
    Object.fromEntries((monday?.dishes ?? []).map((dish) => [dish.name, dish.available])),
  ).toEqual({
    "Bowl de vegetales y edamame": 1,
    "Pollo al horno con papas": 0,
    "Tarta de verdura": 12,
  });
  expect(slots.filter((slot) => slot.placesLeft === 0)).toEqual([{ time: "12:30", placesLeft: 0 }]);
});

it("deja reembolsos fallidos, y el administrador los puede reintentar", async () => {
  const admin = await enter("admin");
  const refunds = await read<FailedRefund[]>("failed-refunds", admin);
  expect(refunds.map(({ orderDate }) => orderDate).toSorted()).toEqual([
    "2026-12-30",
    "2026-12-31",
    null,
  ]);

  for (const { id } of refunds) {
    const path = `failed-refunds/${id}/retry`;
    expect((await app.request(path, { method: "POST", cookie: admin })).status).toBe(204);
  }

  expect(await read("failed-refunds", admin)).toEqual([]);
});
