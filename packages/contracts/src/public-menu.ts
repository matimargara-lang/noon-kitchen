import { z } from "zod";
import { tagSchema } from "./dish.js";
import { priceSchema } from "./menu.js";

/** Plato ofrecido en un día, con lo que un cliente necesita saber y nada más. */
export const offeredDishSchema = z.object({
  /** Identifica al plato de ese día, no al plato: es lo que se reserva. */
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  photoId: z.uuid().nullable(),
  price: priceSchema,
  /** Cuántas viandas se pueden reservar en la web. El stock real no se informa. */
  available: z.int().min(0),
  tags: z.array(tagSchema),
});

export type OfferedDish = z.infer<typeof offeredDishSchema>;

/** Un día publicado, como lo ven los clientes. */
export const menuDaySchema = z.object({
  date: z.iso.date(),
  /** Por qué el local no abre ese día, o `null` si abre. */
  closedReason: z.string().nullable(),
  dishes: z.array(offeredDishSchema),
});

export type MenuDay = z.infer<typeof menuDaySchema>;
