import { expect, it } from "vitest";
import { checkDelivery } from "./check-delivery.js";

const ORDER = {
  status: "confirmed",
  date: "2026-12-28",
  pickupTime: "13:00",
  closesAt: "15:00",
  deliveredAt: null,
  isMissingMeals: false,
} as const;

/** Ese lunes, a esa hora del local. */
function at(time: string): Date {
  return new Date(`2026-12-28T${time}:00-03:00`);
}

function inShop(time: string) {
  return { now: at(time), ignoresHours: false };
}

function inDemo(time: string) {
  return { now: at(time), ignoresHours: true };
}

it.each(["13:00", "14:40", "14:59"])("se entrega a las %s, aunque llegue tarde", (time) => {
  expect(checkDelivery(ORDER, inShop(time))).toEqual({ status: "allowed" });
});

it("antes de su turno se entrega solo si está listo", () => {
  expect(checkDelivery(ORDER, inShop("12:59"))).toEqual({
    status: "blocked",
    reason: "Llegó antes de su turno y la cocina todavía no lo terminó.",
  });
  expect(checkDelivery({ ...ORDER, status: "ready" }, inShop("11:30"))).toEqual({
    status: "allowed",
  });
});

it("no se entrega desde la hora de cierre, aunque esté listo", () => {
  expect(checkDelivery({ ...ORDER, status: "ready" }, inShop("15:00"))).toEqual({
    status: "blocked",
    reason: "Se podía retirar hasta el lunes, 28 de diciembre a las 15:00.",
  });
});

it("no se entrega otro día ni uno que quedó como no retirado", () => {
  expect(checkDelivery({ ...ORDER, date: "2026-12-29" }, inShop("13:00"))).toEqual({
    status: "blocked",
    reason: "Es para el martes, 29 de diciembre.",
  });
  expect(checkDelivery({ ...ORDER, date: "2026-12-25" }, inShop("13:00"))).toMatchObject({
    status: "blocked",
  });
  expect(checkDelivery({ ...ORDER, status: "not_picked_up" }, inShop("13:00"))).toMatchObject({
    status: "blocked",
  });
});

it("dice cuándo se entregó uno que ya se llevaron, también en la demo", () => {
  const delivered = { ...ORDER, status: "delivered", deliveredAt: at("13:05") } as const;
  const expected = {
    status: "blocked",
    reason: "Ya se entregó el lunes, 28 de diciembre a las 13:05.",
  };

  expect(checkDelivery(delivered, inShop("13:10"))).toEqual(expected);
  expect(checkDelivery(delivered, inDemo("13:10"))).toEqual(expected);
});

it("no se entrega un pedido cancelado", () => {
  expect(checkDelivery({ ...ORDER, status: "cancelled" }, inDemo("13:00"))).toEqual({
    status: "blocked",
    reason: "Este pedido se canceló.",
  });
});

it("no se entrega si falta un plato y el cliente no eligió, tampoco en la demo", () => {
  const incomplete = { ...ORDER, isMissingMeals: true };

  expect(checkDelivery(incomplete, inShop("13:00"))).toMatchObject({ status: "blocked" });
  expect(checkDelivery(incomplete, inDemo("22:00"))).toMatchObject({ status: "blocked" });
});

it("en la demo se entrega fuera de hora y cualquier día", () => {
  expect(checkDelivery(ORDER, inDemo("22:00"))).toEqual({ status: "allowed" });
  expect(checkDelivery({ ...ORDER, status: "not_picked_up" }, inDemo("22:00"))).toEqual({
    status: "allowed",
  });
  expect(checkDelivery({ ...ORDER, status: "ready", date: "2026-12-30" }, inDemo("22:00"))).toEqual(
    { status: "allowed" },
  );
});

it("en la demo, uno de otro día también espera a la cocina", () => {
  expect(checkDelivery({ ...ORDER, date: "2026-12-30" }, inDemo("22:00"))).toMatchObject({
    status: "blocked",
  });
});
