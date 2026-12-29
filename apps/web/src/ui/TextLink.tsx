import type { ReactNode } from "react";
import { Link } from "react-router";

interface TextLinkProps {
  to: string;
  /** Datos para la otra pantalla que no van en la dirección. */
  state?: unknown;
  children: ReactNode;
}

/** Enlace a otra pantalla, suelto o dentro de una frase. */
export function TextLink({ to, state, children }: TextLinkProps) {
  // Solo cambia lo que muestra esta pantalla, como el día.
  const isSamePage = to.startsWith("?");

  return (
    // La altura mínima solo actúa cuando está suelto: dentro de una frase, el navegador la ignora.
    <Link
      to={to}
      state={state}
      preventScrollReset={isSamePage}
      viewTransition={!isSamePage}
      className="min-h-11 content-center font-bold underline underline-offset-4 hover:decoration-2"
    >
      {children}
    </Link>
  );
}
