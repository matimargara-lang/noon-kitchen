import { z } from "zod";

const MAX_STOCK = 500;

/**
 * Precio en pesos, como texto: `"8000"` o `"8000.50"`. No es un `number` porque
 * JavaScript no guarda exactos todos los decimales (`0.1 + 0.2` da `0.30000000000000004`).
 */
export const priceSchema = z
  .string()
  .regex(/^\d{1,8}(\.\d{1,2})?$/, "Escribí un precio válido, por ejemplo 8000 u 8000,50.")
  .refine((price) => /[1-9]/.test(price), "El precio tiene que ser mayor que cero.");

/** Un plato ofrecido en un día, con su precio y su stock de ese día. */
export const menuItemInputSchema = z.object({
  date: z.iso.date(),
  dishId: z.uuid(),
  price: priceSchema,
  stock: z
    .int("El stock es un número entero.")
    .min(1, "El stock tiene que ser de al menos 1.")
    .max(MAX_STOCK, `El stock admite hasta ${MAX_STOCK} viandas.`),
});

export type MenuItemInput = z.infer<typeof menuItemInputSchema>;

/** Contenido completo del menú de una semana. */
export const menuInputSchema = z
  .object({ items: z.array(menuItemInputSchema) })
  .refine(
    ({ items }) =>
      new Set(items.map((item) => `${item.date} ${item.dishId}`)).size === items.length,
    "Hay un plato repetido en el mismo día.",
  );

export type MenuInput = z.infer<typeof menuInputSchema>;

/** Menú de una semana, como lo ve el administrador. */
export const weeklyMenuSchema = z.object({
  monday: z.iso.date(),
  /** `null` mientras es un borrador: los clientes todavía no lo ven. */
  publishedAt: z.iso.datetime().nullable(),
  items: z.array(
    menuItemInputSchema.extend({
      id: z.uuid(),
      /** `false` si se avisó que no se puede preparar (RF-34). */
      isAvailable: z.boolean(),
    }),
  ),
});

export type WeeklyMenu = z.infer<typeof weeklyMenuSchema>;
