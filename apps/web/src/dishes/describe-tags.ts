import type { Tag } from "@noon-kitchen/contracts";

const LIST = new Intl.ListFormat("es", { type: "conjunction" });

/** «Contiene gluten y leche», o «No contiene alérgenos». */
export function describeAllergens(tags: Tag[]): string {
  const names = tags.filter((tag) => tag.type === "allergen").map((tag) => tag.name.toLowerCase());
  return names.length > 0 ? `Contiene ${LIST.format(names)}` : "No contiene alérgenos";
}

/** «Contiene gluten y leche · Vegetariano». */
export function describeTags(tags: Tag[]): string {
  const diets = tags.filter((tag) => tag.type === "diet").map((tag) => tag.name);
  return [describeAllergens(tags), ...diets].join(" · ");
}
