import { z } from "zod";

/** Sin vocales, para no formar palabras, ni 0, 1, L, que se confunden al leerlos en voz alta. */
export const PICKUP_CODE_CHARACTERS = "23456789BCDFGHJKMNPQRSTVWXYZ";
export const PICKUP_CODE_LENGTH = 6;

const CODE_PATTERN = new RegExp(`^[${PICKUP_CODE_CHARACTERS}]{${PICKUP_CODE_LENGTH}}$`);

/** Código de retiro (RN-13). Acepta «abc 234», como se ve en el pedido, y lo deja en «ABC234». */
export const pickupCodeSchema = z
  .string()
  .transform((text) => text.replace(/[\s-]/g, "").toUpperCase())
  .pipe(
    z
      .string()
      .regex(
        CODE_PATTERN,
        `Revisá el código: son ${PICKUP_CODE_LENGTH} letras y números, sin vocales, 0, 1 ni L.`,
      ),
  );
