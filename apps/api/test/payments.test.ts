import {
  addDays,
  type Checkout,
  type CustomerOrder,
  type PendingPurchase,
  type PurchaseDetail,
  type WeeklyMenu,
} from "@noon-kitchen/contracts";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { PublicMenuService } from "../src/modules/catalog/menus/public-menu.service.js";
import { PurchasePaymentsService } from "../src/modules/orders/index.js";
import {
  PAYMENT_GATEWAY,
  type PaymentGateway,
} from "../src/modules/payments/gateway/payment-gateway.js";
import { createPhoto, startTestApp, type TestApp } from "./test-app.js";

/** Lunes al mediodía en el local. Fijo, para que los tests no venzan con el calendario. */
const NOW = new Date("2026-12-28T15:00:00Z");
const PAYMENT_MS = 10 * 60_000;

let app: TestApp;
let dishId: string;
let otherCookie: string;
// Los demás archivos comparten la base: estas semanas, lejanas, solo se usan acá.
let nextMonday = "2085-01-01";

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("pagos");
  const dish = await app.request("dishes", {
    method: "POST",
    body: {
      name: "Tarta pagada",
      description: "Casera.",
      allergens: { kind: "none" },
      dietTagIds: [],
      photo: createPhoto(0),
    },
    cookie: app.adminCookie,
  });
  dishId = ((await dish.json()) as { id: string }).id;
  const signUp = await app.request("auth/sign-up/email", {
    method: "POST",
    body: { name: "Otra", email: "otra.pagos@ejemplo.com", password: "contraseña-de-prueba" },
  });
  otherCookie = app.cookieOf(signUp);
});

