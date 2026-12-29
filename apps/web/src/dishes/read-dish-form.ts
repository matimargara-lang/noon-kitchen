/** Nombres de los campos del formulario de platos. */
export const DISH_FIELDS = {
  name: "name",
  description: "description",
  allergens: "allergens",
  allergenTagIds: "allergenTagIds",
  dietTagIds: "dietTagIds",
  photo: "photo",
} as const;

/**
 * Arma los datos del plato a partir del formulario. Todavía sin validar: puede faltar algo.
 * La foto no sale de acá: el formulario tiene el archivo original, y se envía achicada.
 */
export function readDishForm(form: FormData): Record<string, unknown> {
  return {
    name: form.get(DISH_FIELDS.name),
    description: form.get(DISH_FIELDS.description),
    allergens: readAllergens(form),
    dietTagIds: form.getAll(DISH_FIELDS.dietTagIds),
  };
}

function readAllergens(form: FormData): object | undefined {
  const kind = form.get(DISH_FIELDS.allergens);
  if (kind === "none") return { kind };
  if (kind === "contains") return { kind, tagIds: form.getAll(DISH_FIELDS.allergenTagIds) };
  return undefined;
}
