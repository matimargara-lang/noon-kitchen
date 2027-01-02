import { z } from "zod";

/** Solo lo que se usa de cada respuesta. Los ids llegan como número y se guardan como texto. */
const idSchema = z.union([z.number(), z.string()]).transform(String);

export const preferenceSchema = z.object({ init_point: z.url() });

export const paymentSchema = z.object({
  id: idSchema,
  status: z.string(),
  date_approved: z.iso.datetime({ offset: true }).nullish(),
  external_reference: z.string().nullish(),
});

export const paymentSearchSchema = z.object({ results: z.array(paymentSchema) });

export const refundSchema = z.object({ status: z.string() });

/** Un aviso. Lo demás que trae no se usa: se le pregunta a Mercado Pago, que es quien sabe. */
export const noticeBodySchema = z.object({ type: z.string() });
