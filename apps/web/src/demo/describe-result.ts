import type { ConcurrencyResult } from "@noon-kitchen/contracts";

interface ResultText {
  title: string;
  detail: string;
}

/** Cuenta cómo salió la prueba. También si salió mal: para eso está. */
export function describeResult({ dishName, attempts }: ConcurrencyResult): ResultText {
  const winners = attempts.filter((attempt) => attempt.isConfirmed);
  const [winner] = winners;
  if (!winner) {
    return {
      title: "Nadie se la llevó",
      detail: "Pudo cambiar la configuración del local durante la prueba. Repetila.",
    };
  }
  if (winners.length > 1) {
    return {
      title: `Se vendió ${winners.length} veces`,
      detail: `Había una sola vianda de «${dishName}». Esto no tendría que pasar.`,
    };
  }
  return {
    title: `Se la llevó la persona ${winner.buyer}`,
    detail: `Pagó «${dishName}» y su pedido quedó confirmado. A las otras ${attempts.length - 1} les avisamos que se agotó, sin cobrarles.`,
  };
}
