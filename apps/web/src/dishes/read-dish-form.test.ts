import { dishInputSchema } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { readDishForm } from "./read-dish-form.js";

const GLUTEN_ID = "11111111-1111-4111-8111-111111111111";
const VEGETARIAN_ID = "22222222-2222-4222-8222-222222222222";

function formWith(entries: [string, string][]): FormData {
  const form = new FormData();
  for (const [name, value] of [["name", "Tarta"], ["description", "Casera."], ...entries]) {
    form.append(name ?? "", value ?? "");
  }
  return form;
}

it("arma un plato con alérgenos y dieta", () => {
  const form = formWith([
    ["allergens", "contains"],
    ["allergenTagIds", GLUTEN_ID],
    ["dietTagIds", VEGETARIAN_ID],
  ]);

  expect(dishInputSchema.parse(readDishForm(form))).toEqual({
    name: "Tarta",
    description: "Casera.",
    allergens: { kind: "contains", tagIds: [GLUTEN_ID] },
    dietTagIds: [VEGETARIAN_ID],
    photo: null,
  });
});

it("arma un plato que declara no contener alérgenos", () => {
  const form = formWith([["allergens", "none"]]);

  expect(dishInputSchema.parse(readDishForm(form)).allergens).toEqual({ kind: "none" });
});

it("no inventa una respuesta si nadie eligió nada sobre los alérgenos", () => {
  expect(dishInputSchema.safeParse(readDishForm(formWith([]))).success).toBe(false);
});
