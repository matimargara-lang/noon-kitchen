import type { Tag } from "@noon-kitchen/contracts";

/** «Contiene: Gluten, Leche · Vegetariano», o «No contiene alérgenos». */
export function describeTags(tags: Tag[]): string {
  const allergens = tags.filter((tag) => tag.type === "allergen").map((tag) => tag.name);
  const diets = tags.filter((tag) => tag.type === "diet").map((tag) => tag.name);
  const allergensText =
    allergens.length > 0 ? `Contiene: ${allergens.join(", ")}` : "No contiene alérgenos";
  return [allergensText, ...diets].join(" · ");
}
