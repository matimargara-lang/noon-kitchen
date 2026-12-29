import type { CustomerOrder } from "@noon-kitchen/contracts";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { PublicMenuService } from "../src/modules/catalog/menus/public-menu.service.js";
import { CancellationsService } from "../src/modules/orders/order-changes/cancellations.service.js";
import { KitchenService } from "../src/modules/orders/index.js";
import { PickupSlotsService } from "../src/modules/orders/pickup-slots/pickup-slots.service.js";
import {
  PAYMENT_GATEWAY,
  type PaymentGateway,
} from "../src/modules/payments/gateway/payment-gateway.js";
import { simulatedRefunds } from "../src/modules/payments/simulated/simulated-charges.schema.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { prepareCustomerOrders, type CustomerOrders } from "./customer-orders.js";
import { startTestApp, type TestApp } from "./test-app.js";

/** Lunes al mediodía en el local. Fijo, para que los tests no venzan con el calendario. */
const NOW = new Date("2026-12-28T15:00:00Z");

let app: TestApp;
let customerOrders: CustomerOrders;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("cancelaciones");
  customerOrders = await prepareCustomerOrders(app, "cancelaciones");
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

function requestCancellation(orderId: string, cookie = app.customerCookie): Promise<Response> {
  return app.request(`orders/${orderId}/cancellation`, { method: "POST", cookie });
}

/** Cancela a una hora del día del pedido. Va directo al servicio: la sesión no dura tantos años. */
function cancelAt({ id, date }: CustomerOrder, time: string): Promise<void> {
  return app
    .get(CancellationsService)
    .cancel(
      { userId: customerOrders.customerId, orderId: id },
      new Date(`${date}T${time}:00-03:00`),
    );
}

/** Lo que el proveedor simulado devolvió en total, por cualquier compra. */
async function findSentRefunds(): Promise<string[]> {
  const rows = await app.get<Database>(DATABASE).select().from(simulatedRefunds);
  return rows.map((refund) => refund.amount);
}

it("cancela en término un día de varios y devuelve solo ese", async () => {
  const [monday, tuesday] = await customerOrders.buyAndPay();

  await cancelAt(monday, "10:30");

  expect(await customerOrders.find(monday.purchaseId)).toMatchObject([
    { status: "cancelled", total: "8000.00", refund: { amount: "8000.00", status: "done" } },
    { status: "confirmed", refund: null, pickupCode: tuesday.pickupCode },
  ]);
});

it("deja libres las viandas y el turno de un pedido cancelado", async () => {
  const [{ id, date }] = await customerOrders.buyAndPay();
  const findFree = async () => {
    const [day] = await app.get(PublicMenuService).findFrom(date);
    const { slots } = await app.get(PickupSlotsService).find(date, NOW);
    return {
      meals: day?.dishes[0]?.available,
      places: slots.find((slot) => slot.time === "12:00")?.placesLeft,
    };
  };
  expect(await findFree()).toEqual({ meals: 6, places: 3 });

  expect((await requestCancellation(id)).status).toBe(204);

  expect(await findFree()).toEqual({ meals: 7, places: 4 });
});

it("fuera de término no cancela ni devuelve, y el pedido se puede retirar", async () => {
  const [monday] = await customerOrders.buyAndPay();

  await expect(cancelAt(monday, "11:30")).rejects.toThrow(
    "Se podía cambiar o cancelar hasta el lunes",
  );

  expect((await customerOrders.find(monday.purchaseId))[0]).toMatchObject({
    status: "confirmed",
    refund: null,
  });
});

it("si el proveedor no puede devolver, el pedido queda cancelado igual", async () => {
  const [{ id, purchaseId }] = await customerOrders.buyAndPay();
  vi.spyOn(app.get<PaymentGateway>(PAYMENT_GATEWAY), "refund").mockRejectedValue(
    new Error("Sin saldo."),
  );

  expect((await requestCancellation(id)).status).toBe(204);

  expect((await customerOrders.find(purchaseId))[0]).toMatchObject({
    status: "cancelled",
    refund: { amount: "8000.00", status: "pending" },
  });
});

it("devuelve una sola vez aunque se cancele 10 veces a la vez", async () => {
  const [{ id }] = await customerOrders.buyAndPay();
  const before = await findSentRefunds();

  const responses = await Promise.all(Array.from({ length: 10 }, () => requestCancellation(id)));

  expect(responses.map((response) => response.status)).toEqual(Array(10).fill(204));
  expect(await findSentRefunds()).toHaveLength(before.length + 1);
});

it("devuelve los dos días por separado si se cancelan los dos", async () => {
  const [monday, tuesday] = await customerOrders.buyAndPay();

  await requestCancellation(monday.id);
  await requestCancellation(tuesday.id);

  const orders = await customerOrders.find(monday.purchaseId);
  expect(orders.map((order) => order.refund)).toEqual([
    { amount: "8000.00", status: "done" },
    { amount: "8000.00", status: "done" },
  ]);
});

it("la cocina ya no puede marcar como listo un pedido cancelado", async () => {
  const [{ id }] = await customerOrders.buyAndPay();
  await requestCancellation(id);

  await expect(app.get(KitchenService).setReady(id, true)).rejects.toThrow("se canceló");
});

it("no cancela un pedido sin pagar", async () => {
  const [{ id }] = await customerOrders.buy();

  expect((await requestCancellation(id)).status).toBe(409);
});

it("un cliente no cancela los pedidos de otro", async () => {
  const [{ id, purchaseId }] = await customerOrders.buyAndPay();
  const signUp = await app.request("auth/sign-up/email", {
    method: "POST",
    body: { name: "Otra", email: "otra@ejemplo.com", password: "contraseña-de-prueba" },
  });

  expect((await requestCancellation(id, app.cookieOf(signUp))).status).toBe(404);
  expect((await requestCancellation(id, app.adminCookie)).status).toBe(403);
  expect((await requestCancellation(id, "")).status).toBe(401);
  expect((await customerOrders.find(purchaseId))[0].status).toBe("confirmed");
});

it("el proveedor simulado no devuelve más de lo que cobró", async () => {
  const [monday, tuesday] = await customerOrders.buyAndPay();
  const gateway = app.get<PaymentGateway>(PAYMENT_GATEWAY);
  const refund = vi.spyOn(gateway, "refund");
  await requestCancellation(monday.id);
  const request = refund.mock.lastCall?.[0];
  if (!request) throw new Error("No se pidió el reembolso.");
  // Se cobraron $ 16.000 y ya se devolvieron $ 8.000.
  const tooMuch = { ...request, reference: tuesday.id, amount: "8000.01" };

  await expect(gateway.refund(tooMuch)).rejects.toThrow("más de lo que se cobró");
});
