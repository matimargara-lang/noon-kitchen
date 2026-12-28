import { useEffect } from "react";
import { useBlocker } from "react-router";

const WARNING = "Hay cambios sin guardar. ¿Salir y perderlos?";

/** Pregunta antes de irse a otra pantalla, recargar o cerrar la pestaña con cambios sin guardar. */
export function useUnsavedChangesWarning(hasChanges: boolean): void {
  const blocker = useBlocker(hasChanges);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm(WARNING)) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useEffect(() => {
    if (!hasChanges) return;
    const askBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", askBeforeUnload);
    return () => window.removeEventListener("beforeunload", askBeforeUnload);
  }, [hasChanges]);
}
