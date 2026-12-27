import { MAX_MEALS_PER_ORDER } from "@noon-kitchen/contracts";
import { HealthMessage } from "./health/HealthMessage.js";

export function App() {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-semibold">Noon Kitchen</h1>
      <p className="mt-2">Reservá hasta {MAX_MEALS_PER_ORDER} viandas por pedido.</p>
      <HealthMessage />
    </main>
  );
}
