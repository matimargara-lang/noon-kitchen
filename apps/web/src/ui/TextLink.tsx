import type { ReactNode } from "react";
import { Link } from "react-router";

/** Enlace a otra pantalla, suelto o dentro de una frase. */
export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    // La altura mínima solo actúa cuando está suelto: dentro de una frase, el navegador la ignora.
    <Link
      to={to}
      // Si solo cambia lo que muestra esta pantalla, como el día, se queda en el mismo lugar.
      preventScrollReset={to.startsWith("?")}
      className="min-h-11 content-center font-bold underline underline-offset-4 hover:decoration-2"
    >
      {children}
    </Link>
  );
}
