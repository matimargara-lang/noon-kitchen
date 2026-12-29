import { useLocation } from "react-router";
import { z } from "zod";

const returnStateSchema = z.object({ returnTo: z.string() });

/**
 * Pantalla a la que se quería entrar antes de iniciar sesión, o el inicio. Viaja en el estado de
 * la navegación y no en la dirección: así nadie puede armar un enlace que lleve a otro sitio.
 */
export function useReturnPath(): string {
  const state = returnStateSchema.safeParse(useLocation().state);
  return state.success ? state.data.returnTo : "/";
}
