import { z } from "zod";

/** Hasta esta hora se reserva para el mismo día (RN-02). */
export const ORDER_CUTOFF_TIME = "11:00";

const MINUTES_IN_HOUR = 60;
const MIN_SLOT_MINUTES = 5;
const MAX_SLOT_MINUTES = 60;
const MAX_SLOT_CAPACITY = 50;

/** Hora del local, sin segundos: `11:30`. Con ese formato, el orden del texto es el de las horas. */
const timeSchema = z.iso.time({ precision: -1, error: "Escribí una hora válida." });

/** Horario de retiro y cómo se reparte en turnos (RN-04 y RF-15). */
export const pickupSettingsSchema = z
  .object({
    opensAt: timeSchema,
    closesAt: timeSchema,
    slotMinutes: z
      .int("Escribí un número entero.")
      .min(MIN_SLOT_MINUTES, `Un turno dura al menos ${MIN_SLOT_MINUTES} minutos.`)
      .max(MAX_SLOT_MINUTES, `Un turno dura como mucho ${MAX_SLOT_MINUTES} minutos.`),
    /** Cuántos pedidos admite cada turno. */
    slotCapacity: z
      .int("Escribí un número entero.")
      .min(1, "Tiene que entrar al menos un pedido.")
      .max(MAX_SLOT_CAPACITY, `Admite hasta ${MAX_SLOT_CAPACITY} pedidos.`),
  })
  .refine(({ opensAt }) => opensAt >= ORDER_CUTOFF_TIME, {
    path: ["opensAt"],
    message: `Se reserva hasta las ${ORDER_CUTOFF_TIME}: el retiro empieza a esa hora o después.`,
  })
  .refine(({ opensAt, closesAt }) => closesAt > opensAt, {
    path: ["closesAt"],
    message: "Tiene que ser después de la hora en que empieza.",
  })
  .refine(
    ({ opensAt, closesAt, slotMinutes }) =>
      closesAt <= opensAt || (toMinutes(closesAt) - toMinutes(opensAt)) % slotMinutes === 0,
    {
      path: ["slotMinutes"],
      message: "El horario no se reparte justo en turnos de esa duración.",
    },
  );

export type PickupSettings = z.infer<typeof pickupSettingsSchema>;

/** A qué hora empieza cada turno: de 11:30 a 12:15, cada 15 minutos, son 11:30, 11:45 y 12:00. */
export function getSlotTimes({ opensAt, closesAt, slotMinutes }: PickupSettings): string[] {
  const start = toMinutes(opensAt);
  const slotCount = Math.floor((toMinutes(closesAt) - start) / slotMinutes);
  return Array.from({ length: slotCount }, (_, index) => toTime(start + index * slotMinutes));
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(":");
  return Number(hours) * MINUTES_IN_HOUR + Number(minutes);
}

function toTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / MINUTES_IN_HOUR);
  const minutes = totalMinutes % MINUTES_IN_HOUR;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
