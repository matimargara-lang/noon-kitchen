const PESOS = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  trailingZeroDisplay: "stripIfInteger",
});

/** `"8000.00"` → «$ 8.000». Solo para mostrar: las cuentas no se hacen con `number`. */
export function formatPrice(price: string): string {
  return PESOS.format(Number(price));
}
