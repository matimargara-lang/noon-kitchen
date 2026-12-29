import { expect, it } from "vitest";
import { describeRefund } from "./describe-refund.js";

// `formatPrice` separa el signo con un espacio que no se corta.
it("distingue lo que ya se devolvió de lo que está en camino", () => {
  expect(describeRefund({ amount: "8000.00", status: "done" })).toBe("Te devolvimos $\u00a08.000.");
  expect(describeRefund({ amount: "8000.50", status: "pending" })).toBe(
    "Te estamos devolviendo $\u00a08.000,50.",
  );
});
