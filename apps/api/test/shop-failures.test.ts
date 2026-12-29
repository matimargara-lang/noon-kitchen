import type {
  AffectedOrders,
  CustomerOrder,
  KitchenDay,
  WeeklyMenu,
} from "@noon-kitchen/contracts";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { PublicMenuService } from "../src/modules/catalog/menus/public-menu.service.js";
import {
  CancellationsService,
  KitchenService,
  PickupsService,
  ShopFailuresService,
} from "../src/modules/orders/index.js";
import { MealChoicesService } from "../src/modules/orders/shop-failures/meal-choices.service.js";
import { simulatedRefunds } from "../src/modules/payments/simulated/simulated-charges.schema.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { prepareCustomerOrders, type CustomerOrders } from "./customer-orders.js";
import { createPhoto, startTestApp, type TestApp } from "./test-app.js";

/** Lunes al mediodía en el local. Los pedidos son para 2085: sobra tiempo para elegir. */
const NOW = new Date("2026-12-28T15:00:00Z");
const TARTA = "Tarta de prueba";

let app: TestApp;
let customerOrders: CustomerOrders;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("fallas", {});
  customerOrders = await prepareCustomerOrders(app, "fallas");
});

beforeEach(() => {
  app.sentEmails.length = 0;
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

function at(date: string, time: string): Date {
  return new Date(`${date}T${time}:00-03:00`);
}

/** El plato que ese día se ofrece con ese nombre, como lo ve quien compra. */
async function findOffered(date: string, name: string) {
  const [day] = await app.get(PublicMenuService).findFrom(date);
  return day?.dishes.find((dish) => dish.name === name);
}

async function findOfferedId(date: string, name = TARTA): Promise<string> {
  const dish = await findOffered(date, name);
  if (!dish) throw new Error(`No se ofrece «${name}» el ${date}.`);
  return dish.id;
}

/** Suma un plato a un día ya publicado y devuelve su id en ese día. */
async function offer(date: string, dish: { name: string; price: string; stock?: number }) {
  const cookie = app.adminCookie;
  const created = await app.request("dishes", {
    method: "POST",
    cookie,
    body: {
      name: dish.name,
      description: "Casero.",
      allergens: { kind: "none" },
      dietTagIds: [],
      photo: createPhoto(1),
    },
  });
  const { id: dishId } = (await created.json()) as { id: string };
  const menu = (await (await app.request(`menus/${date}`, { cookie })).json()) as WeeklyMenu;
  const item = { date, dishId, price: dish.price, stock: dish.stock ?? 10 };
  await app.request(`menus/${date}`, {
    method: "PUT",
    cookie,
    body: { items: [...menu.items, item] },
  });
  return findOfferedId(date, dish.name);
}

function markUnavailable(dailyDishId: string, cookie = app.adminCookie): Promise<Response> {
  return app.request(`unavailable-dishes/${dailyDishId}`, { method: "PUT", cookie });
}

/** Compra, paga y marca como no disponible el plato del lunes. */
async function buyAndMiss(): Promise<CustomerOrder> {
  const [{ date, purchaseId }] = await customerOrders.buyAndPay();
  expect((await markUnavailable(await findOfferedId(date))).status).toBe(204);
  return (await customerOrders.find(purchaseId))[0];
}

async function findAgain({ purchaseId }: CustomerOrder): Promise<CustomerOrder> {
  return (await customerOrders.find(purchaseId))[0];
}

function lineOf(order: CustomerOrder): string {
  const [missing] = order.missingMeals;
  if (!missing) throw new Error("Al pedido no le falta ningún plato.");
  return missing.id;
}

function chooseRefund(order: CustomerOrder, cookie = app.customerCookie): Promise<Response> {
  return app.request(`orders/${order.id}/missing-meals/${lineOf(order)}/refund`, {
    method: "POST",
    cookie,
  });
}

function chooseDish(
  order: CustomerOrder,
  dailyDishId: string,
  cookie = app.customerCookie,
): Promise<Response> {
  return app.request(`orders/${order.id}/missing-meals/${lineOf(order)}/replacement`, {
    method: "PUT",
    cookie,
    body: { dailyDishId },
  });
}

async function countSentRefunds(): Promise<number> {
  return app.get<Database>(DATABASE).$count(simulatedRefunds);
}

it("al marcar un plato deja de ofrecerlo, avisa una sola vez y el cliente puede elegir", async () => {
  const [{ date }] = await customerOrders.buyAndPay();
  const dailyDishId = await findOfferedId(date);
  const affected = await app.request(`unavailable-dishes/${dailyDishId}/affected-orders`, {
    cookie: app.adminCookie,
  });
  expect((await affected.json()) as AffectedOrders).toEqual({ orderCount: 1 });

  await markUnavailable(dailyDishId);
  await markUnavailable(dailyDishId);
  await app.runTask("tasks/settle-shop-failures");

  expect(await findOffered(date, TARTA)).toBeUndefined();
  expect(app.sentEmails).toHaveLength(1);
  expect(app.sentEmails[0]).toMatchObject({ to: "ana.fallas@ejemplo.com" });
  expect(app.sentEmails[0]?.text).toContain("1 × Tarta de prueba");
});

it("el que falta no aparece en lo que se retira, y el pedido sigue en pie", async () => {
  const order = await buyAndMiss();

  expect(order).toMatchObject({
    status: "confirmed",
    meals: [],
    missingMeals: [{ name: TARTA, quantity: 1, price: "8000.00" }],
    refund: null,
  });
});

it("si elige el reembolso y era todo lo que llevaba, el pedido se cancela", async () => {
  const order = await buyAndMiss();

  expect((await chooseRefund(order)).status).toBe(204);

  expect(await findAgain(order)).toMatchObject({
    status: "cancelled",
    meals: [{ name: TARTA, quantity: 1 }],
    refund: { amount: "8000.00", status: "done" },
  });
});

it("devuelve una sola vez aunque se pida 10 veces a la vez", async () => {
  const order = await buyAndMiss();
  const before = await countSentRefunds();

  const responses = await Promise.all(Array.from({ length: 10 }, () => chooseRefund(order)));

  expect(responses.map((response) => response.status)).toEqual(Array(10).fill(204));
  expect(await countSentRefunds()).toBe(before + 1);
});

it("si lo cambia por uno más caro, no se le cobra la diferencia", async () => {
  const order = await buyAndMiss();
  const dearer = await offer(order.date, { name: "Lomo", price: "9000" });

  expect((await chooseDish(order, dearer)).status).toBe(204);

  expect(await findAgain(order)).toMatchObject({
    status: "confirmed",
    pickupCode: order.pickupCode,
    meals: [{ name: "Lomo", quantity: 1 }],
    missingMeals: [],
    total: "8000.00",
    refund: null,
  });
  expect((await findOffered(order.date, "Lomo"))?.available).toBe(6);
});

it("si lo cambia por uno más barato se le devuelve la diferencia, y cancelar devuelve solo el resto", async () => {
  const order = await buyAndMiss();
  const cheaper = await offer(order.date, { name: "Sopa", price: "6500.50" });
  await chooseDish(order, cheaper);
  expect(await findAgain(order)).toMatchObject({
    total: "6500.50",
    refund: { amount: "1499.50", status: "done" },
  });

  await app
    .get(CancellationsService)
    .cancel({ userId: customerOrders.customerId, orderId: order.id }, NOW);

  // Entre los dos reembolsos, lo mismo que pagó.
  expect(await findAgain(order)).toMatchObject({
    status: "cancelled",
    refund: { amount: "8000.00", status: "done" },
  });
});

it("no lo cambia por un plato agotado ni por uno de otro día, y el pedido queda igual", async () => {
  const order = await buyAndMiss();
  // Con el 30 % para el mostrador, de una sola vianda la web no puede vender ninguna.
  const soldOut = await offer(order.date, { name: "Último guiso", price: "8000", stock: 1 });
  const [, tuesday] = await customerOrders.find(order.purchaseId);

  expect((await chooseDish(order, soldOut)).status).toBe(409);
  expect((await chooseDish(order, await findOfferedId(tuesday.date))).status).toBe(409);

  expect((await findAgain(order)).missingMeals).toHaveLength(1);
});

it("si no eligió a la hora de cierre se le devuelve solo, y se le avisa", async () => {
  const order = await buyAndMiss();
  const shopFailuresService = app.get(ShopFailuresService);
  app.sentEmails.length = 0;

  await shopFailuresService.settle(at(order.date, "10:59"));
  expect((await findAgain(order)).status).toBe("confirmed");
  await shopFailuresService.settle(at(order.date, "11:00"));
  await shopFailuresService.settle(at(order.date, "11:01"));

  expect(await findAgain(order)).toMatchObject({
    status: "cancelled",
    refund: { amount: "8000.00", status: "done" },
  });
  expect(app.sentEmails.map((email) => email.subject)).toEqual([
    expect.stringContaining("Te devolvemos"),
  ]);
});

it("si le falta uno de dos platos, se devuelve ese y el resto se retira", async () => {
  const [{ date }] = await customerOrders.buyAndPay();
  const second = await offer(date, { name: "Ñoquis", price: "7000" });
  const [order] = await customerOrders.buyAndPay(date);
  await markUnavailable(second);
  const both = await findAgain(order);
  expect(both).toMatchObject({
    meals: [{ name: TARTA }],
    missingMeals: [{ name: "Ñoquis" }],
    total: "15000.00",
  });

  await chooseRefund(both);

  expect(await findAgain(order)).toMatchObject({
    status: "confirmed",
    meals: [{ name: TARTA }],
    missingMeals: [],
    total: "8000.00",
    refund: { amount: "7000.00", status: "done" },
  });
});

it("el cliente puede elegir a cualquier hora mientras no se le haya devuelto", async () => {
  const order = await buyAndMiss();
  const other = await offer(order.date, { name: "Guiso", price: "8000" });
  const meal = { userId: customerOrders.customerId, orderId: order.id, lineId: lineOf(order) };

  await app.get(MealChoicesService).replace(meal, other, at(order.date, "12:30"));

  expect((await findAgain(order)).meals).toEqual([{ name: "Guiso", quantity: 1 }]);
});

it("la cocina no lo prepara ni lo termina, y el mostrador no lo entrega, hasta que el cliente elija", async () => {
  const order = await buyAndMiss();
  const kitchenService = app.get(KitchenService);
  const day: KitchenDay = await kitchenService.findDay(order.date, NOW);

  expect(day.dishes).toEqual([]);
  expect(day.orders).toMatchObject([{ meals: [], missingMeals: [{ name: TARTA, quantity: 1 }] }]);
  await expect(kitchenService.setReady(order.id, true)).rejects.toThrow("Falta que el cliente");
  await expect(
    app.get(PickupsService).deliver(order.pickupCode ?? "", at(order.date, "12:30")),
  ).rejects.toThrow("el cliente no eligió");
});

it("un pedido que ya está listo tiene su comida: no le falta", async () => {
  const [order] = await customerOrders.buyAndPay();
  await app.get(KitchenService).setReady(order.id, true);

  await markUnavailable(await findOfferedId(order.date));

  expect(app.sentEmails).toEqual([]);
  expect(await findAgain(order)).toMatchObject({ meals: [{ name: TARTA }], missingMeals: [] });
});

it("el que terminó de pagar después del aviso también se entera", async () => {
  const [unpaid] = await customerOrders.buy();
  await markUnavailable(await findOfferedId(unpaid.date));
  expect(app.sentEmails).toEqual([]);

  await customerOrders.pay(unpaid.purchaseId);
  await app.runTask("tasks/settle-purchases");
  await app.runTask("tasks/settle-shop-failures");

  expect(app.sentEmails).toHaveLength(1);
});

it("solo el administrador marca platos, y nadie decide por otro cliente", async () => {
  const order = await buyAndMiss();
  const signUp = await app.request("auth/sign-up/email", {
    method: "POST",
    body: { name: "Otra", email: "otra@ejemplo.com", password: "contraseña-de-prueba" },
  });
  const stranger = app.cookieOf(signUp);

  expect((await markUnavailable(lineOf(order), app.customerCookie)).status).toBe(403);
  expect((await chooseRefund(order, stranger)).status).toBe(404);
  expect((await chooseDish(order, lineOf(order), stranger)).status).toBe(404);
  expect((await findAgain(order)).missingMeals).toHaveLength(1);
});

it("no marca un plato de un borrador ni uno que no existe", async () => {
  const menu: WeeklyMenu = {
    monday: "2084-01-03",
    publishedAt: null,
    items: [],
  };
  const [{ date }] = await customerOrders.buyAndPay();
  const cookie = app.adminCookie;
  const { items } = (await (await app.request(`menus/${date}`, { cookie })).json()) as WeeklyMenu;
  const dishId = items[0]?.dishId;
  await app.request(`menus/${menu.monday}`, {
    method: "PUT",
    cookie,
    body: { items: [{ date: menu.monday, dishId, price: "8000", stock: 5 }] },
  });
  const draft = (await (
    await app.request(`menus/${menu.monday}`, { cookie })
  ).json()) as WeeklyMenu;

  expect((await markUnavailable(draft.items[0]?.id ?? "")).status).toBe(409);
  expect((await markUnavailable("00000000-0000-4000-8000-000000000000")).status).toBe(404);
});

it("al cerrar un día cancela, devuelve y avisa, y ese día no se puede reservar", async () => {
  const [{ date, purchaseId }] = await customerOrders.buyAndPay();
  const affected = await app.request(`closed-days/${date}/affected-orders`, {
    cookie: app.adminCookie,
  });
  expect((await affected.json()) as AffectedOrders).toEqual({ orderCount: 1 });

  const response = await app.request(`closed-days/${date}`, {
    method: "PUT",
    cookie: app.adminCookie,
    body: { reason: "Corte de luz" },
  });
  await app.runTask("tasks/settle-shop-failures");

  expect(response.status).toBe(204);
  expect(await customerOrders.find(purchaseId)).toMatchObject([
    { status: "cancelled", refund: { amount: "8000.00", status: "done" } },
    { status: "confirmed", refund: null },
  ]);
  expect(app.sentEmails).toHaveLength(1);
  expect(app.sentEmails[0]?.text).toContain("Corte de luz");
  const [day] = await app.get(PublicMenuService).findFrom(date);
  expect(day).toMatchObject({ closedReason: "Corte de luz", dishes: [] });
});

it("al cerrar un día no toca lo que ya se entregó", async () => {
  const [order] = await customerOrders.buyAndPay();
  await app.get(PickupsService).deliver(order.pickupCode ?? "", at(order.date, "12:30"));

  await app.request(`closed-days/${order.date}`, {
    method: "PUT",
    cookie: app.adminCookie,
    body: { reason: "Corte de luz" },
  });

  expect(await findAgain(order)).toMatchObject({ status: "delivered", refund: null });
  expect(app.sentEmails).toEqual([]);
});
