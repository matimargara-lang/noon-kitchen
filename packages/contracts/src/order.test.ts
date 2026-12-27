import { describe, expect, it } from "vitest";
import { orderMealCountSchema } from "./index.js";

describe("cantidad de viandas de un pedido (RN-28)", () => {
  it("acepta de 1 a 10 viandas", () => {
    expect(orderMealCountSchema.safeParse(1).success).toBe(true);
    expect(orderMealCountSchema.safeParse(10).success).toBe(true);
  });

  it("rechaza un pedido vacío", () => {
    expect(orderMealCountSchema.safeParse(0).success).toBe(false);
  });

  it("rechaza más de 10 viandas", () => {
    expect(orderMealCountSchema.safeParse(11).success).toBe(false);
  });

  it("rechaza media vianda", () => {
    expect(orderMealCountSchema.safeParse(1.5).success).toBe(false);
  });
});
