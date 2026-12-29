import type { CustomerOrder } from "@noon-kitchen/contracts";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { PickupTimeService } from "../src/modules/orders/order-changes/pickup-time.service.js";
import { PickupSlotsService } from "../src/modules/orders/pickup-slots/pickup-slots.service.js";
import { prepareCustomerOrders, type CustomerOrders } from "./customer-orders.js";
import { startTestApp, type TestApp } from "./test-app.js";

/** Lunes al mediodía en el local. Fijo, para que los tests no venzan con el calendario. */
const NOW = new Date("2026-12-28T15:00:00Z");
/** Con pocos lugares por turno, se completan con pocas compras. */
const SLOT_CAPACITY = 3;

let app: TestApp;
let customerOrders: CustomerOrders;

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  app = await startTestApp("turnos");
  customerOrders = await prepareCustomerOrders(app, "turnos");
  const response = await app.request("pickup-settings", {
    method: "PUT",
    body: { opensAt: "11:30", closesAt: "15:00", slotMinutes: 15, slotCapacity: SLOT_CAPACITY },
    cookie: app.adminCookie,
  });
  if (!response.ok) throw new Error("No se guardó el cupo de los turnos.");
});

afterAll(async () => {
  await app.close();
  vi.useRealTimers();
});

function requestChange(
  orderId: string,
  pickupTime: string,
  cookie = app.customerCookie,
): Promise<Response> {
  return app.request(`orders/${orderId}/pickup-time`, {
    method: "PUT",
    body: { pickupTime },
    cookie,
  });
}

/** Cambia el turno a una hora del día del pedido. Va directo al servicio: la sesión no dura tantos años. */
function changeAt({ id, date }: CustomerOrder, time: string): Promise<void> {
  return app
    .get(PickupTimeService)
    .change(
      { userId: customerOrders.customerId, orderId: id },
      "13:00",
      new Date(`${date}T${time}:00-03:00`),
    );
}

async function findPlacesLeft(date: string): Promise<Record<string, number>> {
  const { slots } = await app.get(PickupSlotsService).find(date, NOW);
  return Object.fromEntries(slots.map((slot) => [slot.time, slot.placesLeft]));
}

it("pasa el pedido al turno nuevo y deja libre el viejo", async () => {
  const [monday, tuesday] = await customerOrders.buyAndPay();
  expect(await findPlacesLeft(monday.date)).toMatchObject({ "12:00": 2, "13:00": 3 });

  expect((await requestChange(monday.id, "13:00")).status).toBe(204);

  expect(await findPlacesLeft(monday.date)).toMatchObject({ "12:00": 3, "13:00": 2 });
  expect(await customerOrders.find(monday.purchaseId)).toEqual([
    { ...monday, pickupTime: "13:00" },
    tuesday,
  ]);
});

/** Llena el turno de las 13:00 de un lunes y su martes, menos `placesLeft` lugares. */
async function fillSlot(placesLeft: number): Promise<string> {
  let monday: string | undefined;
  for (let place = placesLeft; place < SLOT_CAPACITY; place++) {
    const orders = await customerOrders.buyAndPay(monday);
    monday = orders[0].date;
    for (const { id } of orders) expect((await requestChange(id, "13:00")).status).toBe(204);
  }
  if (monday === undefined) throw new Error("No se ocupó ningún lugar.");
  return monday;
}

it("si el turno nuevo está completo, el pedido conserva el suyo", async () => {
  const [order] = await customerOrders.buyAndPay(await fillSlot(0));

  const response = await requestChange(order.id, "13:00");

  expect(response.status).toBe(409);
  expect(await response.text()).toContain("se completó");
  expect((await customerOrders.find(order.purchaseId))[0]).toEqual(order);
});

it("elegir el turno que ya tiene no falla aunque esté completo", async () => {
  const monday = await fillSlot(1);
  const [order] = await customerOrders.buyAndPay(monday);
  await requestChange(order.id, "13:00");
  expect(await findPlacesLeft(monday)).toMatchObject({ "13:00": 0 });

  expect((await requestChange(order.id, "13:00")).status).toBe(204);
});

it("si varios quieren el último lugar a la vez, lo consigue uno solo", async () => {
  const monday = await fillSlot(1);
  const ids: string[] = [];
  for (let index = 0; index < SLOT_CAPACITY; index++) {
    const [order] = await customerOrders.buyAndPay(monday);
    ids.push(order.id);
  }

  const responses = await Promise.all(ids.map((id) => requestChange(id, "13:00")));

  expect(responses.map((response) => response.status).toSorted()).toEqual([204, 409, 409]);
  expect(await findPlacesLeft(monday)).toMatchObject({ "12:00": 1, "13:00": 0 });
});

it("cambiarlo y cancelarlo a la vez no deja ocupado ningún turno", async () => {
  const [order] = await customerOrders.buyAndPay();

  const [, cancellation] = await Promise.all([
    requestChange(order.id, "13:00"),
    app.request(`orders/${order.id}/cancellation`, { method: "POST", cookie: app.customerCookie }),
  ]);

  expect(cancellation.status).toBe(204);
  expect(await findPlacesLeft(order.date)).toMatchObject({ "12:00": 3, "13:00": 3 });
  expect((await requestChange(order.id, "13:00")).status).toBe(409);
});

it("cambia hasta las 11:00 del mismo día", async () => {
  const [monday, tuesday] = await customerOrders.buyAndPay();

  await changeAt(monday, "10:59");
  await expect(changeAt(tuesday, "11:00")).rejects.toThrow("Se podía cambiar o cancelar hasta el");

  const orders = await customerOrders.find(monday.purchaseId);
  expect(orders.map((order) => order.pickupTime)).toEqual(["13:00", "12:00"]);
});

it("rechaza un horario que no es un turno", async () => {
  const [{ id }] = await customerOrders.buyAndPay();

  expect((await requestChange(id, "12:07")).status).toBe(409);
  expect((await requestChange(id, "al mediodía")).status).toBe(400);
});

it("no cambia un pedido sin pagar", async () => {
  const [{ id }] = await customerOrders.buy();

  expect((await requestChange(id, "13:00")).status).toBe(409);
});

it("un cliente no cambia los pedidos de otro", async () => {
  const [order] = await customerOrders.buyAndPay();
  const signUp = await app.request("auth/sign-up/email", {
    method: "POST",
    body: { name: "Otra", email: "otra@ejemplo.com", password: "contraseña-de-prueba" },
  });

  expect((await requestChange(order.id, "13:00", app.cookieOf(signUp))).status).toBe(404);
  expect((await requestChange(order.id, "13:00", app.adminCookie)).status).toBe(403);
  expect((await requestChange(order.id, "13:00", "")).status).toBe(401);
  expect((await customerOrders.find(order.purchaseId))[0]).toEqual(order);
});
