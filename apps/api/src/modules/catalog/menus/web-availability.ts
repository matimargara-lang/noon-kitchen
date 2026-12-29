/** Parte del stock que se guarda para el mostrador (RN-18). En la fase 3 lo va a cambiar Martín. */
const COUNTER_PERCENT = 30;

/**
 * Cuántas viandas puede vender la web: con 20, se guardan 6 y quedan 14.
 * Lo guardado se redondea hacia arriba. El porcentaje es entero para no arrastrar decimales inexactos.
 */
export function getWebAvailability(stock: number): number {
  return stock - Math.ceil((stock * COUNTER_PERCENT) / 100);
}
