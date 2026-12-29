import { useState } from "react";
import { UserError } from "../api/send-json.js";

interface Change {
  /** Qué salió bien en el último cambio. */
  notice: string | null;
  /** Qué salió mal en el último cambio. */
  problem: string | null;
  isBusy: boolean;
  /** Hace un cambio y avisa cómo salió. Devuelve si salió bien. */
  apply: (change: () => Promise<void>, doneNotice: string) => Promise<boolean>;
  /** Olvida cómo salió el último cambio, por ejemplo al empezar otro. */
  clear: () => void;
}

/** Hace cambios de a uno y cuenta el resultado. */
export function useChange(): Change {
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  function clear(): void {
    setNotice(null);
    setProblem(null);
  }

  async function apply(change: () => Promise<void>, doneNotice: string): Promise<boolean> {
    clear();
    setIsBusy(true);
    try {
      await change();
      setNotice(doneNotice);
      return true;
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
      return false;
    } finally {
      setIsBusy(false);
    }
  }

  return { notice, problem, isBusy, apply, clear };
}
