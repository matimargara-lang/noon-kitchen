/**
 * Pasa un precio escrito a mano al formato de la API: `"8.000,50"` → `"8000.50"`.
 * Si no se entiende, lo devuelve igual y lo rechaza la validación.
 */
export function parsePriceText(text: string): string {
  const price = text.trim().replace(/^\$\s*/, "");
  if (price.includes(",")) return price.replaceAll(".", "").replace(",", ".");
  // Sin coma, «8.000» son ocho mil, pero «8000.5» tiene decimales.
  const hasOnlyThousands = /^\d{1,3}(\.\d{3})+$/.test(price);
  return hasOnlyThousands ? price.replaceAll(".", "") : price;
}

/** Pasa un precio de la API a como se escribe acá: `"8000.50"` → `"8000,50"`, `"8000.00"` → `"8000"`. */
export function formatPriceText(price: string): string {
  return price.replace(/\.00$/, "").replace(".", ",");
}
