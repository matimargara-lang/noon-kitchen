import { MAX_MEALS_PER_ORDER } from "@noon-kitchen/contracts";
import { HealthMessage } from "../health/HealthMessage.js";

/** Provisoria: acá va a estar el menú de la semana. */
export function HomePage() {
  return (
    <>
      <title>Noon Kitchen</title>
      <h1 className="text-2xl font-semibold">Viandas para retirar al mediodía</h1>
      <p className="mt-2">Reservá hasta {MAX_MEALS_PER_ORDER} viandas por pedido.</p>
      <HealthMessage />
    </>
  );
}
