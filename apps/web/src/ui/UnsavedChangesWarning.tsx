import { useEffect } from "react";
import { useBlocker } from "react-router";
import { UNSAVED_CHANGES_QUESTION, useReloadWarning } from "./use-reload-warning.js";

/**
 * Pregunta antes de irse a otra pantalla, recargar o cerrar la pestaña. Se dibuja solo mientras hay
 * cambios sin guardar: el router consulta un único aviso, el último, y si un formulario sin cambios
 * también lo registrara, podría tapar al de otro que sí los tiene.
 */
export function UnsavedChangesWarning() {
  const blocker = useBlocker(true);
  useReloadWarning(true);

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    if (window.confirm(UNSAVED_CHANGES_QUESTION)) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  return null;
}
