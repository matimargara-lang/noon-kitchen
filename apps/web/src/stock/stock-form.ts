import { getCounterStock, type StockSettings } from "@noon-kitchen/contracts";

const SAMPLE_STOCK = 20;

/** Lee el formulario del porcentaje. Todavía sin validar: puede faltar. */
export function readStockForm(form: FormData): Record<keyof StockSettings, unknown> {
  const text = form.get("counterPercent");
  // `Number("")` da 0, que acá es un porcentaje válido: borrar el campo no es elegir 0.
  return { counterPercent: text === "" ? null : Number(text) };
}

/** Cuenta con un ejemplo qué significa el porcentaje. */
export function describeStockSplit(settings: StockSettings): string {
  const kept = getCounterStock(SAMPLE_STOCK, settings);
  if (kept === 0) return "La web puede vender todas las viandas.";
  if (kept === SAMPLE_STOCK) return "La web no puede vender nada: todo queda para el mostrador.";
  return `De ${SAMPLE_STOCK} viandas de un plato: ${kept} para el mostrador y ${SAMPLE_STOCK - kept} para la web.`;
}
