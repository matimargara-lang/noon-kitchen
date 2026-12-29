import { useEffect } from "react";
import { useBlocker } from "react-router";

export const UNSAVED_CHANGES_QUESTION = "Hay cambios sin guardar. ¿Salir y perderlos?";

/** Pregunta antes de irse a otra pantalla, recargar o cerrar la pestaña con cambios sin guardar. */
export function useUnsavedChangesWarning(hasChanges: boolean): void {
  const blocker = useBlocker(hasChanges);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm(UNSAVED_CHANGES_QUESTION)) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useReloadWarning(hasChanges);
}

/** Solo antes de recargar o cerrar la pestaña. Alcanza cuando una ventana tapa los demás enlaces. */
export function useReloadWarning(hasChanges: boolean): void {
  useEffect(() => {
    if (!hasChanges) return;
    const askBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", askBeforeUnload);
    return () => window.removeEventListener("beforeunload", askBeforeUnload);
  }, [hasChanges]);
}
