import {
  addDays,
  type MenuDay,
  type PendingPurchase,
  type PickupDay,
  type PickupSettings,
  type WeeklyMenu,
} from "@noon-kitchen/contracts";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { PublicMenuService } from "../src/modules/catalog/menus/public-menu.service.js";
import { users } from "../src/modules/identity/accounts/accounts.schema.js";
import { PickupSlotsService } from "../src/modules/orders/pickup-slots/pickup-slots.service.js";
import { PurchasesService } from "../src/modules/orders/purchases/purchases.service.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { createPhoto, startTestApp, type TestApp } from "./test-app.js";

/** Lunes al mediodía en el local. Fijo, para que los tests no venzan con el calendario. */
const NOW = new Date("2026-12-28T15:00:00Z");
const PAYMENT_MS = 10 * 60_000;

const SETTINGS: PickupSettings = {
  opensAt: "11:30",
  closesAt: "15:00",
  slotMinutes: 15,
  slotCapacity: 4,
};

let app: TestApp;
let saladId: string;
let customerIds: string[];
// Cada test publica su semana.
let nextMonday = "2080-01-01";

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("pedidos");
  const response = await asAdmin("POST", "dishes", {
    name: "Ensalada pedida",
    description: "Casera.",
    allergens: { kind: "none" },
    dietTagIds: [],
    photo: createPhoto(0),
  });
  saladId = ((await response.json()) as { id: string }).id;
  customerIds = await createCustomers(20);
});

