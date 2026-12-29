import { z } from "zod";
import { priceSchema } from "./menu.js";

/** Con qué se paga en el mostrador (RN-07): efectivo, transferencia o tarjeta. */
export const PAYMENT_METHODS = ["cash", "transfer", "card"] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

/** Una venta de mostrador, siempre de hoy (RF-43). */
export const counterSaleInputSchema = z.object({
  /** Lo elige quien vende: si la misma venta llega dos veces, se registra una. */
  id: z.uuid(),
  meals: z
    .array(z.object({ dailyDishId: z.uuid(), quantity: z.int().min(1) }))
    .min(1, "Agregá al menos una vianda.")
    .refine(
      (meals) => new Set(meals.map((meal) => meal.dailyDishId)).size === meals.length,
      "Hay un plato repetido.",
    ),
  paymentMethod: z.enum(PAYMENT_METHODS, "Elegí con qué paga."),
});

export type CounterSaleInput = z.infer<typeof counterSaleInputSchema>;

/** Venta registrada, con el total que calculó la API. */
export const counterSaleSchema = z.object({ total: priceSchema });

export type CounterSale = z.infer<typeof counterSaleSchema>;

/** Un plato de hoy y cuántas viandas puede vender el mostrador: las que nadie reservó (RN-05). */
const counterDishSchema = z.object({
  dailyDishId: z.uuid(),
  name: z.string(),
  price: priceSchema,
  available: z.int().min(0),
});

export type CounterDish = z.infer<typeof counterDishSchema>;

/** Lo que se puede vender hoy. Sin platos si el local no abre o falta publicar el menú. */
export const counterMenuSchema = z.object({
  date: z.iso.date(),
  dishes: z.array(counterDishSchema),
});

export type CounterMenu = z.infer<typeof counterMenuSchema>;
