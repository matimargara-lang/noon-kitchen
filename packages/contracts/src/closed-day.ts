import { z } from "zod";
import { serviceDateSchema } from "./week.js";

const MAX_REASON_LENGTH = 80;

/** Por qué el local no abre un día. Lo leen los clientes: «Navidad», «Vacaciones». */
export const closedDayInputSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Escribí el motivo.")
    .max(MAX_REASON_LENGTH, `El motivo admite hasta ${MAX_REASON_LENGTH} caracteres.`),
});

export type ClosedDayInput = z.infer<typeof closedDayInputSchema>;

/** Día en que el local no abre, por feriado o por decisión de Martín (RF-14). */
export const closedDaySchema = closedDayInputSchema.extend({ date: serviceDateSchema });

export type ClosedDay = z.infer<typeof closedDaySchema>;
