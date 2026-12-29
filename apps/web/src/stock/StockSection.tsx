import type { StockSettings } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { useChange } from "../ui/use-change.js";
import { fetchStockSettings, saveStockSettings } from "./stock-api.js";
import { StockForm } from "./StockForm.js";

/** Porcentaje del stock que se guarda para el mostrador (RF-13). */
export function StockSection() {
  const { loaded, reload } = useLoaded(fetchStockSettings);
  const { notice, problem, isBusy, apply } = useChange();

  async function handleSave(settings: StockSettings): Promise<void> {
    await apply(async () => {
      await saveStockSettings(settings);
      await reload();
    }, "Guardaste el porcentaje.");
  }

  return (
    <section>
      <SectionTitle>Stock para el mostrador</SectionTitle>
      <p className="mt-4 max-w-prose">
        Una parte de cada plato no se reserva por la web, para quienes compran en el local. Un
        cambio vale enseguida para todos los días y no toca los pedidos ya hechos.
      </p>
      <div className="mt-6">
        <LoadedContent
          loaded={loaded}
          loadingText="Cargando el porcentaje…"
          problemText="No pudimos traer el porcentaje."
          onRetry={reload}
        >
          {(settings) => (
            <StockForm
              settings={settings}
              isBusy={isBusy}
              onSave={(changed) => void handleSave(changed)}
            />
          )}
        </LoadedContent>
      </div>
      <ChangeMessages notice={notice} problem={problem} />
    </section>
  );
}
