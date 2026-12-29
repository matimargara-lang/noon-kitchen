import type { CustomerOrder, FailedRefund } from "@noon-kitchen/contracts";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { PurchasePaymentsService } from "../src/modules/orders/index.js";
import { SimulatedChargesService } from "../src/modules/payments/index.js";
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
const HOUR_LATER = new Date("2026-12-28T16:00:00Z");
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

let app: TestApp;
let customerOrders: CustomerOrders;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("reembolsos");
  customerOrders = await prepareCustomerOrders(app, "reembolsos");
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

/** Desde ahora, el proveedor no puede devolver. Se arregla con `vi.restoreAllMocks()`. */
function breakRefunds(): void {
  vi.spyOn(app.get<PaymentGateway>(PAYMENT_GATEWAY), "refund").mockRejectedValue(
    new Error("Sin saldo."),
  );
}

/** Cancela un pedido de $ 8.000 cuando el proveedor no puede devolver. */
async function cancelWithoutRefund(): Promise<{ order: CustomerOrder; refund: FailedRefund }> {
  const [order] = await customerOrders.buyAndPay();
  breakRefunds();
  await app.request(`orders/${order.id}/cancellation`, {
    method: "POST",
    cookie: app.customerCookie,
  });
  const refund = (await findFailed()).find(({ orderDate }) => orderDate === order.date);
  if (!refund) throw new Error("El reembolso no quedó como fallido.");
  return { order, refund };
}

async function findFailed(): Promise<FailedRefund[]> {
  const response = await app.request("failed-refunds", { cookie: app.adminCookie });
  return (await response.json()) as FailedRefund[];
}

function retry(id: string, cookie = app.adminCookie): Promise<Response> {
  return app.request(`failed-refunds/${id}/retry`, { method: "POST", cookie });
}

async function countSentRefunds(): Promise<number> {
  return app.get<Database>(DATABASE).$count(simulatedRefunds);
}

it("muestra un reembolso fallido, y al reintentarlo el cliente recibe su plata", async () => {
  const { order, refund } = await cancelWithoutRefund();
  expect(refund).toMatchObject({ amount: "8000.00", paidAt: NOW.toISOString() });
  vi.restoreAllMocks();

  expect((await retry(refund.id)).status).toBe(204);

  expect(await findFailed()).toEqual([]);
  expect((await customerOrders.find(order.purchaseId))[0].refund).toEqual({
    amount: "8000.00",
    status: "done",
  });
});

it("si vuelve a fallar, avisa y queda para reintentarlo", async () => {
  const { refund } = await cancelWithoutRefund();

  const response = await retry(refund.id);

  expect(response.status).toBe(409);
  expect(await response.text()).toContain("lo rechazó de nuevo");
  expect(await findFailed()).toContainEqual(refund);
});

it("devuelve una sola vez aunque se reintente varias a la vez y después de hecho", async () => {
  const { refund } = await cancelWithoutRefund();
  vi.restoreAllMocks();
  const before = await countSentRefunds();

  const responses = await Promise.all(Array.from({ length: 5 }, () => retry(refund.id)));
  const again = await retry(refund.id);

  expect([...responses, again].map((response) => response.status)).toEqual(Array(6).fill(204));
  expect(await countSentRefunds()).toBe(before + 1);
});

it("un pago que llegó tarde aparece sin día de pedido", async () => {
  const [{ purchaseId }] = await customerOrders.buy();
  const purchasePayments = app.get(PurchasePaymentsService);
  const { url } = await purchasePayments.start(customerOrders.customerId, purchaseId, NOW);
  await app.get(SimulatedChargesService).approve(url, HOUR_LATER);
  breakRefunds();

  await purchasePayments.settle(purchaseId, HOUR_LATER);

  expect(await findFailed()).toContainEqual({
    id: expect.any(String) as string,
    amount: "16000.00",
    orderDate: null,
    paidAt: HOUR_LATER.toISOString(),
    chargeId: url.slice(url.lastIndexOf("/") + 1),
  });
});

it("el proveedor simulado puede fallar una vez y después devolver", async () => {
  const [order] = await customerOrders.buy();
  const { customerId } = customerOrders;
  const purchasePayments = app.get(PurchasePaymentsService);
  const charges = app.get(SimulatedChargesService);
  const { url } = await purchasePayments.start(customerId, order.purchaseId, NOW);
  await charges.approve(url, NOW);
  await charges.rejectNextRefund(url);
  await purchasePayments.settle(order.purchaseId, NOW);

  await app.request(`orders/${order.id}/cancellation`, {
    method: "POST",
    cookie: app.customerCookie,
  });
  const refund = (await findFailed()).find(({ orderDate }) => orderDate === order.date);

  expect(refund).toBeDefined();
  expect((await retry(refund?.id ?? UNKNOWN_ID)).status).toBe(204);
});

it("solo el administrador ve y reintenta reembolsos", async () => {
  const asCustomer = await app.request("failed-refunds", { cookie: app.customerCookie });

  expect(asCustomer.status).toBe(403);
  expect((await app.request("failed-refunds")).status).toBe(401);
  expect((await retry(UNKNOWN_ID, app.customerCookie)).status).toBe(403);
  expect((await retry(UNKNOWN_ID)).status).toBe(404);
});
