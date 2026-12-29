import { useEffect } from "react";

export const UNSAVED_CHANGES_QUESTION = "Hay cambios sin guardar. ¿Salir y perderlos?";

/** Pregunta antes de recargar o cerrar la pestaña. Alcanza cuando una ventana tapa los enlaces. */
export function useReloadWarning(hasChanges: boolean): void {
  useEffect(() => {
    if (!hasChanges) return;
    const askBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", askBeforeUnload);
    return () => window.removeEventListener("beforeunload", askBeforeUnload);
  }, [hasChanges]);
}
