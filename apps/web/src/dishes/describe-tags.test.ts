import type { Tag } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { describeAllergens, describeTags } from "./describe-tags.js";

const GLUTEN: Tag = { id: "1", name: "Gluten", type: "allergen" };
const HUEVO: Tag = { id: "2", name: "Huevo", type: "allergen" };
const LECHE: Tag = { id: "3", name: "Leche", type: "allergen" };
const VEGETARIANO: Tag = { id: "4", name: "Vegetariano", type: "diet" };

it("nombra todos los alérgenos en una frase", () => {
  expect(describeAllergens([GLUTEN, HUEVO, LECHE])).toBe("Contiene gluten, huevo y leche");
});

it("dice que no contiene alérgenos aunque el plato tenga una dieta", () => {
  expect(describeAllergens([VEGETARIANO])).toBe("No contiene alérgenos");
});

it("suma las dietas después de los alérgenos", () => {
  expect(describeTags([VEGETARIANO, LECHE])).toBe("Contiene leche · Vegetariano");
});
