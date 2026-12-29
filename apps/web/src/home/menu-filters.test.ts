import type { OfferedDish, Tag } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { filterDishes, getFilterLabel, getFilterTags } from "./menu-filters.js";

const GLUTEN: Tag = { id: "gluten", name: "Gluten", type: "allergen" };
const MILK: Tag = { id: "leche", name: "Leche", type: "allergen" };
const VEGETARIAN: Tag = { id: "vegetariano", name: "Vegetariano", type: "diet" };

const PIE = createDish("Tarta", [GLUTEN, MILK, VEGETARIAN]);
const BOWL = createDish("Bowl", [VEGETARIAN]);
const CHICKEN = createDish("Pollo", []);
const DISHES = [PIE, BOWL, CHICKEN];

function createDish(name: string, tags: Tag[]): OfferedDish {
  return { id: name, name, description: "", photoId: null, price: "8000.00", available: 5, tags };
}

it("sin filtros muestra todos los platos", () => {
  expect(filterDishes(DISHES, [])).toEqual(DISHES);
});

it("saca los platos con un alérgeno marcado", () => {
  expect(filterDishes(DISHES, [GLUTEN])).toEqual([BOWL, CHICKEN]);
});

it("deja solo los platos que cumplen todos los filtros", () => {
  expect(filterDishes(DISHES, [VEGETARIAN, MILK])).toEqual([BOWL]);
});

it("ofrece cada etiqueta del menú una sola vez, primero las dietas", () => {
  const day = { date: "2027-01-04", closedReason: null, dishes: DISHES };

  expect(getFilterTags([day, day]).map(getFilterLabel)).toEqual([
    "Vegetariano",
    "Sin gluten",
    "Sin leche",
  ]);
});
