import { randomInt } from "node:crypto";
import { PICKUP_CODE_CHARACTERS, PICKUP_CODE_LENGTH } from "@noon-kitchen/contracts";

/** Código de retiro al azar: unos 480 millones posibles, así que no se puede adivinar uno ajeno. */
export function createPickupCode(): string {
  return Array.from({ length: PICKUP_CODE_LENGTH }, () =>
    PICKUP_CODE_CHARACTERS.charAt(randomInt(PICKUP_CODE_CHARACTERS.length)),
  ).join("");
}
