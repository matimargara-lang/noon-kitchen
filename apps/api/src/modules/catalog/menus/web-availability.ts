/** Parte del stock que se guarda para el mostrador (RN-18). En la fase 3 lo va a cambiar Martín. */
const COUNTER_PERCENT = 30;

/**
 * Cuántas viandas puede vender todavía la web: con 20, se guardan 6 y quedan 14; si ya se
 * reservaron 4, quedan 10. Lo guardado se redondea hacia arriba. El porcentaje es entero
 * para no arrastrar decimales inexactos.
 */
export function getWebAvailability(stock: number, reserved = 0): number {
  const forWeb = stock - Math.ceil((stock * COUNTER_PERCENT) / 100);
  // Si el stock bajó después de vender, puede haber más reservas que lo que hoy le toca a la web.
  return Math.max(0, forWeb - reserved);
}
