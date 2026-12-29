import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { and, eq } from "drizzle-orm";
import { EMAIL_SENDER, type EmailSender } from "../src/modules/notifications/index.js";
import { PickupTimeService } from "../src/modules/orders/order-changes/pickup-time.service.js";
import { orders, purchases } from "../src/modules/orders/purchases/purchases.schema.js";
import { CancellationsService, RemindersService } from "../src/modules/orders/index.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { prepareCustomerOrders, type CustomerOrders } from "./customer-orders.js";
import { startTestApp, type TestApp } from "./test-app.js";

/** Los pedidos son para un lunes y un martes de 2085, a las 12:00. */
const NOW = new Date("2026-12-28T15:00:00Z");

let app: TestApp;
let customerOrders: CustomerOrders;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("recordatorios");
  customerOrders = await prepareCustomerOrders(app, "recordatorios");
});

beforeEach(() => {
  app.sentEmails.length = 0;
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

function remindAt(date: string, time: string): Promise<void> {
  return app.get(RemindersService).sendDue(new Date(`${date}T${time}:00-03:00`));
}

it("avisa una hora antes, con el código y lo que lleva", async () => {
  const [{ date, pickupCode }] = await customerOrders.buyAndPay();

  await remindAt(date, "10:59");
  expect(app.sentEmails).toEqual([]);
  await remindAt(date, "11:00");

  expect(app.sentEmails).toHaveLength(1);
  const [email] = app.sentEmails;
  expect(email).toMatchObject({
    to: "ana.recordatorios@ejemplo.com",
    subject: "Hoy retirás tu pedido a las 12:00",
  });
  expect(email?.text).toContain(pickupCode);
  expect(email?.text).toContain("1 × Tarta de prueba");
  expect(email?.text).toContain("hasta las 15:00");
});

it("avisa una sola vez, aunque la tarea corra de nuevo o dos veces a la vez", async () => {
  const [{ date }] = await customerOrders.buyAndPay();

  await Promise.all([remindAt(date, "11:15"), remindAt(date, "11:15")]);
  await remindAt(date, "11:30");

  expect(app.sentEmails).toHaveLength(1);
});

it("no avisa si se compró con menos de una hora", async () => {
  const [{ date, purchaseId }] = await customerOrders.buyAndPay();
  await app
    .get<Database>(DATABASE)
    .update(purchases)
    .set({ createdAt: new Date(`${date}T11:01:00-03:00`) })
    .where(eq(purchases.id, purchaseId));

  await remindAt(date, "11:30");

  expect(app.sentEmails).toEqual([]);
});

it("no avisa un pedido cancelado, sin pagar o con el turno ya pasado", async () => {
  const [cancelled] = await customerOrders.buyAndPay();
  await app
    .get(CancellationsService)
    .cancel({ userId: customerOrders.customerId, orderId: cancelled.id }, NOW);
  await remindAt(cancelled.date, "11:30");

  const [late] = await customerOrders.buyAndPay();
  await remindAt(late.date, "12:00");

  const [unpaid] = await customerOrders.buy();
  await remindAt(unpaid.date, "11:30");

  expect(app.sentEmails).toEqual([]);
});

it("si cambia el turno después del aviso, le recuerda el nuevo", async () => {
  const [{ id, date }] = await customerOrders.buyAndPay();
  await app
    .get<Database>(DATABASE)
    .update(orders)
    .set({ pickupTime: "11:30" })
    .where(and(eq(orders.id, id)));
  await remindAt(date, "10:30");

  await app
    .get(PickupTimeService)
    .change(
      { userId: customerOrders.customerId, orderId: id },
      "13:00",
      new Date(`${date}T10:45:00-03:00`),
    );
  await remindAt(date, "11:30");
  await remindAt(date, "12:00");

  expect(app.sentEmails.map((email) => email.subject)).toEqual([
    "Hoy retirás tu pedido a las 11:30",
    "Hoy retirás tu pedido a las 13:00",
  ]);
});

it("si el envío falla lo reintenta, y después del turno lo descarta", async () => {
  const [{ date }] = await customerOrders.buyAndPay();
  const send = vi.spyOn(app.get<EmailSender>(EMAIL_SENDER), "send");
  send.mockRejectedValueOnce(new Error("Sin conexión."));

  await remindAt(date, "11:00");
  expect(app.sentEmails).toEqual([]);
  await remindAt(date, "11:15");
  expect(app.sentEmails).toHaveLength(1);

  const [other] = await customerOrders.buyAndPay();
  send.mockRejectedValueOnce(new Error("Sin conexión."));
  await remindAt(other.date, "11:00");
  await remindAt(other.date, "12:01");
  expect(app.sentEmails).toHaveLength(1);
});
