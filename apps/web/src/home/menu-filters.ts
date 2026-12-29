import type { MenuDay, OfferedDish, Tag } from "@noon-kitchen/contracts";

/** Etiquetas que aparecen en el menú, primero las dietas. Filtrar por otras no cambiaría nada. */
export function getFilterTags(days: MenuDay[]): Tag[] {
  const tags = days.flatMap((day) => day.dishes).flatMap((dish) => dish.tags);
  const uniqueTags = [...new Map(tags.map((tag) => [tag.id, tag])).values()];
  return uniqueTags.sort(
    (a, b) => b.type.localeCompare(a.type, "en") || a.name.localeCompare(b.name, "es"),
  );
}

/** Una dieta se busca y un alérgeno se evita: «Vegetariano», «Sin gluten». */
export function getFilterLabel({ name, type }: Tag): string {
  return type === "diet" ? name : `Sin ${name.toLowerCase()}`;
}

/** Platos que cumplen todos los filtros: tienen cada dieta marcada y ningún alérgeno marcado. */
export function filterDishes(dishes: OfferedDish[], selectedTags: Tag[]): OfferedDish[] {
  return dishes.filter((dish) => {
    const tagIds = new Set(dish.tags.map((tag) => tag.id));
    return selectedTags.every(({ id, type }) => tagIds.has(id) === (type === "diet"));
  });
}
