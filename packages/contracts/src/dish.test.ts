import { expect, it } from "vitest";
import { dishInputSchema } from "./dish.js";

const DISH = { name: "Ensalada César", description: "Lechuga, pollo y queso.", dietTagIds: [] };

it("acepta un plato que declara que no contiene alérgenos", () => {
  const dish = { ...DISH, allergens: { kind: "none" } };

  expect(dishInputSchema.safeParse(dish).success).toBe(true);
});

it("rechaza un plato que no dice nada sobre los alérgenos", () => {
  const result = dishInputSchema.safeParse(DISH);

  expect(result.error?.issues[0]?.message).toBe(
    "Indicá los alérgenos, o marcá «No contiene alérgenos».",
  );
});

it("rechaza un plato que dice contener alérgenos y no marca ninguno", () => {
  const dish = { ...DISH, allergens: { kind: "contains", tagIds: [] } };

  expect(dishInputSchema.safeParse(dish).success).toBe(false);
});
