import { expect, it } from "vitest";
import { settleReplacement } from "./settle-replacement.js";

it("uno más caro no se le cobra al cliente", () => {
  expect(settleReplacement({ paid: "8000.00", offered: "9000.00", quantity: 2 })).toEqual({
    unitPrice: "8000.00",
    refund: null,
  });
});

it("de uno más barato se devuelve la diferencia de cada vianda", () => {
  expect(settleReplacement({ paid: "8000.10", offered: "7500.00", quantity: 3 })).toEqual({
    unitPrice: "7500.00",
    refund: "1500.30",
  });
});

it("con el mismo precio no hay nada que devolver", () => {
  expect(settleReplacement({ paid: "8000.00", offered: "8000", quantity: 1 }).refund).toBeNull();
});

it("compara números y no textos", () => {
  expect(settleReplacement({ paid: "9000.00", offered: "10000.00", quantity: 1 })).toEqual({
    unitPrice: "9000.00",
    refund: null,
  });
});
