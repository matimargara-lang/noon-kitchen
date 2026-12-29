import { z } from "zod";
import { dishPhotoSchema } from "./dish-photo.js";

const MAX_NAME_LENGTH = 80;
const MAX_DESCRIPTION_LENGTH = 300;

/** Etiqueta de un plato: un alérgeno que contiene o una dieta para la que sirve. */
export const tagSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  type: z.enum(["allergen", "diet"]),
});

export type Tag = z.infer<typeof tagSchema>;

/** Plato como lo devuelve la API. */
export const dishSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  /** `false` si se dio de baja: no se ofrece más, pero los pedidos viejos lo siguen mostrando. */
  isActive: z.boolean(),
  /** Foto actual, o `null` si todavía no tiene. */
  photoId: z.uuid().nullable(),
  tags: z.array(tagSchema),
});

export type Dish = z.infer<typeof dishSchema>;

/**
 * Alérgenos de un plato. «No contiene» se dice a propósito: una lista vacía no se acepta,
 * porque también podría significar que alguien se olvidó de cargarlos.
 */
const allergensSchema = z.discriminatedUnion(
  "kind",
  [
    z.object({ kind: z.literal("none") }),
    z.object({
      kind: z.literal("contains"),
      tagIds: z.array(z.uuid()).min(1, "Marcá al menos un alérgeno, o «No contiene alérgenos»."),
    }),
  ],
  "Indicá los alérgenos, o marcá «No contiene alérgenos».",
);

/** Datos para crear o editar un plato. */
export const dishInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Escribí el nombre del plato.")
    .max(MAX_NAME_LENGTH, `El nombre admite hasta ${MAX_NAME_LENGTH} caracteres.`),
  description: z
    .string()
    .trim()
    .min(1, "Escribí una descripción.")
    .max(
      MAX_DESCRIPTION_LENGTH,
      `La descripción admite hasta ${MAX_DESCRIPTION_LENGTH} caracteres.`,
    ),
  allergens: allergensSchema,
  dietTagIds: z.array(z.uuid()),
  /** Foto nueva, o `null` para dejar la que está. */
  photo: dishPhotoSchema.nullable().default(null),
});

export type DishInput = z.infer<typeof dishInputSchema>;

/** Dar de baja un plato (`false`) o volver a ofrecerlo (`true`). */
export const dishActivationSchema = z.object({ isActive: z.boolean() });

export type DishActivation = z.infer<typeof dishActivationSchema>;
