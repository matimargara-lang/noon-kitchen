import type { ReactNode } from "react";

/** Título de una parte de la pantalla. Empieza en mayúscula aunque sea una fecha. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-title text-2xl font-extrabold tracking-tight lining-nums first-letter:uppercase">
      {children}
    </h2>
  );
}
