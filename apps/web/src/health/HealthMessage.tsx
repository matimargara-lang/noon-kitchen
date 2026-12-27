import { useEffect, useState } from "react";
import { fetchHealth } from "./fetch-health.js";

type HealthView = "loading" | "ok" | "database_down" | "unreachable";

const MESSAGES: Record<HealthView, string> = {
  loading: "Conectando…",
  ok: "Todo funciona.",
  database_down: "La base de datos no responde. Probá de nuevo en unos minutos.",
  unreachable: "No pudimos conectarnos. Probá de nuevo en unos minutos.",
};

/** Dice si la web, la API y la base están conectadas. */
export function HealthMessage() {
  const [view, setView] = useState<HealthView>("loading");

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then((health) => setView(health.status))
      .catch(() => {
        // Si se canceló porque el componente ya no está, no hay nada que mostrar.
        if (!controller.signal.aborted) setView("unreachable");
      });
    return () => controller.abort();
  }, []);

  return (
    <p role="status" className="mt-4">
      {MESSAGES[view]}
    </p>
  );
}
