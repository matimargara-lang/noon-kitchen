import type { ReactNode } from "react";

/** Fondo que separa un formulario del resto de la pantalla. Ocupa el alto que le den. */
export function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="@container flex flex-col rounded-3xl bg-gold-light p-5 sm:p-8">{children}</div>
  );
}