beforeEach(async () => {
  vi.setSystemTime(NOW);
  await saveSettings(SETTINGS);
  await saveCounterPercent(30);
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

function asAdmin(method: string, path: string, body?: object): Promise<Response> {
  return app.request(path, { method, body, cookie: app.adminCookie });
}

function saveSettings(settings: PickupSettings): Promise<Response> {
  return asAdmin("PUT", "pickup-settings", settings);
}

function saveCounterPercent(counterPercent: number): Promise<Response> {
  return asAdmin("PUT", "stock-settings", { counterPercent });
}

async function createCustomers(count: number): Promise<string[]> {
  const created = await app
    .get<Database>(DATABASE)
    .insert(users)
    .values(
      Array.from({ length: count }, (_, index) => ({
        name: `Cliente ${index}`,
        email: `cliente.${index}@ejemplo.com`,
      })),
    )
    .returning({ id: users.id });
  return created.map((user) => user.id);
}

interface Meal {
  date: string;
  dailyDishId: string;
}

/** Publica una semana nueva, con el mismo stock el lunes y el martes. */
async function publishWeek(stock: number): Promise<{ monday: Meal; tuesday: Meal }> {
  const monday = nextMonday;
  const tuesday = addDays(monday, 1);
  nextMonday = addDays(monday, 7);
  await asAdmin("PUT", `menus/${monday}`, {
    items: [monday, tuesday].map((date) => ({ date, dishId: saladId, price: "8000", stock })),
  });
  await asAdmin("POST", `menus/${monday}/publish`);
  const menu = (await (await asAdmin("GET", `menus/${monday}`)).json()) as WeeklyMenu;
  const [first, second] = menu.items;
  if (!first || !second) throw new Error("La semana de prueba no se publicó.");
  return {
    monday: { date: monday, dailyDishId: first.id },
    tuesday: { date: tuesday, dailyDishId: second.id },
  };
}

function orderFor({ date, dailyDishId }: Meal, pickupTime = "12:00", quantity = 1) {
  return { date, pickupTime, meals: [{ dailyDishId, quantity }] };
}

function buy(
  customerId: string | undefined,
  ...orders: ReturnType<typeof orderFor>[]
): Promise<PendingPurchase> {
  if (!customerId) throw new Error("Falta el cliente de prueba.");
  return app.get(PurchasesService).create(customerId, { orders }, new Date());
}

async function findAvailable(date: string): Promise<number | undefined> {
  const days: MenuDay[] = await app.get(PublicMenuService).findFrom(date);
  return days[0]?.dishes[0]?.available;
}

async function findSlot(
  date: string,
  time: string,
): Promise<PickupDay["slots"][number] | undefined> {
  const { slots } = await app.get(PickupSlotsService).find(date, new Date());
  return slots.find((slot) => slot.time === time);
}

function succeeded(results: PromiseSettledResult<unknown>[]): number {
  return results.filter((result) => result.status === "fulfilled").length;
}

it("guarda la compra por 10 minutos y descuenta sus viandas y su turno", async () => {
  const { monday, tuesday } = await publishWeek(20);

  const response = await app.request("purchases", {
    method: "POST",
    body: { orders: [orderFor(monday, "12:00", 2), orderFor(tuesday)] },
    cookie: app.customerCookie,
  });

  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({
    total: "24000.00",
    expiresAt: "2026-12-28T15:10:00.000Z",
  });
  expect(await findAvailable(monday.date)).toBe(12);
  expect(await findSlot(monday.date, "12:00")).toEqual({ time: "12:00", placesLeft: 3 });
});

it("vende la última vianda a uno solo, aunque 20 clientes la pidan a la vez", async () => {
  const { monday } = await publishWeek(2);
  // En turnos distintos: así lo único que puede faltar es la vianda.
  const times = ["11:30", "11:45", "12:00", "12:15", "12:30"];

  const results = await Promise.allSettled(
    customerIds.map((id, index) => buy(id, orderFor(monday, times[index % times.length]))),
  );

  expect(succeeded(results)).toBe(1);
  expect(await findAvailable(monday.date)).toBe(0);
});

it("da los 4 lugares de un turno, aunque 20 clientes lo pidan a la vez", async () => {
  const { monday } = await publishWeek(100);

  const results = await Promise.allSettled(customerIds.map((id) => buy(id, orderFor(monday))));

  expect(succeeded(results)).toBe(4);
  expect(await findSlot(monday.date, "12:00")).toEqual({ time: "12:00", placesLeft: 0 });
});

it("no se traba si muchos compran los mismos días en distinto orden", async () => {
  const { monday, tuesday } = await publishWeek(100);
  await saveSettings({ ...SETTINGS, slotCapacity: 50 });

  const results = await Promise.allSettled(
    customerIds.map((id, index) => {
      const orders = [orderFor(monday), orderFor(tuesday)];
      return buy(id, ...(index % 2 === 0 ? orders : orders.reverse()));
    }),
  );

  expect(succeeded(results)).toBe(20);
});

it("no guarda nada si falta una vianda de uno de los días", async () => {
  const { monday, tuesday } = await publishWeek(5);

  await expect(
    buy(customerIds[0], orderFor(monday), orderFor(tuesday, "12:00", 4)),
  ).rejects.toThrow("De «Ensalada pedida» quedan 3 para el martes");

  expect(await findAvailable(monday.date)).toBe(3);
  expect(await findSlot(monday.date, "12:00")).toEqual({ time: "12:00", placesLeft: 4 });
});

it("devuelve las viandas y el turno si pasan los 10 minutos sin pagar", async () => {
  const { monday } = await publishWeek(20);
  await buy(customerIds[0], orderFor(monday));

  vi.setSystemTime(NOW.getTime() + PAYMENT_MS - 1000);
  expect(await findAvailable(monday.date)).toBe(13);

  vi.setSystemTime(NOW.getTime() + PAYMENT_MS);
  expect(await findAvailable(monday.date)).toBe(14);
  expect(await findSlot(monday.date, "12:00")).toEqual({ time: "12:00", placesLeft: 4 });
});

it("suelta la compra sin pagar de un cliente cuando empieza otra", async () => {
  const { monday } = await publishWeek(2);
  await buy(customerIds[0], orderFor(monday, "12:00"));

  await buy(customerIds[0], orderFor(monday, "13:00"));

  expect(await findSlot(monday.date, "12:00")).toEqual({ time: "12:00", placesLeft: 4 });
  expect(await findSlot(monday.date, "13:00")).toEqual({ time: "13:00", placesLeft: 3 });
});

it("toma pedidos para el mismo día hasta las 11", async () => {
  const { monday } = await publishWeek(20);

  vi.setSystemTime(`${monday.date}T14:00:00Z`);
  await expect(buy(customerIds[0], orderFor(monday))).rejects.toThrow("Ya no se toman pedidos");

  vi.setSystemTime(`${monday.date}T13:59:00Z`);
  await expect(buy(customerIds[0], orderFor(monday))).resolves.toBeDefined();
});

it("no vende un plato con otra fecha ni en un día cerrado", async () => {
  const { monday, tuesday } = await publishWeek(20);
  await asAdmin("PUT", `closed-days/${tuesday.date}`, { reason: "Feriado" });

  const withOtherDate = orderFor({ ...monday, date: tuesday.date });
  await expect(buy(customerIds[0], withOtherDate)).rejects.toThrow("ya no se ofrece");
  await expect(buy(customerIds[0], orderFor(tuesday))).rejects.toThrow("ya no se ofrece");
});

it("un cupo nuevo vale para un día con pedidos; un horario nuevo, no", async () => {
  const { monday, tuesday } = await publishWeek(20);
  await buy(customerIds[0], orderFor(monday, "11:45"));

  await saveSettings({ ...SETTINGS, slotMinutes: 30, slotCapacity: 1 });

  expect(await findSlot(monday.date, "11:45")).toEqual({ time: "11:45", placesLeft: 0 });
  expect(await findSlot(tuesday.date, "11:45")).toBeUndefined();
  await expect(buy(customerIds[1], orderFor(monday, "11:45"))).rejects.toThrow("se completó");
  await expect(buy(customerIds[1], orderFor(monday, "12:15"))).resolves.toBeDefined();
});

it("un pedido que venció no deja fijo el horario de ese día", async () => {
  const { monday } = await publishWeek(20);
  await buy(customerIds[0], orderFor(monday, "11:45"));
  await saveSettings({ ...SETTINGS, slotMinutes: 30 });

  vi.setSystemTime(NOW.getTime() + PAYMENT_MS);

  await expect(buy(customerIds[1], orderFor(monday, "11:45"))).rejects.toThrow("no hay un turno");
  await expect(buy(customerIds[1], orderFor(monday, "12:00"))).resolves.toBeDefined();
});

it("no deja bajar el stock por debajo de lo reservado ni sacar un plato con pedidos", async () => {
  const { monday } = await publishWeek(20);
  await buy(customerIds[0], orderFor(monday, "12:00", 3));
  const item = { date: monday.date, dishId: saladId, price: "8000" };
  const other = { ...item, date: addDays(monday.date, 1), stock: 20 };

  const tooLow = await asAdmin("PUT", `menus/${monday.date}`, {
    items: [{ ...item, stock: 2 }, other],
  });
  const removed = await asAdmin("PUT", `menus/${monday.date}`, { items: [other] });
  const lowered = await asAdmin("PUT", `menus/${monday.date}`, {
    items: [{ ...item, stock: 3 }, other],
  });

  expect(tooLow.status).toBe(409);
  expect(await tooLow.text()).toContain("ya se reservaron o vendieron 3");
  expect(removed.status).toBe(409);
  expect(lowered.status).toBe(204);
  expect(await findAvailable(monday.date)).toBe(0);
});

it("solo los clientes compran y ven los turnos", async () => {
  const { monday } = await publishWeek(20);
  const purchase = { method: "POST", body: { orders: [orderFor(monday)] } };

  expect((await app.request("purchases", purchase)).status).toBe(401);
  expect((await app.request("purchases", { ...purchase, cookie: app.adminCookie })).status).toBe(
    403,
  );
  expect((await app.request(`pickup-slots/${monday.date}`)).status).toBe(401);
});

it("guarda la configuración de los turnos y solo se la deja cambiar al administrador", async () => {
  const changed = { opensAt: "12:00", closesAt: "15:30", slotMinutes: 30, slotCapacity: 3 };

  expect((await saveSettings(changed)).status).toBe(204);
  expect(await (await asAdmin("GET", "pickup-settings")).json()).toEqual(changed);

  expect((await saveSettings({ ...SETTINGS, slotMinutes: 20 })).status).toBe(400);
  const asCustomer = await app.request("pickup-settings", {
    method: "PUT",
    body: SETTINGS,
    cookie: app.customerCookie,
  });
  expect(asCustomer.status).toBe(403);
});

it("informa el horario de retiro a cualquiera, sin el cupo ni la duración", async () => {
  await saveSettings({ ...SETTINGS, opensAt: "12:00" });

  const response = await app.request("shop-hours");

  expect(await response.json()).toEqual({ opensAt: "12:00", closesAt: "15:00" });
});

it("vende según el porcentaje del mostrador, y un cambio vale enseguida", async () => {
  const { monday } = await publishWeek(10);
  await buy(customerIds[0], orderFor(monday, "12:00", 5));
  expect(await findAvailable(monday.date)).toBe(2);

  await saveCounterPercent(0);
  expect(await findAvailable(monday.date)).toBe(5);
  await expect(buy(customerIds[1], orderFor(monday, "12:00", 5))).resolves.toBeDefined();
});

it("si sube el porcentaje, deja de vender pero respeta lo ya reservado", async () => {
  const { monday } = await publishWeek(10);
  await buy(customerIds[0], orderFor(monday, "12:00", 5));

  await saveCounterPercent(80);

  expect(await findAvailable(monday.date)).toBe(0);
  await expect(buy(customerIds[1], orderFor(monday))).rejects.toThrow("se agotó");
  expect(await findSlot(monday.date, "12:00")).toEqual({ time: "12:00", placesLeft: 3 });
});

it("solo el administrador cambia el porcentaje, y tiene que ir de 0 a 100", async () => {
  expect((await saveCounterPercent(45)).status).toBe(204);
  expect(await (await asAdmin("GET", "stock-settings")).json()).toEqual({ counterPercent: 45 });

  expect((await saveCounterPercent(101)).status).toBe(400);
  const asCustomer = await app.request("stock-settings", {
    method: "PUT",
    body: { counterPercent: 0 },
    cookie: app.customerCookie,
  });
  expect(asCustomer.status).toBe(403);
});