beforeEach(() => {
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

interface Meal {
  date: string;
  dailyDishId: string;
}

/** Publica una semana nueva. Con 10 de stock, la web vende 7: el resto es del mostrador. */
async function publishWeek(stock = 10): Promise<{ monday: Meal; tuesday: Meal }> {
  const monday = nextMonday;
  const tuesday = addDays(monday, 1);
  nextMonday = addDays(monday, 7);
  const cookie = app.adminCookie;
  await app.request(`menus/${monday}`, {
    method: "PUT",
    body: { items: [monday, tuesday].map((date) => ({ date, dishId, price: "8000", stock })) },
    cookie,
  });
  await app.request(`menus/${monday}/publish`, { method: "POST", cookie });
  const menu = (await (await app.request(`menus/${monday}`, { cookie })).json()) as WeeklyMenu;
  const [first, second] = menu.items;
  if (!first || !second) throw new Error("La semana de prueba no se publicó.");
  return {
    monday: { date: monday, dailyDishId: first.id },
    tuesday: { date: tuesday, dailyDishId: second.id },
  };
}

function requestPurchase(cookie: string, meals: Meal[]): Promise<Response> {
  const orders = meals.map(({ date, dailyDishId }) => ({
    date,
    pickupTime: "12:00",
    meals: [{ dailyDishId, quantity: 1 }],
  }));
  return app.request("purchases", { method: "POST", body: { orders }, cookie });
}

async function buy(...meals: Meal[]): Promise<string> {
  const response = await requestPurchase(app.customerCookie, meals);
  expect(response.status).toBe(201);
  return ((await response.json()) as PendingPurchase).id;
}

function requestPayment(purchaseId: string, cookie = app.customerCookie): Promise<Response> {
  return app.request(`purchases/${purchaseId}/payment`, { method: "POST", cookie });
}

/** Abre el pago y devuelve el id del cobro, que es el final de la dirección. */
async function openCheckout(purchaseId: string): Promise<string> {
  const { url } = (await (await requestPayment(purchaseId)).json()) as Checkout;
  return url.slice(url.lastIndexOf("/") + 1);
}

function decide(chargeId: string, status: "approved" | "rejected"): Promise<Response> {
  return app.request(`simulated-charges/${chargeId}/decision`, {
    method: "PUT",
    body: { status },
    cookie: app.customerCookie,
  });
}

async function findPurchase(purchaseId: string): Promise<PurchaseDetail> {
  const response = await app.request(`purchases/${purchaseId}`, { cookie: app.customerCookie });
  expect(response.status).toBe(200);
  return (await response.json()) as PurchaseDetail;
}

async function findOrders(): Promise<CustomerOrder[]> {
  return (await (
    await app.request("orders", { cookie: app.customerCookie })
  ).json()) as CustomerOrder[];
}

async function findAvailable(date: string): Promise<number | undefined> {
  return (await app.get(PublicMenuService).findFrom(date))[0]?.dishes[0]?.available;
}

function runTask(): Promise<void> {
  return app.get(PurchasePaymentsService).settlePending(new Date());
}

it("confirma cada pedido con su código cuando el pago se acredita", async () => {
  const { monday, tuesday } = await publishWeek();
  const purchaseId = await buy(monday, tuesday);

  await decide(await openCheckout(purchaseId), "approved");

  const purchase = await findPurchase(purchaseId);
  expect(purchase).toMatchObject({ status: "paid", total: "16000.00", refund: null });
  expect(purchase.orders).toMatchObject([
    { date: monday.date, status: "confirmed", meals: [{ name: "Tarta pagada", quantity: 1 }] },
    { date: tuesday.date, status: "confirmed" },
  ]);
  const codes = purchase.orders.map((order) => order.pickupCode);
  expect(codes[0]).toMatch(/^[2-9B-DF-HJ-KM-NP-TV-Z]{6}$/);
  expect(codes[1]).not.toBe(codes[0]);

  vi.setSystemTime(NOW.getTime() + PAYMENT_MS);
  expect(await findAvailable(monday.date)).toBe(6);
});

it("no confirma un pago rechazado y deja probar de nuevo antes de que venza", async () => {
  const { monday } = await publishWeek();
  const purchaseId = await buy(monday);
  const rejectedCharge = await openCheckout(purchaseId);
  await decide(rejectedCharge, "rejected");

  expect(await findPurchase(purchaseId)).toMatchObject({
    status: "pending_payment",
    wasRejected: true,
    orders: [{ status: "pending_payment", pickupCode: null }],
  });

  const newCharge = await openCheckout(purchaseId);
  expect(newCharge).not.toBe(rejectedCharge);
  await decide(newCharge, "approved");
  expect(await findPurchase(purchaseId)).toMatchObject({ status: "paid", wasRejected: false });
});

it("abre un solo cobro aunque se toque pagar muchas veces a la vez", async () => {
  const { monday } = await publishWeek();
  const purchaseId = await buy(monday);

  const charges = await Promise.all(Array.from({ length: 10 }, () => openCheckout(purchaseId)));

  expect(new Set(charges).size).toBe(1);
});

it("vence la compra sin pagar y ya no deja pagarla", async () => {
  const { monday } = await publishWeek();
  const purchaseId = await buy(monday);
  await openCheckout(purchaseId);

  vi.setSystemTime(NOW.getTime() + PAYMENT_MS);

  expect(await findPurchase(purchaseId)).toMatchObject({
    status: "expired",
    refund: null,
    orders: [{ status: "cancelled" }],
  });
  const response = await requestPayment(purchaseId);
  expect(response.status).toBe(409);
  expect(await response.text()).toContain("Se venció el plazo");
});

it("devuelve entero un pago que se acredita tarde", async () => {
  const { monday } = await publishWeek();
  const purchaseId = await buy(monday);
  const charge = await openCheckout(purchaseId);
  const refund = vi.spyOn(app.get<PaymentGateway>(PAYMENT_GATEWAY), "refund");

  vi.setSystemTime(NOW.getTime() + PAYMENT_MS + 1000);
  await runTask();
  await decide(charge, "approved");
  await runTask();
  await runTask();

  expect(await findPurchase(purchaseId)).toMatchObject({
    status: "expired",
    refund: "done",
    orders: [{ status: "cancelled", pickupCode: null }],
  });
  expect(refund).toHaveBeenCalledTimes(1);
  expect(refund).toHaveBeenCalledWith(
    expect.objectContaining({ externalId: charge, amount: "8000.00" }),
  );
});

it("confirma un pago hecho a tiempo aunque nos enteremos después de vencer", async () => {
  const { monday } = await publishWeek();
  const purchaseId = await buy(monday);
  const charge = await openCheckout(purchaseId);
  vi.setSystemTime(NOW.getTime() + PAYMENT_MS - 1000);
  await decide(charge, "approved");

  vi.setSystemTime(NOW.getTime() + PAYMENT_MS + 60_000);
  await runTask();

  expect(await findPurchase(purchaseId)).toMatchObject({ status: "paid", refund: null });
});

it("pregunta si se pagó antes de venderle a otro una vianda vencida", async () => {
  // Con 1 para la web: 2 de stock, menos 1 del mostrador.
  const { monday } = await publishWeek(2);
  const purchaseId = await buy(monday);
  const charge = await openCheckout(purchaseId);
  vi.setSystemTime(NOW.getTime() + PAYMENT_MS - 1000);
  await decide(charge, "approved");
  vi.setSystemTime(NOW.getTime() + PAYMENT_MS + 1000);

  const response = await requestPurchase(otherCookie, [monday]);

  expect(response.status).toBe(409);
  expect(await response.text()).toContain("se agotó");
  expect(await findPurchase(purchaseId)).toMatchObject({ status: "paid" });
});

it("no vende una vianda vencida si el proveedor no responde", async () => {
  const { monday } = await publishWeek(2);
  const purchaseId = await buy(monday);
  await openCheckout(purchaseId);
  vi.setSystemTime(NOW.getTime() + PAYMENT_MS + 1000);
  vi.spyOn(app.get<PaymentGateway>(PAYMENT_GATEWAY), "findResult").mockRejectedValue(
    new Error("Sin conexión."),
  );

  expect((await requestPurchase(otherCookie, [monday])).status).toBe(500);
});

it("da los mismos códigos aunque el resultado se procese muchas veces a la vez", async () => {
  const { monday } = await publishWeek();
  const purchaseId = await buy(monday);
  await decide(await openCheckout(purchaseId), "approved");
  const refund = vi.spyOn(app.get<PaymentGateway>(PAYMENT_GATEWAY), "refund");

  const purchases = await Promise.all(Array.from({ length: 10 }, () => findPurchase(purchaseId)));

  expect(new Set(purchases.map((purchase) => purchase.orders[0]?.pickupCode)).size).toBe(1);
  expect(purchases[0]?.status).toBe("paid");
  expect(refund).not.toHaveBeenCalled();
});

it("devuelve el pago de una compra que el cliente reemplazó por otra", async () => {
  const { monday, tuesday } = await publishWeek();
  const replacedId = await buy(monday);
  const charge = await openCheckout(replacedId);
  await buy(tuesday);

  await decide(charge, "approved");
  await runTask();

  expect(await findPurchase(replacedId)).toMatchObject({ status: "expired", refund: "done" });
});

it("un reembolso que falla queda anotado y no frena los demás", async () => {
  const { monday } = await publishWeek();
  const purchaseId = await buy(monday);
  const charge = await openCheckout(purchaseId);
  vi.setSystemTime(NOW.getTime() + PAYMENT_MS + 1000);
  await decide(charge, "approved");
  vi.spyOn(app.get<PaymentGateway>(PAYMENT_GATEWAY), "refund").mockRejectedValue(
    new Error("Sin saldo."),
  );

  await runTask();

  expect(await findPurchase(purchaseId)).toMatchObject({ status: "expired", refund: "pending" });
});

it("un cliente no ve ni paga las compras de otro", async () => {
  const { monday } = await publishWeek();
  const purchaseId = await buy(monday);

  expect((await app.request(`purchases/${purchaseId}`, { cookie: otherCookie })).status).toBe(404);
  expect((await requestPayment(purchaseId, otherCookie)).status).toBe(404);
  expect(await (await app.request("orders", { cookie: otherCookie })).json()).toEqual([]);
  expect((await app.request(`purchases/${purchaseId}`)).status).toBe(401);
  expect((await app.request("orders", { cookie: app.adminCookie })).status).toBe(403);
});

it("muestra los pedidos pagados y el que espera el pago, pero no los vencidos", async () => {
  const { monday, tuesday } = await publishWeek();
  const paidId = await buy(monday);
  await decide(await openCheckout(paidId), "approved");
  const pendingId = await buy(tuesday);

  const statusOf = (orders: CustomerOrder[], purchaseId: string) =>
    orders.find((order) => order.purchaseId === purchaseId)?.status;
  const orders = await findOrders();
  expect(statusOf(orders, paidId)).toBe("confirmed");
  expect(statusOf(orders, pendingId)).toBe("pending_payment");

  vi.setSystemTime(NOW.getTime() + PAYMENT_MS);
  const later = await findOrders();
  expect(statusOf(later, paidId)).toBe("confirmed");
  expect(statusOf(later, pendingId)).toBeUndefined();
});

it("un pago simulado se resuelve una sola vez", async () => {
  const { monday } = await publishWeek();
  const charge = await openCheckout(await buy(monday));

  expect((await decide(charge, "rejected")).status).toBe(204);
  expect((await decide(charge, "approved")).status).toBe(409);
});
