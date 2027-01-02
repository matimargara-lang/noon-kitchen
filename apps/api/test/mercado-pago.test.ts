import type { PurchaseDetail } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { prepareCustomerOrders, type CustomerOrders } from "./customer-orders.js";
import { sendNotice, startFakeMercadoPago, type FakeMercadoPago } from "./fake-mercado-pago.js";
import { startTestApp, type TestApp } from "./test-app.js";

const NOW = new Date("2026-12-28T15:00:00Z");
const PAYMENT_MS = 10 * 60_000;

let app: TestApp;
let mercadoPago: FakeMercadoPago;
let customerOrders: CustomerOrders;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  mercadoPago = await startFakeMercadoPago();
  app = await startTestApp("mercado_pago", {
    paymentGateway: mercadoPago.gateway,
    // Mercado Pago no vuelve a una dirección sin https.
    webUrl: "https://viandas.example",
  });
  customerOrders = await prepareCustomerOrders(app, "mercado_pago");
});

beforeEach(() => {
  vi.setSystemTime(NOW);
  mercadoPago.setIsDown(false);
  mercadoPago.setHasBalance(true);
});

afterAll(async () => {
  await app.close();
  mercadoPago.close();
  vi.useRealTimers();
});

/** Compra dos días y abre el pago. Devuelve la compra y la referencia con la que se cobra. */
async function openCheckout(): Promise<{ purchaseId: string; reference: string }> {
  const [{ purchaseId }] = await customerOrders.buy();
  const response = await app.request(`purchases/${purchaseId}/payment`, {
    method: "POST",
    cookie: app.customerCookie,
  });
  expect(response.status).toBe(201);
  const reference = mercadoPago.preferences.at(-1)?.external_reference;
  if (reference === undefined) throw new Error("No se preparó ningún cobro.");
  expect(await response.json()).toEqual({ url: `https://mercadopago.example/${reference}` });
  return { purchaseId, reference };
}

async function findPurchase(purchaseId: string): Promise<PurchaseDetail> {
  const response = await app.request(`purchases/${purchaseId}`, { cookie: app.customerCookie });
  return (await response.json()) as PurchaseDetail;
}

/** El estado guardado, sin consultarle nada a Mercado Pago. */
async function findStoredStatus(purchaseId: string): Promise<string | undefined> {
  mercadoPago.setIsDown(true);
  const response = await app.request("orders", { cookie: app.customerCookie });
  mercadoPago.setIsDown(false);
  const orders = (await response.json()) as { purchaseId: string; status: string }[];
  return orders.find((order) => order.purchaseId === purchaseId)?.status;
}

it("prepara un cobro por el total, que vence con la compra y vuelve a ella", async () => {
  const { purchaseId } = await openCheckout();

  const url = `https://viandas.example/compra/${purchaseId}`;
  expect(mercadoPago.preferences.at(-1)).toMatchObject({
    items: [{ quantity: 1, unit_price: 16000 }],
    back_urls: { success: url, pending: url, failure: url },
    expiration_date_to: "2026-12-28T15:10:00.000+00:00",
  });
});

it("un aviso firmado confirma los pedidos, aunque el cliente no vuelva a la web", async () => {
  const { purchaseId, reference } = await openCheckout();
  const paymentId = mercadoPago.pay(reference, "approved");

  expect((await sendNotice(app, paymentId)).status).toBe(200);

  expect(await findStoredStatus(purchaseId)).toBe("confirmed");
});

it("el mismo aviso 10 veces a la vez confirma una sola", async () => {
  const { purchaseId, reference } = await openCheckout();
  const paymentId = mercadoPago.pay(reference, "approved");
  const refundCount = mercadoPago.refunds.size;

  const responses = await Promise.all(Array.from({ length: 10 }, () => sendNotice(app, paymentId)));

  expect(responses.map((response) => response.status)).toEqual(Array(10).fill(200));
  expect(await findPurchase(purchaseId)).toMatchObject({ status: "paid", refund: null });
  expect(mercadoPago.refunds.size).toBe(refundCount);
});

