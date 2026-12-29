import { expect, it } from "vitest";
import { checkDelivery } from "./check-delivery.js";

const ORDER = {
  status: "confirmed",
  date: "2026-12-28",
  pickupTime: "13:00",
  closesAt: "15:00",
  deliveredAt: null,
} as const;

/** Ese lunes, a esa hora del local. */
function at(time: string): Date {
  return new Date(`2026-12-28T${time}:00-03:00`);
}

it.each(["13:00", "14:40", "14:59"])("se entrega a las %s, aunque llegue tarde", (time) => {
  expect(checkDelivery(ORDER, at(time))).toEqual({ status: "allowed" });
});

it("avisa si llegó antes de su turno", () => {
  expect(checkDelivery(ORDER, at("12:59"))).toEqual({ status: "early" });
});

it("no se entrega desde la hora de cierre", () => {
  expect(checkDelivery(ORDER, at("15:00"))).toEqual({
    status: "blocked",
    reason: "Se podía retirar hasta el lunes, 28 de diciembre a las 15:00.",
  });
});

it("no se entrega otro día", () => {
  expect(checkDelivery({ ...ORDER, date: "2026-12-29" }, at("13:00"))).toEqual({
    status: "blocked",
    reason: "Es para el martes, 29 de diciembre.",
  });
  expect(checkDelivery({ ...ORDER, date: "2026-12-25" }, at("13:00"))).toMatchObject({
    status: "blocked",
  });
});

it("dice cuándo se entregó uno que ya se llevaron", () => {
  expect(
    checkDelivery({ ...ORDER, status: "delivered", deliveredAt: at("13:05") }, at("13:10")),
  ).toEqual({ status: "blocked", reason: "Ya se entregó el lunes, 28 de diciembre a las 13:05." });
});

it("no se entrega un pedido cancelado", () => {
  expect(checkDelivery({ ...ORDER, status: "cancelled" }, at("13:00"))).toEqual({
    status: "blocked",
    reason: "Este pedido no está confirmado.",
  });
});
