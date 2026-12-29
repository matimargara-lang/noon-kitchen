import { expect, it } from "vitest";
import { findChangeProblem } from "./find-change-problem.js";

const MONDAY = "2027-01-04";
/** Lunes, un minuto antes de las 11 en el local. */
const JUST_IN_TIME = new Date("2027-01-04T13:59:00Z");
const CUTOFF = new Date("2027-01-04T14:00:00Z");

it("deja cambiarlo o cancelarlo hasta un minuto antes de las 11 del mismo día", () => {
  expect(findChangeProblem({ status: "confirmed", date: MONDAY }, JUST_IN_TIME)).toBeNull();
  expect(findChangeProblem({ status: "confirmed", date: MONDAY }, CUTOFF)).toBe(
    "Se podía cambiar o cancelar hasta el lunes, 4 de enero a las 11:00.",
  );
});

it("deja cambiarlo en término aunque la cocina ya lo haya terminado", () => {
  expect(findChangeProblem({ status: "ready", date: MONDAY }, JUST_IN_TIME)).toBeNull();
});

it.each(["pending_payment", "delivered", "not_picked_up", "cancelled"] as const)(
  "no cambia un pedido en estado %s",
  (status) => {
    expect(findChangeProblem({ status, date: MONDAY }, JUST_IN_TIME)).toBe(
      "Este pedido ya no se puede cambiar ni cancelar.",
    );
  },
);
