import { createHmac, timingSafeEqual } from "node:crypto";

interface SignedNotice {
  /** Cabecera `x-signature`, como `ts=1704908010,v1=618c…`. */
  signature: string | undefined;
  /** Cabecera `x-request-id`. */
  requestId: string | undefined;
  /** El `data.id` de la dirección, sin cambiarle nada. */
  dataId: string | undefined;
  secret: string;
}

/**
 * Dice si un aviso lo mandó Mercado Pago: solo ellos y nosotros conocemos la clave con la que se
 * firma. La cuenta es la de su SDK oficial. No se controla la antigüedad: repetir un aviso viejo
 * solo hace que se vuelva a consultar el pago.
 */
export function isAuthenticNotice(notice: SignedNotice): boolean {
  const { signature = "", requestId, dataId, secret } = notice;
  const parts = new Map(
    signature.split(",").map((part) => {
      const [key = "", value = ""] = part.split("=", 2);
      return [key.trim(), value.trim()];
    }),
  );
  const timestamp = parts.get("ts");
  const received = parts.get("v1");
  if (!timestamp || !received) return false;

  const signed = [
    // Lo que falta no se firma.
    ...(dataId ? [`id:${dataId}`] : []),
    ...(requestId ? [`request-id:${requestId}`] : []),
    `ts:${timestamp}`,
  ];
  const expected = createHmac("sha256", secret)
    .update(`${signed.join(";")};`)
    .digest("hex");
  return isSameText(expected, received);
}

/** Tarda siempre lo mismo: con `===`, la firma se podría ir adivinando. */
function isSameText(expected: string, received: string): boolean {
  const [a, b] = [Buffer.from(expected), Buffer.from(received)];
  return a.length === b.length && timingSafeEqual(a, b);
}
