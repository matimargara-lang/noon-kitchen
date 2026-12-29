import { pickupCodeSchema, type PickupOrder } from "@noon-kitchen/contracts";
import { useRef, useState } from "react";
import { UserError } from "../api/send-json.js";
import { IS_DEMO } from "../demo/is-demo.js";
import { PageTitle } from "../ui/PageTitle.js";
import { CodeSearch } from "./CodeSearch.js";
import { deliverOrder, findPickupOrder } from "./counter-api.js";
import { FoundOrder } from "./FoundOrder.js";

/** En qué quedó la última búsqueda o entrega. */
type Outcome =
  | { status: "none" }
  | { status: "problem"; message: string }
  | { status: "found"; order: PickupOrder }
  | { status: "delivered"; code: string };

/** Retiro de pedidos: buscar el código, controlar y entregar (RF-40 y RF-41). */
export function CounterPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [outcome, setOutcome] = useState<Outcome>({ status: "none" });
  const [isBusy, setIsBusy] = useState(false);

  async function run(action: () => Promise<Outcome>): Promise<void> {
    setIsBusy(true);
    try {
      setOutcome(await action());
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      showProblem(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  function showProblem(message: string): void {
    setOutcome({ status: "problem", message });
    inputRef.current?.focus();
  }

  async function handleSearch(): Promise<void> {
    const parsed = pickupCodeSchema.safeParse(code);
    if (!parsed.success) {
      showProblem(parsed.error.issues[0]?.message ?? "Revisá el código.");
      return;
    }
    // Se saca el pedido anterior: con la fila esperando, no puede confundirse con el que se busca.
    setOutcome({ status: "none" });
    await run(async () => ({ status: "found", order: await findPickupOrder(parsed.data) }));
  }

  async function handleDeliver(order: PickupOrder): Promise<void> {
    await run(async () => {
      await deliverOrder(order.code);
      // Listo para el próximo cliente.
      setCode("");
      inputRef.current?.focus();
      return { status: "delivered", code: order.code };
    });
  }

  return (
    <>
      <title>Retiros · Noon Kitchen</title>
      <PageTitle>Entregar un pedido</PageTitle>
      {IS_DEMO && (
        <p className="mt-4 max-w-prose">
          En la demo podés entregar cualquier día y a cualquier hora. En el local, un pedido se
          entrega solo su día y hasta la hora de cierre.
        </p>
      )}
      <div className="mt-8">
        <CodeSearch
          inputRef={inputRef}
          code={code}
          problem={outcome.status === "problem" ? outcome.message : null}
          isBusy={isBusy}
          onCodeChange={setCode}
          onSearch={() => void handleSearch()}
        />
      </div>
      <div className="mt-8">
        {/* Siempre presente: un lector de pantalla solo anuncia lo que cambia adentro. */}
        <p role="status" className="text-lg font-semibold text-success empty:hidden">
          {outcome.status === "delivered" &&
            `Pedido ${outcome.code} entregado. Ya podés buscar el siguiente.`}
        </p>
        {outcome.status === "found" && (
          <FoundOrder
            order={outcome.order}
            isBusy={isBusy}
            onDeliver={() => void handleDeliver(outcome.order)}
          />
        )}
      </div>
    </>
  );
}