it("rechaza un aviso con otra firma o sin ella", async () => {
  const { purchaseId, reference } = await openCheckout();
  const paymentId = mercadoPago.pay(reference, "rejected");

  expect((await sendNotice(app, paymentId, { secret: "otra" })).status).toBe(401);
  expect((await app.request("payment-notices", { method: "POST", body: {} })).status).toBe(401);
  expect(await findPurchase(purchaseId)).toMatchObject({ status: "pending_payment" });
});

it("un aviso auténtico no alcanza: vale lo que responde Mercado Pago", async () => {
  const { purchaseId, reference } = await openCheckout();

  await sendNotice(app, mercadoPago.pay(reference, "rejected"));

  expect(await findPurchase(purchaseId)).toMatchObject({ status: "pending_payment" });
});

it("después de un rechazo se puede pagar con otra tarjeta en el mismo enlace", async () => {
  const { purchaseId, reference } = await openCheckout();
  await sendNotice(app, mercadoPago.pay(reference, "rejected"));

  await sendNotice(app, mercadoPago.pay(reference, "approved"));

  expect(await findPurchase(purchaseId)).toMatchObject({ status: "paid" });
});

it("ignora avisos de otra cosa y de cobros hechos por fuera de la aplicación", async () => {
  const foreignPayment = mercadoPago.pay("venta-por-telefono", "approved");

  expect((await sendNotice(app, foreignPayment)).status).toBe(200);
  expect((await sendNotice(app, "123", { type: "merchant_order" })).status).toBe(200);
});

it("si no puede consultar el pago responde con un error, para que vuelvan a avisar", async () => {
  const { purchaseId, reference } = await openCheckout();
  const paymentId = mercadoPago.pay(reference, "approved");
  mercadoPago.setIsDown(true);
  expect((await sendNotice(app, paymentId)).status).toBe(500);

  mercadoPago.setIsDown(false);
  await sendNotice(app, paymentId);

  expect(await findPurchase(purchaseId)).toMatchObject({ status: "paid" });
});

it("si el aviso no llega nunca, la tarea confirma igual", async () => {
  const { purchaseId, reference } = await openCheckout();
  mercadoPago.pay(reference, "approved");

  await app.runTask("tasks/settle-purchases");

  expect(await findStoredStatus(purchaseId)).toBe("confirmed");
});

it("devuelve entero un pago que se acredita tarde", async () => {
  const { purchaseId, reference } = await openCheckout();
  vi.setSystemTime(NOW.getTime() + PAYMENT_MS + 1000);
  const paymentId = mercadoPago.pay(reference, "approved");

  await sendNotice(app, paymentId);

  expect(await findPurchase(purchaseId)).toMatchObject({ status: "expired", refund: "done" });
  expect([...mercadoPago.refunds.values()].at(-1)).toEqual({ paymentId, amount: 16000 });
});

it("al cancelar un día devuelve solo ese, y sin saldo queda para reintentar", async () => {
  const { purchaseId, reference } = await openCheckout();
  const paymentId = mercadoPago.pay(reference, "approved");
  const [monday] = await customerOrders.find(purchaseId);
  mercadoPago.setHasBalance(false);
  const refundCount = mercadoPago.refunds.size;

  const { customerCookie: cookie } = app;
  await app.request(`orders/${monday.id}/cancellation`, { method: "POST", cookie });
  expect(mercadoPago.refunds.size).toBe(refundCount);

  mercadoPago.setHasBalance(true);
  const failed = (await (
    await app.request("failed-refunds", { cookie: app.adminCookie })
  ).json()) as { id: string; chargeId: string }[];
  const refund = failed.find(({ chargeId }) => chargeId === paymentId);
  await app.request(`failed-refunds/${refund?.id}/retry`, {
    method: "POST",
    cookie: app.adminCookie,
  });

  expect(mercadoPago.refunds.size).toBe(refundCount + 1);
  expect(mercadoPago.refunds.get(refund?.id ?? "")).toEqual({ paymentId, amount: 8000 });
});
