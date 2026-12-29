import { randomInt } from "node:crypto";

/** Sin vocales, para no formar palabras, ni 0, 1, L, que se confunden al leerlos en voz alta. */
const CODE_CHARACTERS = "23456789BCDFGHJKMNPQRSTVWXYZ";
const CODE_LENGTH = 6;

/** Código de retiro al azar: unos 480 millones posibles, así que no se puede adivinar uno ajeno. */
export function createPickupCode(): string {
  return Array.from({ length: CODE_LENGTH }, () =>
    CODE_CHARACTERS.charAt(randomInt(CODE_CHARACTERS.length)),
  ).join("");
}
