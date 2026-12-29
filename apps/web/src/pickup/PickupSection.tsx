import type { PickupSettings } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { useChange } from "../ui/use-change.js";
import { fetchPickupSettings, savePickupSettings } from "./pickup-api.js";
import { PickupForm } from "./PickupForm.js";
import { useShopHours } from "./shop-hours-context.js";

/** Horario de retiro, duración y cupo de los turnos (RF-15). */
export function PickupSection() {
  const { loaded, reload } = useLoaded(fetchPickupSettings);
  const { refresh: refreshShopHours } = useShopHours();
  const { notice, problem, isBusy, apply } = useChange();

  async function handleSave(settings: PickupSettings): Promise<void> {
    await apply(async () => {
      await savePickupSettings(settings);
      // El pie muestra el horario: tiene que cambiar a la vez que el formulario.
      await Promise.all([reload(), refreshShopHours()]);
    }, "Guardaste los turnos.");
  }

  return (
    <section>
      <SectionTitle>Turnos de retiro</SectionTitle>
      <p className="mt-4 max-w-prose">
        Cada cliente elige a qué hora pasa a buscar su pedido. Un cupo nuevo vale para todos los
        días; el horario y la duración, solo para los que todavía no tienen pedidos.
      </p>
      <div className="mt-6">
        <LoadedContent
          loaded={loaded}
          loadingText="Cargando turnos…"
          problemText="No pudimos traer los turnos."
          onRetry={reload}
        >
          {(settings) => (
            <PickupForm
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
