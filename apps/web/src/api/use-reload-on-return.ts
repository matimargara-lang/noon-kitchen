import { useEffect, useEffectEvent } from "react";

/**
 * Vuelve a pedir los datos al volver a la pestaña. Alcanza para una pantalla que queda abierta todo
 * el día, y no le pregunta nada a la base mientras nadie la mira.
 */
export function useReloadOnReturn(reload: () => Promise<void>): void {
  const reloadIfVisible = useEffectEvent(() => {
    if (document.visibilityState === "visible") void reload();
  });

  useEffect(() => {
    const handleVisibilityChange = (): void => reloadIfVisible();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);
}
