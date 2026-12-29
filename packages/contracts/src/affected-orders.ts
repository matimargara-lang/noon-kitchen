import { z } from "zod";

/** A cuántos pedidos pagados alcanza que el local no cumpla: un día cerrado o un plato que falta. */
export const affectedOrdersSchema = z.object({ orderCount: z.int().min(0) });

export type AffectedOrders = z.infer<typeof affectedOrdersSchema>;
