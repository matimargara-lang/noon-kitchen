import type { ConcurrencyResult } from "@noon-kitchen/contracts";
import { useState } from "react";
import { UserError } from "../api/send-json.js";
import { Button } from "../ui/Button.js";
import { PageTitle } from "../ui/PageTitle.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { TextLink } from "../ui/TextLink.js";
import { ConcurrencyResults } from "./ConcurrencyResults.js";
import { runConcurrencyTest } from "./demo-api.js";
import { describeResult } from "./describe-result.js";

/** Prueba en vivo de que la última vianda se vende una sola vez (RF-84). */
export function ConcurrencyPage() {
  const [result, setResult] = useState<ConcurrencyResult | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  async function handleRun(): Promise<void> {
    setProblem(null);
    setIsRunning(true);
    try {
      setResult(await runConcurrencyTest());
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setResult(null);
      setProblem(error.message);
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <>
      <title>Veinte compras a la vez · Noon Kitchen</title>
      <PageTitle>Queda una vianda y la quieren veinte</PageTitle>
      <p className="mt-4 max-w-prose">
        Lanzá 20 compras al mismo tiempo sobre la última vianda de un plato. Pasan por el mismo
        código que las de la web, en un día aparte: no tocan el menú ni tus pedidos.
      </p>
      <div className="mt-6">
        <Button disabled={isRunning} onClick={() => void handleRun()}>
          {getActionText(isRunning, result !== null)}
        </Button>
      </div>
      <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
        {problem}
      </p>
      {/* Un lector de pantalla anuncia solo esto, y no las veinte respuestas de corrido. */}
      <p role="status" className="sr-only">
        {result && describeResult(result).title}
      </p>
      {result && <ConcurrencyResults result={result} />}
      <section className="mt-10 max-w-prose">
        <SectionTitle>Por qué no se vende dos veces</SectionTitle>
        <p className="mt-3">
          La primera compra que llega bloquea ese plato en la base de datos. Las demás esperan, y
          cuando les toca ya no queda ninguna. Sin ese bloqueo, varias leerían «queda 1» en el mismo
          instante y todas la comprarían.
        </p>
      </section>
      <div className="mt-6">
        <TextLink to="/demo">Volver a la demo</TextLink>
      </div>
    </>
  );
}

function getActionText(isRunning: boolean, hasResult: boolean): string {
  if (isRunning) return "Comprando…";
  return hasResult ? "Repetir la prueba" : "Lanzar 20 compras";
}
