import type { CustomerOrder } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { splitOrders } from "./split-orders.js";

function createOrder(date: string, status: CustomerOrder["status"] = "confirmed"): CustomerOrder {
  return {
    id: date,
    purchaseId: "compra",
    date,
    pickupTime: "12:00",
    status,
    pickupCode: null,
    meals: [],
    missingMeals: [],
    total: "8000.00",
    refund: null,
  };
}

it("pone primero el pedido más cercano y, de los que pasaron, el más reciente", () => {
  const orders = ["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07"].map((date) =>
    createOrder(date),
  );

  const { upcoming, past } = splitOrders(orders, "2027-01-06");

  expect(upcoming.map((order) => order.date)).toEqual(["2027-01-06", "2027-01-07"]);
  expect(past.map((order) => order.date)).toEqual(["2027-01-05", "2027-01-04"]);
});

it("uno entregado o no retirado hoy ya no espera el retiro, y uno listo sí", () => {
  const { upcoming, past } = splitOrders(
    [
      createOrder("2027-01-06", "delivered"),
      createOrder("2027-01-06", "not_picked_up"),
      createOrder("2027-01-06", "ready"),
    ],
    "2027-01-06",
  );

  expect(upcoming.map((order) => order.status)).toEqual(["ready"]);
  expect(past).toHaveLength(2);
});

it("separa el que espera el pago", () => {
  const { unpaid, upcoming } = splitOrders(
    [createOrder("2027-01-06", "pending_payment")],
    "2027-01-06",
  );

  expect(unpaid).toHaveLength(1);
  expect(upcoming).toHaveLength(0);
});

it("uno cancelado va con los anteriores, aunque sea de un día que todavía no llegó", () => {
  const { upcoming, past } = splitOrders([createOrder("2027-01-07", "cancelled")], "2027-01-06");

  expect(upcoming).toHaveLength(0);
  expect(past).toHaveLength(1);
});
